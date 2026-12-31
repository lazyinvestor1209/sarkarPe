import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const ROOT='https://hppsc.hp.gov.in';
const ADS=ROOT+'/CommonControls/ViewContinuousLinkPage?qs=mhlKjiXMMItGo46f60VBXX8%2B1SQ83OzVLj9MfDScpvboDSdMygkK4iLV47Bu%2FJzMpJLanI%2BihrK9p8W6JsSQUgHTy39NyiuO%2BFtbEmiPQyc%3D';
const RESULTS=ROOT+'/CommonControls/ViewContinuousLinkPage?qs=mhlKjiXMMIuHnX8Ifn%2Bld2BHKoD81Rc1uhEPyO7cm%2B1tDZw7VemAS4%2FI%2FOBXx4zjIW8DgQxz2fDx4qZ%2FMSs%2FcqjN3XMmv%2BiWSkvj8gYJRNA%3D';
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const tidy=x=>String(x??'').replace(/\s+/g,' ').trim();
const PRIVATE=/(?:\b(?:candidate|student|roll[\s_-]*number|registration[\s_-]*number|score[\s_-]*card|individual[\s_-]*result|merit[\s_-]*list|selected|qualified|shortlisted|response[\s_-]*sheet|marks[\s_-]*list)\b)/i;

function validDate(raw) {
  const m=/^(\d{2})[/. -](\d{2})[/. -](\d{4})$/.exec(tidy(raw));
  if(!m)return null;
  const value=m[3]+'-'+m[2]+'-'+m[1];
  const dt=new Date(value+'T00:00:00Z');
  return Number.isFinite(dt.valueOf())&&dt.toISOString().slice(0,10)===value&&value<='2099-12-31'&&value>='2000-01-01'?value:null;
}
function docLink(raw) {
  try {
    const u=new URL(raw,ROOT);
    const entries=[...u.searchParams];
    return u.origin===ROOT&&!u.username&&!u.password&&!u.hash&&u.pathname==='/CommonControls/CMSFileView'&&entries.length===1&&entries[0][0]==='qs'&&/^[A-Za-z0-9+/=]{8,2048}$/.test(entries[0][1])?u.href:null;
  }catch{return null;}
}
export function projectRows(kind,rows,today) {
  if(!['ad','key'].includes(kind)||!Array.isArray(rows)||rows.length>20)throw Error('invalid-bounded-input');
  const seen=new Set(), out=[];
  for(const row of rows){
    const title=tidy(row.title), date=validDate(row.date);
    if(!title||title.length>400||PRIVATE.test(title)||!date||date>today)continue;
    const link=docLink(row.href);
    if(!link)continue;
    const ref=/\bAdvertisement\s+(?:No(?:\.|\b)|Number)\s*[:. -]*\s*(\d{1,3}\/\d{1,2}-\d{4})\b/i.exec(title)?.[1];
    const stage=/\b(provisional|final)\s+answer\s+key\b/i.exec(title)?.[1]?.toLowerCase();
    if(kind==='ad'&&!ref||kind==='key'&&!stage)continue;
    // Proof-only key identity; no claim of stable source ID if title changes.
    const id=kind==='ad'?'hp-psc:ad:'+ref:'hp-psc:key:'+digest(title.toLowerCase());
    if(seen.has(id))throw Error('ambiguous-duplicate-identity');
    seen.add(id);
    out.push({id,kind,date, ...(kind==='ad'?{ref}:{stage}),revision:digest([title,date,link])});
  }
  return out.sort((a,b)=>a.id.localeCompare(b.id));
}
export function compareSnapshots(before,after) {
  const a=new Map(before.map(x=>[x.id,x.revision])), b=new Map(after.map(x=>[x.id,x.revision]));
  if(a.size!==before.length||b.size!==after.length)throw Error('duplicate-snapshot-identity');
  return {new:after.filter(x=>!a.has(x.id)).length,changed:after.filter(x=>a.has(x.id)&&a.get(x.id)!==x.revision).length,removed:before.filter(x=>!b.has(x.id)).length};
}
async function readPage(browser,url,kind,today){
  const page=await browser.newPage({acceptDownloads:false});
  try{
    // Never retrieve document paths, and do not follow cross-origin navigation.
    await page.route('**/*',route=>{
      const u=new URL(route.request().url());
      if(u.origin!==ROOT||/CMSFileView|\.pdf(?:$|\/)/i.test(u.pathname)||route.request().isNavigationRequest()&&route.request().url()!==url)return route.abort();
      return route.continue();
    });
    const res=await page.goto(url,{waitUntil:'domcontentloaded',timeout:25000});
    if(!res?.ok()||page.url()!==url)throw Error('public-navigation-unavailable');
    if(kind==='key'){
      await page.getByRole('link',{name:/Answer Keys/i}).click({timeout:20000});
      await page.getByRole('heading',{name:/^Answer Keys$/i}).waitFor({timeout:20000});
    }else await page.getByRole('heading',{name:/^Advertis(?:e)?ments?$/i}).waitFor({timeout:20000});
    const grid=page.getByRole('grid');
    await grid.waitFor({state:'visible',timeout:20000});
    await grid.locator('tbody tr').first().waitFor({state:'visible',timeout:20000});
    const rows=await grid.locator('tbody tr').evaluateAll(rs=>rs.filter(r=>r.getClientRects().length).slice(0,20).map(r=>{
      const cells=[...r.querySelectorAll(':scope > td')];
      const link=r.querySelector('a[href*="CMSFileView"]');
      const date=cells.map(c=>c.innerText.trim()).find(t=>/^\d{2}[/. -]\d{2}[/. -]\d{4}$/.test(t));
      const title=cells.map(c=>c.innerText.trim()).find(t=>t.length>15&&t!==date&&!/^download$/i.test(t));
      return {title,href:link?.getAttribute('href'),date};
    }));
    if(page.url()!==url)throw Error('unexpected-public-location');
    const items=projectRows(kind,rows,today);
    if(!items.length)throw Error('unverified-empty-or-layout-change');
    return items;
  }finally{await page.close();}
}

async function main(){
  // One bounded proof at the observed public endpoint; a changed policy is a hold.
  const robots=await fetch(ROOT+'/robots.txt',{redirect:'manual',signal:AbortSignal.timeout(10000),headers:{'User-Agent':'SarkarPe public metadata review (one-time research)'}});
  if(robots.status!==404)throw Error('robots-policy-changed-or-unavailable');
  const {chromium}=await import('@playwright/test');
  const browser=await chromium.launch();
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
  const today=parts.year+'-'+parts.month+'-'+parts.day;
  try{
    const first=[...await readPage(browser,ADS,'ad',today),...await readPage(browser,RESULTS,'key',today)];
    const self=compareSnapshots(first,first);
    const second=[...await readPage(browser,ADS,'ad',today),...await readPage(browser,RESULTS,'key',today)];
    const repeat=compareSnapshots(first,second);
    console.log(JSON.stringify({scope:'first-visible-public-page-per-category',count:first.length,adCount:first.filter(x=>x.kind==='ad').length,keyCount:first.filter(x=>x.kind==='key').length,initialDigest:digest(first),repeatDigest:digest(second),self,repeat,stored:false,published:false}));
    if(Object.values(self).some(Boolean)||Object.values(repeat).some(Boolean))throw Error('source-changed-during-proof');
  }finally{await browser.close();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(()=>{console.error('HPPSC public metadata proof unavailable or changed; no records stored or published.');process.exitCode=1;});
