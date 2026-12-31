import {verifyAccess,boundedText} from '../owner_admin/auth.mjs';
import {signTicket,verifyTicket} from '../owner_admin/ticket.mjs';
import {DATA_FIELDS,requiredField,AGENCIES,KINDS,SCOPES,TIMINGS} from '../src/data/manual-notice-contract.mjs';
import {validHook} from './public-release.mjs';
export {OwnerNoticeLedger} from './ledger.mjs';
const ORIGIN='https://admin.sarkarpe.com',INTERNAL='https://owner-notice-v2.internal';
const headers={'content-type':'text/html; charset=utf-8','cache-control':'no-store, private','pragma':'no-cache','x-robots-tag':'noindex, nofollow, noarchive','x-content-type-options':'nosniff','x-frame-options':'DENY','referrer-policy':'no-referrer','permissions-policy':'camera=(), microphone=(), geolocation=()','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"};
const esc=x=>String(x??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const res=(body,status=200)=>new Response(body,{status,headers});
const page=(title,body)=>res(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><title>${esc(title)} · SarkarPe owner</title><style>*{box-sizing:border-box}body{margin:0;background:#f5f3ee;color:#192c43;font:16px system-ui,sans-serif}main{max-width:900px;margin:20px auto;padding:24px;background:white;border:1px solid #cdd5de;border-radius:12px}h1{font-size:28px}label{display:block;font-weight:600;margin:12px 0 4px}input:not([type=checkbox]),select,textarea{display:block;width:100%;padding:10px;border:1px solid #8493a3;border-radius:6px;font:inherit}textarea{min-height:90px}button,.button{border:0;background:#173c61;color:#fff;padding:12px 18px;border-radius:6px;font:inherit;font-weight:650;margin:14px 0;cursor:pointer}section{margin:22px 0;padding:16px;border:1px solid #dbe3e8;border-radius:8px}a{color:#245583}small,p,li,dd{line-height:1.55;overflow-wrap:anywhere}dt{font-weight:650;margin-top:8px}dd{margin:2px 0 8px}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #ddd;padding:8px;text-align:left;overflow-wrap:anywhere}code{overflow-wrap:anywhere}@media(max-width:600px){main{margin:6px;padding:14px}table{font-size:13px}}</style></head><body><main>${body}</main></body></html>`);
const hidden=(name,value)=>`<input type="hidden" name="${esc(name)}" value="${esc(value)}">`;
const select=(name,label,values,chosen)=>`<label for="${name}">${esc(label)}</label><select id="${name}" name="${name}" required>${values.map(([value,display])=>`<option value="${esc(value)}"${chosen===value?' selected':''}>${esc(display)}</option>`).join('')}</select>`;
function field(k,label,max,value=''){
 const required=requiredField(k)?' required':'';
 if(k==='scope')return select(k,label,SCOPES.map(v=>[v,v]),value);
 if(k==='timing')return select(k,label,TIMINGS.map(v=>[v,v]),value);
 if(max>160&& !k.endsWith('Url'))return `<label for="${k}">${esc(label)}</label><textarea id="${k}" name="${k}" maxlength="${max}"${required}>${esc(value)}</textarea>`;
 const type=k.endsWith('Url')?'url':['publishedAt','startDate','deadline'].includes(k)?'date':k==='cutoffTime'?'time':'text';
 return `<label for="${k}">${esc(label)}</label><input id="${k}" name="${k}" type="${type}" maxlength="${max}" value="${esc(value)}"${required}>`;
}
function form(csrf,status,existing){
 const edit=!!existing,d=existing?.data||{},rows=status.records.map(r=>`<tr><td>${esc(r.data?.title||r.reference)}<br><small>${esc(r.id)}</small></td><td>${esc(r.status)} · rev ${r.revision}</td><td>${r.status==='active'?`<a href="/edit/${esc(r.id)}">Edit</a> · <a href="/retract/${esc(r.id)}">Retract</a>`:'Retracted'}</td></tr>`).join('');
 return `<h1>${edit?'Edit existing notice':'SarkarPe owner notice desk'}</h1><p>Private owner workspace. Drafts never go to GitHub. Review the actual official source and write your own public facts. Do not enter personal details, login data, source text copied word for word, or private records. Confirmation releases sanitized public data, then requests a build; it does not promise the website has deployed.</p>${status.locked?'<p><strong>Previous release needs reconciliation. No new public write is allowed.</strong></p>':''}${status.last?`<p>Last release status: <strong>${esc(status.last.status)}</strong> ${esc(status.last.noticeId||'')}</p>`:''}<form action="/preview" method="post">${hidden('csrf',csrf)}${hidden('action',edit?'edit':'add')}${hidden('id',existing?.id||'')}${hidden('revision',existing?.revision||0)}
 ${edit?`<p>Immutable identity: ${esc(existing.agency)} · ${esc(existing.reference)} · ${esc(existing.kind)} (rev ${existing.revision})</p>${hidden('agency',existing.agency)}${hidden('reference',existing.reference)}${hidden('kind',existing.kind)}`:`${select('agency','Issuing agency',Object.entries(AGENCIES),'nta')}${select('kind','Notice type',KINDS.map(k=>[k,k]),'job')}<label for="reference">Exact official reference</label><input id="reference" name="reference" maxlength="120" required>`}
 ${DATA_FIELDS.map(([k,l,m])=>field(k,l,m,d[k]||'')).join('')}<label><input type="checkbox" name="confirmation" value="yes" required> I checked this official source and its link permissions, wrote the public facts in my own words, and confirmed there is no private candidate data.</label><button>Preview private draft</button></form><p><a href="/">New notice / refresh</a></p>
 <h2>Existing owner-published records</h2><table><thead><tr><th>Notice</th><th>Revision</th><th>Action</th></tr></thead><tbody>${rows||'<tr><td colspan="3">No owner notices yet.</td></tr>'}</tbody></table>`;
}
function retractForm(csrf,r){return `<h1>Retract notice</h1><p>${esc(r.data.title)} · Revision ${r.revision}. Retraction removes the notice from future website builds without rewriting public Git history. Already public versions may remain in history or search caches.</p><form action="/preview" method="post">${hidden('csrf',csrf)}${hidden('action','retract')}${hidden('id',r.id)}${hidden('revision',r.revision)}${hidden('agency',r.agency)}${hidden('reference',r.reference)}${hidden('kind',r.kind)}<label><input type="checkbox" name="confirmation" value="yes" required> I reviewed this exact source and approve preparing a retraction.</label><button>Preview retraction</button></form><p><a href="/">Cancel</a></p>`}
function preview(out,ticket){
 const a=out.article,r=out.record;
 return `<h1>Confirm exact private preview</h1><p>Identity: <code>${esc(r.id)}</code>, revision ${r.revision}, ${esc(r.status)}. This preview has not been released.</p>${a?`<article><h1>${esc(a.notice.title)}</h1><p>${esc(a.notice.summary)}</p><p>${esc(a.notice.agency)} · Published ${esc(a.notice.publishedAt)}</p><section><h2>Key information</h2><dl><dt>Stated date</dt><dd>${esc(a.notice.deadlineText||'Not stated')}</dd><dt>Opening date</dt><dd>${esc(a.notice.startDate||'Not stated')}</dd><dt>Who should check</dt><dd>${esc(a.notice.eligibility)}</dd></dl></section><section><h2>${esc(a.detail.heading)}</h2><dl>${a.detail.facts.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl><p>${esc(a.detail.context)}</p></section><section><h2>Your next-step checklist</h2><p>${esc(a.notice.nextStep)}</p><ol>${a.detail.checklist.map(v=>`<li>${esc(v)}</li>`).join('')}</ol></section><section><h2>Official notice and related links</h2><p>${esc(a.detail.reference)}</p>${[a.notice.sourceUrl,a.notice.supportingUrl,a.syllabusUrl].filter(Boolean).map(u=>`<p><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u)}</a></p>`).join('')}</section><section><h2>What this page cannot confirm</h2><p>${esc(a.detail.limitations)}</p></section></article>`:'<p>This exact revision will be retracted from future builds. Prior public history is not erased.</p>'}
 <form method="post" action="/confirm">${hidden('ticket',ticket)}<label><input type="checkbox" name="approve" value="yes" required> I explicitly approve releasing exactly this public revision or retraction, including all facts and official URLs.</label><button>Release and request website build</button></form><p><a href="/">Discard and return</a></p>`;
}
function stub(env){return env.OWNER_NOTICE_LEDGER.get(env.OWNER_NOTICE_LEDGER.idFromName('owner-notice-v2'))}
async function internal(env,path,value){const r=await stub(env).fetch(INTERNAL+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(value)});if(!r.ok)throw Error('private state rejected');return JSON.parse(await boundedText(r,1_400_000))}
async function values(req,expected){
 if(req.headers.get('origin')!==ORIGIN||(req.headers.get('sec-fetch-site')&&req.headers.get('sec-fetch-site')!=='same-origin')||(req.headers.get('content-type')||'').split(';')[0].trim().toLowerCase()!=='application/x-www-form-urlencoded')throw Error('invalid request');
 const fields={};for(const [k,v]of new URLSearchParams(await boundedText(req,32000))){if(Object.hasOwn(fields,k)||!expected.includes(k))throw Error('invalid fields');fields[k]=v}
 if(Object.keys(fields).length!==expected.length)throw Error('missing fields');return fields;
}
const configured=env=>env.OWNER_NOTICE_V2_ENABLED==='true'&&env.OWNER_NOTICE_LEDGER&&typeof env.OWNER_NOTICE_CONTENT_TOKEN==='string'&&validHook(env.OWNER_NOTICE_DEPLOY_HOOK_URL);
export function createHandler({fetcher=fetch,clock=Date.now}={}){
 return {async fetch(req,env){
  let u;try{u=new URL(req.url)}catch{return res('Not found',404)}
  if(u.origin!==ORIGIN||u.search||u.hash||!configured(env))return res('Not found',404);
  const actionPath=/^\/(edit|retract)\/(manual-[a-f0-9]{24})$/.exec(u.pathname);
  if(!(req.method==='GET'&&(u.pathname==='/'||actionPath)||req.method==='POST'&&['/preview','/confirm'].includes(u.pathname)))return res('Not found',404);
  let owner;try{owner=await verifyAccess(req,env,{fetcher,now:clock})}catch{return res('Access denied',403)}
  try{
   if(req.method==='GET'){
    const status=await internal(env,'/status',{sub:owner.sub}),csrf=await signTicket(env,owner,'owner-v2-form',null,clock());
    if(actionPath){const record=status.records.find(r=>r.id===actionPath[2]&&r.status==='active');if(!record)throw Error('unknown record');return page('Private notice desk',actionPath[1]==='retract'?retractForm(csrf,record):form(csrf,status,record))}
    return page('Private notice desk',form(csrf,status));
   }
   if(u.pathname==='/preview'){
    // Parse exact shape once with bounded form body; action is validated below.
    if(req.headers.get('origin')!==ORIGIN||(req.headers.get('sec-fetch-site')&&req.headers.get('sec-fetch-site')!=='same-origin')||(req.headers.get('content-type')||'').split(';')[0].trim().toLowerCase()!=='application/x-www-form-urlencoded')throw Error('invalid request');
    const clone=req.clone(),raw=new URLSearchParams(await boundedText(clone,32000));const retract=raw.get('action')==='retract';
    const base=['csrf','action','id','revision','agency','reference','kind','confirmation'];
    const v=await values(req,retract?base:[...base,...DATA_FIELDS.map(([k])=>k)]);
    await verifyTicket(env,owner,'owner-v2-form',v.csrf,clock());if(!/^(0|[1-9]\d{0,5})$/.test(v.revision))throw Error('invalid revision');
    const data=retract?null:Object.fromEntries(DATA_FIELDS.map(([k])=>[k,(k.endsWith('Url')?v[k].trim():v[k].trim().replace(/[\r\n\t]+/g,' '))]));
    const out=await internal(env,'/draft',{sub:owner.sub,draft:{action:v.action,agency:v.agency,reference:v.reference.trim(),kind:v.kind,id:v.id,expectedRevision:Number(v.revision),confirmation:v.confirmation,data}});
    const ticket=await signTicket(env,owner,'owner-v2-confirm',{id:out.id},clock());return page('Confirm private draft',preview(out,ticket));
   }
   const v=await values(req,['ticket','approve']);if(v.approve!=='yes')throw Error('confirmation missing');
   const {id}=await verifyTicket(env,owner,'owner-v2-confirm',v.ticket,clock());
   const out=await internal(env,'/confirm',{sub:owner.sub,id});
   return page('Owner release status',`<h1>${esc(out.status)}</h1><p>${esc(out.message||'Public data confirmed; website deployment is not yet confirmed.')}</p><p>${esc(out.noticeId||'')} ${out.revision?' · revision '+esc(out.revision):''}</p>${out.digest?`<p>Released data digest: <code>${esc(out.digest)}</code></p><p>Verify the same digest in the <a href="https://sarkarpe.com/manual-notice-data-status.json" target="_blank" rel="noopener noreferrer">production status</a> after deployment.</p>`:''}${out.buildId?`<p>Build request ID: <code>${esc(out.buildId)}</code></p>`:''}<p><a href="/">Return to notice desk</a></p>`);
  }catch{return res('Private request denied, source conflict, expired draft or release unavailable. No success is assumed. Return to the desk to reconcile or preview again.',400)}
 }};
}
export default createHandler();
