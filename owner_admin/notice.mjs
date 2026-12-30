import {digest} from "./ticket.mjs";
export const FIELDS=Object.freeze([
  ["action","Action"],["noticeId","Notice ID"],["kind","Kind"],["category","Category"],["agency","Agency"],
  ["officialReference","Official reference"],["title","Title"],["publishedDate","Published date"],["sourceUrl","Source URL"],
  ["summary","Summary"],["reviewConfirmation","Review confirmation"]
]);
export const CONFIRM="I verified the official source and wrote an original summary without personal data.";
export const KINDS=Object.freeze(["result","job","admit-card","answer-key","scheme","policy"]);
export const HOSTS=Object.freeze(["nta.gov.in","www.nta.gov.in","www.upsc.gov.in","cms.upsc.gov.in"]);
const invalid=()=>new Error("invalid-notice");
const IDENTITY=/\b[A-Z]{5}[0-9]{4}[A-Z]\b|\b[A-Z]{3}[0-9]{7}\b|\b[A-Z][0-9]{7}\b|\b(?:pan|passport|voter|epic|aadhaar|aadhar|roll|registration|application|candidate|student)\s*(?:id\b|no\.?\b|number\b|#|:)\s*[:#]?\s*[\p{L}\p{Nd}_-]+|\b(?:candidate|student|applicant)\s+(?:name|details|list|record|marks|score|rank|selected|[A-Z][a-z]+\s+[A-Z][a-z]+)\b|\b(?:selected|shortlisted|qualified)\s+candidate(?:s)?\s+(?:list|name|roll)\b/iu;
const PRIVATE_PATH=/(?:^|\/)(?:candidate|student|scorecard|individual-result|login|account|profile|merit-list|roll-number)(?:[/_.-]|$)|(?:^|\/)\d{10,}(?:\.[A-Za-z0-9]+)?(?:\/|$)/iu;
const clean=(value,max)=>{
  if(typeof value!=="string")throw invalid();
  const v=value.trim();if(!v||v.length>max||/[\u0000-\u001f\u007f<>\[\]]/u.test(value))throw invalid();
  return v;
};
export function safeSource(value){
  value=clean(value,1000);if(!value.startsWith("https://")||/[?#%@\\]/.test(value)||value.includes(".."))throw invalid();
  let u;try{u=new URL(value)}catch{throw invalid()}
  if(!HOSTS.includes(u.hostname)||u.protocol!=="https:"||u.username||u.password||u.port||u.pathname==="/"||u.pathname.includes("//")||!/^\/[A-Za-z0-9_./-]*$/.test(u.pathname)||u.href!==value||PRIVATE_PATH.test(u.pathname)||IDENTITY.test(u.pathname.replaceAll("/"," ")))throw invalid();
  return value;
}
export async function validateNotice(input,now=Date.now()){
  if(!input||typeof input!=="object"||Array.isArray(input)||Object.keys(input).length!==FIELDS.length||FIELDS.some(([k])=>!Object.hasOwn(input,k)))throw invalid();
  const n={action:clean(input.action,7),noticeId:clean(input.noticeId,31),kind:clean(input.kind,12),
    category:clean(input.category,80),agency:clean(input.agency,100),officialReference:clean(input.officialReference,120),
    title:clean(input.title,140),publishedDate:clean(input.publishedDate,10),sourceUrl:safeSource(input.sourceUrl),
    summary:clean(input.summary,500),reviewConfirmation:clean(input.reviewConfirmation,100)};
  if(!["add","correct","retract"].includes(n.action)||!KINDS.includes(n.kind)||n.reviewConfirmation!==CONFIRM)throw invalid();
  const date=n.publishedDate,stamp=Date.parse(date+"T00:00:00Z");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(stamp)||new Date(stamp).toISOString().slice(0,10)!==date||date<"2000-01-01"||date>new Date(now).toISOString().slice(0,10))throw invalid();
  // Conservative obvious personal-data and Markdown-control guard. The independent
  // source/content reviewer must still check all data before any publication.
  if([n.category,n.agency,n.officialReference,n.title,n.summary].some(v=>/(?:https?:\/\/|www\.|@|(?:^|[^\p{L}\p{Nd}_])(?:\p{Decimal_Number}[ -]?){10,}(?![\p{L}\p{Nd}_])|(?:roll|registration|aadhaar|phone|mobile)\s*(?:no\.?|number|#|:)\s*\p{Decimal_Number}|^#{1,6}\s)/iu.test(v)||IDENTITY.test(v)))throw invalid();
  if([n.agency,n.officialReference,n.kind].some(v=>!/^[\x20-\x7e]+$/.test(v)||v.includes("|")))throw invalid();
  const key="notice-"+(await digest([n.agency,n.officialReference,n.kind].map(v=>v.toLowerCase()).join("|"))).slice(0,24);
  if(n.action==="add"?n.noticeId!=="none":n.noticeId!==key)throw invalid();
  return {notice:n,key};
}
export function issuePayload(n){
  return {title:"[Notice draft] "+n.title,body:FIELDS.map(([key,label])=>"### "+label+"\n\n"+n[key]).join("\n\n")+"\n"};
}
