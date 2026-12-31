// Shared WebCrypto-only typed owner-publication contract. No network / HTML.
export const BRANCH='owner-notice-public-data', FILE='manual-notices.json', MAX_BYTES=900_000, MAX_RECORDS=100;
export const AGENCIES=Object.freeze({nta:'National Testing Agency',upsc:'Union Public Service Commission'});
export const KINDS=Object.freeze(['job','exam-application','admit-card','city-slip','correction','answer-key','result','exam-date','admission','counselling','scholarship','scheme','syllabus','certificate','policy']);
export const SCOPES=Object.freeze(['central','state','bank','contract','departmental','exam','public-service']);
export const TIMINGS=Object.freeze(['window','released','closed','announced']);
export const DATA_FIELDS=Object.freeze([
 ['title','Original title',140],['scope','Audience',24],['sourceUrl','Exact public official PDF URL',1000],['supportingUrl','Optional reviewed official supporting/application information link',1000],['syllabusUrl','Optional official syllabus PDF link',1000],
 ['publishedAt','Official publication date',10],['startDate','Application opening date (if stated)',10],['deadline','Stated closing or event date',10],['cutoffTime','Stated closing time (IST)',5],['timing','Timing type',12],
 ['summary','Original summary',500],['eligibility','Eligibility',400],['qualification','Qualification',240],['region','Region',100],['vacancy','Vacancies',240],['salary','Pay or stipend',240],['age','Age conditions',240],['fee','Application fee',240],['syllabus','Syllabus / exam pattern',600],
 ['nextStep','How to apply / what to do',500],['context','Additional source-specific context',1200],['check1','Checklist step 1',400],['check2','Checklist step 2',400],['check3','Checklist step 3',400],['limitations','What the notice cannot establish',600],['officialLocator','Exact source locator (page / section / item)',160]
]);
const OPTIONAL=new Set(['supportingUrl','syllabusUrl','startDate','deadline','cutoffTime','qualification','region','vacancy','salary','age','fee','syllabus']);
export const requiredField=k=>!OPTIONAL.has(k);
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const ok=(c,m)=>{if(!c)throw Error(m)};
// Reject candidate-level or personal result/list path tokens, including
// normal PDF basenames, camelCase and hyphen/underscore/dot separators.
// This conservative screen is not a guarantee: owner source/review remains mandatory.
const PRIVATE=/(?:^|\/)(?:\d{10,})(?:\.[A-Za-z0-9]+)?(?:\/|$)/iu;
function privatePath(path){
 const words=path.replace(/([a-z0-9])([A-Z])/g,'$1 $2').replace(/[^A-Za-z0-9]+/g,' ').trim();
 return PRIVATE.test(path)||/\b(?:candidates?|students?|score\s*cards?|individual\s*results?|merit\s*lists?|roll\s*(?:numbers?|nos?|lists?)|(?:selected|qualified|shortlisted)\s*(?:candidates?|students?|applicants?|lists?)|login|accounts?|profiles?)\b/iu.test(words);
}
const IDENTITY=/\b[A-Z]{5}[0-9]{4}[A-Z]\b|\b[A-Z]{3}[0-9]{7}\b|\b[A-Z][0-9]{7}\b|\b(?:pan|passport|voter|epic|aadhaar|aadhar|roll|registration|application|candidate|student)\s*(?:id\b|no\.?\b|number\b|#|:)\s*[:#]?\s*[\p{L}\p{Nd}_-]+|\b(?:candidate|student|applicant)\s+(?:name|details|list|record|marks|score|rank|selected|[A-Z][a-z]+\s+[A-Z][a-z]+)\b|\b(?:selected|shortlisted|qualified)\s+candidate(?:s)?\s+(?:list|name|roll)\b/iu;
const SENSITIVE=/(?:https?:\/\/|www\.|@|(?:^|[^\p{L}\p{Nd}_])(?:\p{Decimal_Number}[ -]?){10,}(?![\p{L}\p{Nd}_])|(?:password|otp|token|api key)\s*[:=]|^#{1,6}\s)/iu;
function text(v,max,min=1){ok(typeof v==='string'&&v===v.trim()&&v.length>=min&&v.length<=max&&!/[\u0000-\u001f\u007f<>\[\]]/u.test(v)&&!IDENTITY.test(v)&&!SENSITIVE.test(v),'Invalid or private text');return v;}
const dateOk=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v&&v>='2000-01-01'&&v<='2100-01-01';
export function istToday(now=Date.now()){const t=new Date(now+5.5*60*60*1000);return t.toISOString().slice(0,10)}
const pdfRules={nta:[['nta.gov.in',/^\/cms\/uploads\/[A-Za-z0-9_.-]+\.pdf$/i],['www.nta.gov.in',/^\/cms\/uploads\/[A-Za-z0-9_.-]+\.pdf$/i],['nta.ac.in',/^\/Download\/Notice\/[A-Za-z0-9_.-]+\.pdf$/i]],upsc:[['www.upsc.gov.in',/^\/uploads\/\d{4}\/\d{2}\/[A-Za-z0-9_.-]+\.pdf$/i]]};
const reviewedDirectories={nta:new Set(['https://nta.gov.in/notices/','https://www.nta.gov.in/exams/acc-cee/','https://www.nta.gov.in/exams/cmat/']),upsc:new Set(['https://www.upsc.gov.in/advertisements/','https://www.upsc.gov.in/results-marksheets/'])};
export function safeOfficialUrl(value,agency,{directory=false}={}){
 ok(typeof value==='string'&&value.length<=1000&&value.startsWith('https://')&&!/[?%@\\]/.test(value)&&!value.includes('..'),'Invalid official URL');
 const u=new URL(value);ok(u.href===value&&!u.username&&!u.password&&!u.port&&!u.pathname.includes('//')&&(!u.hash||/^#page=[1-9]\d{0,3}$/.test(u.hash))&&!privatePath(u.pathname)&&!IDENTITY.test(u.pathname.replaceAll('/',' ')),'Invalid official URL');
 ok(Object.hasOwn(pdfRules,agency)&&(pdfRules[agency].some(([host,rule])=>host===u.hostname&&rule.test(u.pathname))||(directory&&reviewedDirectories[agency].has(value))),'Official path not reviewed');return value;
}
export async function noticeId(agency,reference,kind){
 ok(Object.hasOwn(AGENCIES,agency)&&KINDS.includes(kind),'Unknown notice identity');text(reference,120);ok(/^[\x20-\x7e]+$/.test(reference)&&!reference.includes('|'),'Invalid reference');
 const data=new TextEncoder().encode([agency,reference.toLowerCase(),kind].join('|'));const hash=await crypto.subtle.digest('SHA-256',data);return 'manual-'+Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('').slice(0,24);
}
function validateData(input,agency,reviewedAt){
 ok(exact(input,DATA_FIELDS.map(([k])=>k)),'Unexpected notice fields');
 const data={};for(const [k,,max]of DATA_FIELDS){const v=input[k];if(v===''&&OPTIONAL.has(k)){data[k]='';continue}
 if(k==='sourceUrl'||k==='supportingUrl'||k==='syllabusUrl')data[k]=safeOfficialUrl(v,agency,{directory:k==='supportingUrl'});
 else data[k]=text(v,max,({summary:60,eligibility:15,nextStep:25,context:50,check1:25,check2:25,check3:25,limitations:20,officialLocator:5})[k]||1);
 }
 ok(SCOPES.includes(data.scope)&&TIMINGS.includes(data.timing)&&dateOk(data.publishedAt)&&data.publishedAt<=reviewedAt,'Invalid date or audience');
 for(const k of ['startDate','deadline'])ok(!data[k]||dateOk(data[k]),'Invalid stated date');
 ok(!data.deadline||data.deadline>=data.publishedAt,'Deadline before source date');
 ok(!data.startDate||data.timing==='window'&&data.deadline&&data.startDate<=data.deadline,'Invalid opening date');
 ok(data.timing!=='window'||data.deadline,'Application deadline required');
 ok(!data.cutoffTime||data.timing==='window'&&data.deadline&&/^([01]\d|2[0-3]):[0-5]\d$/.test(data.cutoffTime),'Invalid closing time');
 ok(new Set([data.check1,data.check2,data.check3]).size===3,'Duplicate checklist steps');
 ok([data.context,data.limitations,data.eligibility,data.qualification,data.region,data.vacancy,data.salary,data.age,data.fee,data.syllabus,data.nextStep,data.check1,data.check2,data.check3].join(' ').trim().split(/\s+/).length>=150,'Insufficient original detail');
 return data;
}
export const emptyRelease=()=>({version:1,sequence:0,records:[]});
export async function validateRelease(input,now=Date.now()){
 ok(exact(input,['version','sequence','records'])&&input.version===1&&Number.isSafeInteger(input.sequence)&&input.sequence>=0&&Array.isArray(input.records)&&input.records.length<=MAX_RECORDS,'Invalid manual release');
 const ids=new Set(),sources=new Set(),titles=new Set();let sequence=0;
 for(const r of input.records){
 ok(exact(r,['id','agency','reference','kind','revision','status','reviewedAt','data'])&&r.id===await noticeId(r.agency,r.reference,r.kind)&&!ids.has(r.id)&&Number.isSafeInteger(r.revision)&&r.revision>=1&&['active','retracted'].includes(r.status)&&dateOk(r.reviewedAt)&&r.reviewedAt<=istToday(now),'Invalid manual record');
 ids.add(r.id);sequence+=r.revision;
 if(r.status==='retracted'){ok(r.data===null&&r.revision>=2,'Invalid retraction');continue}
 const d=validateData(r.data,r.agency,r.reviewedAt);const source=stripHash(d.sourceUrl),title=titleKey(r.agency,r.kind,d.title);
 ok(!sources.has(source)&&!titles.has(title),'Duplicate manual source/title');sources.add(source);titles.add(title);
 }
 ok(sequence===input.sequence,'Invalid release sequence');return input;
}
export const stripHash=url=>String(url).split('#')[0];
const normalize=s=>String(s).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const titleKey=(agency,kind,title)=>[normalize(agency),kind,normalize(title)].join('|');
export async function validateDraft(input,now=Date.now()){
 ok(exact(input,['action','agency','reference','kind','id','expectedRevision','confirmation','data']),'Invalid draft');
 const {action,agency,reference,kind,id,expectedRevision,confirmation,data}=input,reviewedAt=istToday(now);const key=await noticeId(agency,reference,kind);
 ok(['add','edit','retract'].includes(action)&&confirmation==='yes'&&Number.isSafeInteger(expectedRevision)&&expectedRevision>=0&&expectedRevision<=100000,'Invalid draft authorization');
 ok(action==='add'?id===''&&expectedRevision===0:id===key&&expectedRevision>=1,'Stale or wrong immutable notice identity');
 if(action==='retract')ok(data===null,'Retraction must not send content');
 return {action,agency,reference,kind,id:key,expectedRevision,reviewedAt,data:action==='retract'?null:validateData(data,agency,reviewedAt)};
}
export async function applyDraft(release,draft,now=Date.now()){
 await validateRelease(release,now);const checked=await validateDraft({action:draft.action,agency:draft.agency,reference:draft.reference,kind:draft.kind,id:draft.action==='add'?'':draft.id,expectedRevision:draft.expectedRevision,confirmation:'yes',data:draft.data},now);
 ok(checked.reviewedAt===draft.reviewedAt&&checked.id===draft.id,'Draft expired or changed');
 const prior=release.records.find(r=>r.id===draft.id);
 ok(draft.action==='add'?!prior:prior?.status==='active'&&prior.revision===draft.expectedRevision&&prior.agency===draft.agency&&prior.reference===draft.reference&&prior.kind===draft.kind,'Stale, duplicate or retracted notice');
 const record={id:draft.id,agency:draft.agency,reference:draft.reference,kind:draft.kind,revision:draft.expectedRevision+1,status:draft.action==='retract'?'retracted':'active',reviewedAt:draft.reviewedAt,data:draft.data};
 const next={version:1,sequence:release.sequence+1,records:[...release.records.filter(r=>r.id!==record.id),record].sort((a,b)=>a.id.localeCompare(b.id,'en'))};
 await validateRelease(next,now);ok(new TextEncoder().encode(JSON.stringify(next)).length<=MAX_BYTES,'Manual release capacity reached');return next;
}
export function projectRecord(r){
 if(r.status!=='active')return null;const d=r.data,kind=r.kind,agency=AGENCIES[r.agency],n={id:r.id,kind,title:d.title,agency,publishedAt:d.publishedAt,checkedAt:r.reviewedAt,sourceUrl:d.sourceUrl,summary:d.summary,eligibility:d.eligibility,nextStep:d.nextStep,windowLabel:d.timing==='window'?'Application window':'Stated date',scope:d.scope,timing:d.timing};
 for(const k of ['startDate','deadline','cutoffTime','region','qualification','vacancy','fee','age','supportingUrl'])if(d[k])n[k]=d[k];
 if(d.deadline)n.deadlineText=d.deadline+(d.cutoffTime?' · '+d.cutoffTime+' IST':d.timing==='window'?' · exact closing time not stated':' · verify event time');
 const facts=[['Official reference',r.reference],['Eligibility',d.eligibility],['What to do',d.nextStep]];
 for(const [key,label]of [['qualification','Qualification'],['region','Region'],['vacancy','Vacancies'],['salary','Pay or stipend'],['age','Age conditions'],['fee','Fee'],['syllabus','Syllabus / exam pattern']])if(d[key])facts.push([label,d[key]]);
 const stamp=JSON.stringify(Object.entries(n).filter(([k,v])=>k!=='checkedAt'&&v!==undefined).sort(([a],[b])=>a.localeCompare(b,'en')));
 const detail={heading:'Facts in the source notice',facts,context:d.context,checklist:[d.check1,d.check2,d.check3],limitations:'Owner-reviewed source summary, not independently verified by the publishing system. '+d.limitations,reference:'Owner-reviewed official issuer reference '+r.reference+' · '+d.officialLocator,reviewedSource:stamp,detailReviewedAt:r.reviewedAt};
 return {notice:n,detail,syllabusUrl:d.syllabusUrl||undefined};
}
export const curatedReferences=Object.freeze({
 'acc-cee-2027-admit-card':'ACC CEE admit-card notice 28 December 2026',
 'cmat-2027-correction':'CMAT 2027 correction notice 28 December 2026',
 'swayam-2026-imb26-city':'SWAYAM IMB26 MG250 city notice 27 December 2026',
 'ugc-net-2026-dec-provisional-key':'UGC-NET provisional key notice 27 December 2026',
 'cuet-pg-2027-application':'CUET PG 2027 public notice 21 December 2026',
 'upsc-16-2026':'16/2026','upsc-15-2026-assistant-legislative-counsel':'15/2026',
 'upsc-cbi-dsp-ldce-2027':'CBI DSP LDCE 2027 notice 16 December 2026'
});
const canonicalAgency=s=>normalize(AGENCIES[s]||s);
function canonicalRef(agency,reference){
 if(!reference)return '';
 if(canonicalAgency(agency)===canonicalAgency('upsc')){const m=String(reference).match(/\b(\d{1,2})\s*\/\s*(20\d{2})\b/);if(m)return Number(m[1])+'/'+m[2]}
 return normalize(reference);
}
const tokens=s=>new Set(normalize(s).split(' ').filter(x=>x.length>=3&&!['the','for','and','notice','update','announcement','official','recruitment'].includes(x)));
function similar(a,b){const x=tokens(a),y=tokens(b),shared=[...x].filter(v=>y.has(v)).length;return shared>=3&&shared/Math.max(1,new Set([...x,...y]).size)>=.65}
function sameNotice(a,b){
 if(a.id===b.id)return true;
 const sourceA=[a.sourceUrl,a.supportingUrl].filter(Boolean).map(stripHash),sourceB=[b.sourceUrl,b.supportingUrl].filter(Boolean).map(stripHash);
 // Supporting directory links can legitimately serve multiple items; compare
 // primary source against other primary or supporting PDF only.
 if(sourceA[0]===sourceB[0]||sourceB.slice(1).some(u=>/\.pdf$/i.test(u)&&sourceA[0]===u)||sourceA.slice(1).some(u=>/\.pdf$/i.test(u)&&sourceB[0]===u))return true;
 if(canonicalAgency(a.agency)!==canonicalAgency(b.agency)||a.kind!==b.kind)return false;
 const ar=canonicalRef(a.agency,a.reference),br=canonicalRef(b.agency,b.reference);
 return !!ar&&ar===br||normalize(a.title)===normalize(b.title)||similar(a.title,b.title);
}
export function guardAgainstCollisions(manual,existing){
 const prior=[...existing];for(const n of manual){ok(!prior.some(other=>sameNotice(n,other)),'Manual notice conflicts with existing curated/automatic record');prior.push(n)}
}
export function identityRows(rows,references={}){
 return rows.map(n=>({id:n.id,agency:n.agency,kind:n.kind,title:n.title,sourceUrl:n.sourceUrl,supportingUrl:n.supportingUrl||'',reference:references[n.id]||'',publishedAt:n.publishedAt}));
}
export function validateIdentityIndex(value,now=Date.now()){
 ok(exact(value,['version','generatedAt','records'])&&value.version===1&&typeof value.generatedAt==='string'&&Number.isFinite(Date.parse(value.generatedAt))&&now-Date.parse(value.generatedAt)>=-60000&&now-Date.parse(value.generatedAt)<=24*60*60*1000&&Array.isArray(value.records)&&value.records.length<=500,'Current public notice identity index unavailable');
 for(const r of value.records){ok(exact(r,['id','agency','kind','title','sourceUrl','supportingUrl','reference','publishedAt'])&&Object.values(r).every(v=>typeof v==='string'&&v.length<=1000)&&/^[a-z0-9-]+$/.test(r.id)&&r.agency&&r.title&&dateOk(r.publishedAt)&&r.sourceUrl.startsWith('https://'),'Invalid public notice identity index')}
 return value.records;
}
export const releaseIdentities=doc=>doc.records.filter(r=>r.status==='active').map(r=>({...projectRecord(r).notice,reference:r.reference}));
