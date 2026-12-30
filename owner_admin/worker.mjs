import {verifyAccess,boundedText} from "./auth.mjs";
import {signTicket,verifyTicket} from "./ticket.mjs";
import {FIELDS,KINDS,HOSTS,CONFIRM,validateNotice} from "./notice.mjs";
export {SubmissionLedger} from "./queue.mjs";
const ORIGIN="https://admin.sarkarpe.com",INTERNAL="https://owner-admin.internal";
const headers={"content-type":"text/html; charset=utf-8","cache-control":"no-store, private","pragma":"no-cache",
 "x-robots-tag":"noindex, nofollow, noarchive","x-content-type-options":"nosniff","x-frame-options":"DENY","referrer-policy":"no-referrer",
 "permissions-policy":"camera=(), microphone=(), geolocation=()",
 "content-security-policy":"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"};
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const response=(body,status=200)=>new Response(body,{status,headers});
const page=(title,body)=>response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><title>${esc(title)} · SarkarPe Owner</title><style>*{box-sizing:border-box}body{margin:0;background:#f5f3ee;color:#192c43;font:16px system-ui,sans-serif}main{max-width:760px;margin:30px auto;padding:24px;background:white;border:1px solid #dce3e8;border-radius:18px}h1{font-size:27px}label{display:block;margin:14px 0 4px;font-weight:600}select,input:not([type=checkbox]),textarea{display:block;width:100%;padding:10px;border:1px solid #9caabc;border-radius:7px;font:inherit}button{border:0;background:#173c61;color:white;padding:12px 18px;border-radius:8px;font:inherit;font-weight:600;margin-top:16px}small,p,dd{line-height:1.55;overflow-wrap:anywhere}dt{font-weight:600;margin-top:8px}dd{margin:2px 0 8px}a{color:#244b70}table{width:100%;border-collapse:collapse;font-size:14px}td,th{text-align:left;border-bottom:1px solid #e1e7ec;padding:7px;overflow-wrap:anywhere}code{overflow-wrap:anywhere} @media(max-width:600px){main{margin:10px;padding:16px}}</style></head><body><main>${body}</main></body></html>`);
const input=(k,label,max,placeholder="",value="")=>`<label for="${k}">${esc(label)}</label><input id="${k}" name="${k}" maxlength="${max}" placeholder="${esc(placeholder)}" value="${esc(value)}" required>`;
const select=(k,label,choices)=>`<label for="${k}">${esc(label)}</label><select id="${k}" name="${k}">${choices.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join("")}</select>`;
function form(ticket,history){
 const rows=history.length?history.map(r=>`<tr><td>${esc(r.at)}</td><td>${esc(r.action)}<br><code>${esc(r.noticeId)}</code></td><td>${esc(r.status)}${Number.isSafeInteger(r.issue)&&r.issue>0?` · <a rel="noreferrer" href="https://github.com/lazyinvestor1209/sarkarPe/issues/${r.issue}">Issue #${r.issue}</a>`:""}</td></tr>`).join(""):"<tr><td colspan='3'>No recorded submissions.</td></tr>";
 return `<h1>SarkarPe private notice desk</h1><p>Prepare an original, official-source notice draft. This form cannot publish directly to the public site. Corrections and retractions also go to independent review.</p><form method="post" action="/preview">
 <input type="hidden" name="csrf" value="${esc(ticket)}">${select("action","Action",["add","correct","retract"])}
 ${input("noticeId","Existing notice ID (none for add)",31,"notice-…","none")}
 ${select("kind","Notice kind",KINDS)}${input("category","Category",80)}${input("agency","Issuing agency",100,"NTA")}${input("officialReference","Exact official reference",120)}
 ${input("title","Original title",140)}
 <label for="publishedDate">Official published date</label><input id="publishedDate" name="publishedDate" type="date" required>
 ${input("sourceUrl","Exact official source HTTPS URL",1000,"https://www.nta.gov.in/…")}
 <small>Only reviewed official hosts: ${esc(HOSTS.join(", "))}. No personal records, credentials, copied notices or arbitrary links.</small>
 <label for="summary">Original summary (max 500 characters)</label><textarea id="summary" name="summary" maxlength="500" rows="5" required></textarea>
 <label><input type="checkbox" name="reviewConfirmation" value="${esc(CONFIRM)}" required> ${esc(CONFIRM)}</label>
 <button type="submit">Preview private draft</button></form>
 <h2>Recent queue events</h2><p>“Queued” means a private GitHub issue was confirmed, not published. “Sending” or “uncertain” must be reconciled in GitHub before retrying.</p><table><thead><tr><th>Time (UTC)</th><th>Notice</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table>`;
}
function preview(n,key,ticket){
 return `<h1>Confirm private notice draft</h1><p>This revision is not a public notice. Check the exact source yourself. No direct publication occurs.</p><p>Notice key: <code>${esc(key)}</code></p><dl>${FIELDS.map(([k,l])=>`<dt>${esc(l)}</dt><dd>${esc(n[k])}</dd>`).join("")}</dl>
 <form method="post" action="/submit"><input type="hidden" name="ticket" value="${esc(ticket)}"><label><input type="checkbox" name="approve" value="yes" required> I approve submitting this exact draft to the private review queue.</label><button type="submit">Submit for review</button></form><p><a href="/">Discard and return to form</a></p>`;
}
async function formValues(req,expected){
 const origin=req.headers.get("origin"),site=req.headers.get("sec-fetch-site");
 if(origin!==ORIGIN||(site&&site!=="same-origin")||(req.headers.get("content-type")||"").split(";")[0].trim().toLowerCase()!=="application/x-www-form-urlencoded")throw new Error("invalid-request");
 const body=await boundedText(req,24000),pairs=new URLSearchParams(body),seen=new Set();
 const values={};for(const [k,v]of pairs){if(!expected.includes(k)||seen.has(k))throw new Error("invalid-request");seen.add(k);values[k]=v}
 if(seen.size!==expected.length)throw new Error("invalid-request");return values;
}
function stub(env){return env.ADMIN_LEDGER.get(env.ADMIN_LEDGER.idFromName("private-notice-desk-v1"))}
function configured(env){return env.ADMIN_ENABLED==="true"&&typeof env.GH_NOTICE_QUEUE_TOKEN==="string"&&env.GH_NOTICE_QUEUE_TOKEN.length>0&&env.ADMIN_LEDGER}
export function createHandler({fetcher=fetch,clock=Date.now}={}){
 return {async fetch(req,env){
  let u;try{u=new URL(req.url)}catch{return response("Not found",404)}
  if(u.origin!==ORIGIN||u.search||u.hash||!configured(env))return response("Not found",404);
  if(![["GET","/"],["POST","/preview"],["POST","/submit"]].some(([m,p])=>m===req.method&&p===u.pathname))return response("Not found",404);
  let user;try{user=await verifyAccess(req,env,{fetcher,now:clock})}catch{return response("Access denied",403)}
  try{
   if(req.method==="GET"){
    const csrf=await signTicket(env,user,"form",null,clock());
    const rr=await stub(env).fetch(INTERNAL+"/status",{method:"GET"});if(!rr.ok)throw new Error("unavailable");
    const rows=JSON.parse(await boundedText(rr,65536));if(!Array.isArray(rows)||rows.length>30)throw new Error("unavailable");
    return page("Private notice desk",form(csrf,rows));
   }
   if(u.pathname==="/preview"){
    const values=await formValues(req,["csrf",...FIELDS.map(([k])=>k)]),csrf=values.csrf;delete values.csrf;
    await verifyTicket(env,user,"form",csrf,clock());
    const {notice,key}=await validateNotice(values,clock());
    const ticket=await signTicket(env,user,"submit",notice,clock());
    return page("Review draft",preview(notice,key,ticket));
   }
   const values=await formValues(req,["ticket","approve"]);
   if(values.approve!=="yes")throw new Error("invalid-request");
   const payload=await verifyTicket(env,user,"submit",values.ticket,clock()),{notice}=await validateNotice(payload,clock());
   const rr=await stub(env).fetch(INTERNAL+"/queue",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(notice)});
   if(!rr.ok)throw new Error("unavailable");
   const row=JSON.parse(await boundedText(rr,65536));
   if(!row||!["queued","sending","uncertain"].includes(row.status))throw new Error("unavailable");
   return page("Queue status",`<h1>Private queue status: ${esc(row.status)}</h1><p>${row.status==="queued"?"Private review issue confirmed. This notice has not been published.": "Submission may already exist. Check the private GitHub issue queue; do not repeat it blindly."}</p><p>${Number.isSafeInteger(row.issue)&&row.issue>0?`<a href="https://github.com/lazyinvestor1209/sarkarPe/issues/${row.issue}" rel="noreferrer">Open private issue #${row.issue}</a>`:"No verified issue number yet."}</p><p><a href="/">Return to notice desk</a></p>`);
  }catch{
   return response("Request denied or queue unavailable. Return to the notice desk and review the draft or reconcile the private queue. No success is assumed.",400);
  }
 }};
}
export default createHandler();
