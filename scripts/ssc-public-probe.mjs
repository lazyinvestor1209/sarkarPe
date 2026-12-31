// Isolated read-only SSC proof. Not a production notice source or publisher.
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

export const BOARD = 'https://ssc.gov.in/home/notice-board';
export const POLICY = 'https://ssc.gov.in/home/copyright-policies';
export const ROBOTS = 'https://ssc.gov.in/robots.txt';
const MAX_ROWS = 10;
const digest = input => createHash('sha256').update(JSON.stringify(input)).digest('hex');
const normalize = text => String(text ?? '').replace(/[\u200b-\u200d\ufeff]/g, '').replace(/\s+/g, ' ').trim();

// Deliberately narrow aggregate notice classes from real reviewed SSC rows.
// Do not follow results, marks, response sheets, individual/departmental
// selection papers, debarred candidates, or arbitrary titles.
export function classify(title) {
  const text = normalize(title);
  let m = /^Important Notice-Date of CHT Exam, (20\d{2}) \(Paper-II\)$/i.exec(text);
  if (m) return { kind: 'exam-date', exam: 'Combined Hindi Translators', reference: 'CHT-' + m[1] + '-Paper-II' };
  m = /^Corrigendum in respect of Phase-([IVXLCDM]+)\/(20\d{2})\/Selection Posts\.?$/i.exec(text);
  if (m) return { kind: 'corrigendum', exam: 'Selection Posts', reference: 'Phase-' + m[1].toUpperCase() + '/' + m[2] };
  return null;
}
export function parseSourceDate(raw) {
  const m = /^(?:New )?([A-Z][a-z]{2}) (\d{1,2}) (20\d{2})$/.exec(normalize(raw));
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  if (!m || !months.includes(m[1])) throw Error('Unrecognized SSC notice date');
  const iso = m[3] + '-' + String(months.indexOf(m[1]) + 1).padStart(2,'0') + '-' + m[2].padStart(2,'0');
  if (!Number.isFinite(Date.parse(iso)) || new Date(iso).toISOString().slice(0,10) !== iso) throw Error('Invalid SSC notice date');
  return iso;
}
export function officialNoticeUrl(raw) {
  if (typeof raw !== 'string' || !/^https:\/\/ssc\.gov\.in\/api\/attachment\/uploads\/masterData\/NoticeBoards\/[A-Za-z0-9_-][A-Za-z0-9_.-]*\.[pP][dD][fF]$/.test(raw)) throw Error('Unapproved SSC document URL');
  return raw;
}
export function buildRecord(row) {
  const facts = classify(row.title);
  if (!facts) return null;
  const sourceUrl = officialNoticeUrl(row.sourceUrl);
  const publishedDate = parseSourceDate(row.date);
  const displaySize = normalize(row.displaySize).replace(/^\(|\)$/g,'');
  if (!/^\d+(?:\.\d+)? (?:KB|MB)$/.test(displaySize)) throw Error('Unrecognized SSC document size');
  const record = { source: 'ssc', agency: 'Staff Selection Commission', ...facts, publishedDate, sourceUrl, displaySize };
  // URL-bound identity survives title/date/size corrections; only minimal facts retained.
  return { id: digest(['ssc',sourceUrl]), fingerprint: digest(record), ...record };
}
export function compareSnapshot(prior, rows) {
  if (!Array.isArray(prior) || !Array.isArray(rows) || rows.length > MAX_ROWS) throw Error('Invalid bounded comparison');
  const seen = new Map();
  for (const item of prior) {
    if (!item || typeof item.id !== 'string' || !/^[a-f0-9]{64}$/.test(item.id) || !/^[a-f0-9]{64}$/.test(item.fingerprint) || seen.has(item.id)) throw Error('Invalid prior state');
    seen.set(item.id,item.fingerprint);
  }
  const current = new Map(), changes = [];
  for (const row of rows) {
    const item = buildRecord(row);
    if (!item) continue;
    if (current.has(item.id)) throw Error('Duplicate source URL in snapshot');
    current.set(item.id,item.fingerprint);
    if (seen.get(item.id) !== item.fingerprint) changes.push({ action: seen.has(item.id) ? 'changed' : 'new', record: item });
    seen.set(item.id,item.fingerprint);
  }
  return { count: current.size, changes, state: [...seen].map(([id,fingerprint])=>({id,fingerprint})).sort((a,b)=>a.id.localeCompare(b.id)) };
}

// The browser probe uses the visible first page only. No private endpoint,
// credentials, token, arbitrary URLs, candidate documents, persistent state,
// publication route, or production ingestion dependency.
export async function runProbe() {
  let stage='browser-launch', status=null, browser;
  try {
    const { chromium } = await import('@playwright/test');
    browser=await chromium.launch({headless:true});
    const context = await browser.newContext({ userAgent:'SarkarPeSourceReview/1.0 (+https://sarkarpe.com/contact/)', acceptDownloads:false });
    stage='robots-fetch';
    const robots = await context.request.get(ROBOTS,{maxRedirects:0,timeout:20000});
    status=robots.status(); stage='robots-status';
    if (robots.status() !== 404) throw Error('SSC robots behavior changed; stop for review');
    // No unexpected main/frame navigation (including popup redirects) outside
    // the exact reviewed board, policy, and official aggregate PDF path.
    let activePreview;
    await context.route('**/*',async route=>{
      const request=route.request();
      if(request.isNavigationRequest() && request.url()!==BOARD && request.url()!==POLICY){
        let url;
        try { url=officialNoticeUrl(request.url()); } catch { return route.abort(); }
        // Record the very same outgoing navigation created by the public eye
        // control, without downloading the PDF or following its redirects.
        const capture=activePreview;
        await route.abort();
        if(capture) capture(url);
        return;
      }
      return route.continue();
    });
    stage='policy-navigation'; status=null;
    const p = await context.newPage();
    const policyResponse = await p.goto(POLICY,{waitUntil:'domcontentloaded',timeout:30000});
    status=policyResponse?.status()??null;
    if (policyResponse?.status() !== 200 || p.url() !== POLICY) throw Error('SSC policy unavailable');
    stage='policy-render';
    await p.getByRole('heading',{name:'Copyright Policies',exact:true}).waitFor({timeout:20000});
    stage='policy-markers';
    const policy = normalize(await p.locator('body').innerText());
    if (!/Material featured on this Website may be reproduced free of charge\./i.test(policy) ||
        !/source must be prominently acknowledged/i.test(policy) ||
        !/copyright of a third party/i.test(policy) ||
        /prohibit(?:ed|s)? (?:automated|scraping|robots)|(?:automated|scraping|robots).{0,40}(?:prohibited|forbidden)/i.test(policy)) throw Error('SSC permission evidence changed; stop for review');
    stage='board-navigation'; status=null;
    const response = await p.goto(BOARD,{waitUntil:'domcontentloaded',timeout:30000});
    status=response?.status()??null;
    if (response?.status() !== 200 || p.url() !== BOARD) throw Error('SSC board unavailable');
    stage='board-render';
    await p.getByRole('heading',{name:'Notice Board',exact:true}).waitFor({timeout:20000});
    const cards=p.locator('.innerCardHead:visible');
    await cards.first().waitFor({timeout:20000});
    const total=await cards.count();
    if (total<1 || total>MAX_ROWS) throw Error('SSC board layout changed');
    const rows=[];
    for(let i=0;i<total;i++){
      stage='board-row';
      const card=cards.nth(i);
      const title=await card.locator('.rightSection .text').innerText();
      if(!classify(title)) continue;
      const date=await card.locator('.leftSection').innerText();
      const displaySize=await card.locator('.rightSection2 .icons').innerText();
      const viewer=card.locator('img[src="assets/eye.svg"]');
      if(await viewer.count()!==1) throw Error('SSC public viewer changed');
      stage='preview-capture';
      let timer;
      const capture=new Promise((resolve,reject)=>{
        activePreview=resolve;
        timer=setTimeout(()=>reject(Error('SSC public viewer URL unavailable')),15000);
      });
      try{
        const [sourceUrl]=await Promise.all([capture,viewer.click({timeout:10000})]);
        rows.push({title,date,displaySize,sourceUrl});
      }finally{
        activePreview=undefined;
        clearTimeout(timer);
        for(const other of context.pages()) if(other!==p) await other.close();
      }
    }
    stage='compare';
    const initial=compareSnapshot([],rows);
    const repeat=compareSnapshot(initial.state,rows);
    return {board:BOARD, policy:POLICY, boardStatus:200, policyStatus:200, robotsStatus:404, inspected:total, repeatNewOrChanged:repeat.changes.length, ...initial};
  }catch(error){
    const safeStatus=Number.isInteger(status)&&status>=100&&status<=599?status:'none';
    const reason=error?.name==='TimeoutError'?'timeout':'failed';
    throw Error('SSC probe stage='+stage+' status='+safeStatus+' reason='+reason);
  }finally{if(browser)await browser.close();}
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  try {
    if(process.argv.length!==3 || process.argv[2]!=='--read-only') throw Error('Use --read-only for an isolated probe.');
    console.log(JSON.stringify(await runProbe(),null,2));
  } catch(error) {
    if(/^SSC probe stage=[a-z-]+ status=(?:none|[1-5]\d\d) reason=(?:timeout|failed)$/.test(error?.message??''))console.error(error.message);
    console.error('SSC read-only probe stopped; inspect status/schema and policy before retry. No publication or stored state.');
    process.exitCode=1;
  }
}
