import {createHash} from 'node:crypto';
import {UPPSC_ID,UPPSC_MODE,verifyUPPSCSpec,verifyUPPSCRecord} from './uppsc-notice-contract.mjs';
const KINDS=new Set(['job','exam-application','admit-card','city-slip','correction','answer-key','result','cutoff','scorecard','merit-list','exam-date','admission','counselling','scholarship','scheme','syllabus','certificate','policy']);
const AUTO_KINDS=new Set([...KINDS].filter(k=>!['result','scorecard','merit-list','cutoff'].includes(k)));
const IDENTITY=/\b[A-Z]{5}[0-9]{4}[A-Z]\b|\b[A-Z]{3}[0-9]{7}\b|\b[A-Z][0-9]{7}\b|\b(?:pan|passport|voter|epic|aadhaar|aadhar|roll|registration|application|candidate|student)\s*(?:id\b|no\.?\b|number\b|#|:)\s*[:#]?\s*[\p{L}\p{Nd}_-]+|\b(?:candidate|student|applicant)\s+(?:name|details|list|record|marks|score|rank|selected|[A-Z][a-z]+\s+[A-Z][a-z]+)\b|\b(?:selected|shortlisted|qualified)\s+candidate(?:s)?\s+(?:list|name|roll)\b/iu;
const SCOPES=new Set(['central','state','bank','contract','departmental','exam','public-service']);
const EDUCATION=new Set(['primary','class10','class12','iti','diploma','certificate','graduate','postgraduate']);
const DETAIL_FIELDS=new Set(['title','agency','vacancy','qualification','age','salary','fee','eligibility','syllabus','howToApply','startDate','deadline','cutoffTime','deadlineText','region','educationTags']);
const requiredNotice=['id','kind','scope','agency','title','summary','eligibility','nextStep','windowLabel','timing','publishedAt','checkedAt','sourceUrl'];
const optionalNotice=['region','qualification','vacancy','fee','age','startDate','deadline','cutoffTime','deadlineText','educationTags'];
const own=(o,k)=>Object.hasOwn(o,k);
const obj=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
function keys(o,required,optional=[]){if(!obj(o)||required.some(k=>!own(o,k))||Object.keys(o).some(k=>!required.includes(k)&&!optional.includes(k)))throw Error('Unexpected automatic notice schema')}
function canon(v){if(v===null||typeof v!=='object')return JSON.stringify(v);if(Array.isArray(v))return '['+v.map(canon).join(',')+']';return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canon(v[k])).join(',')+'}'}
export const recordDigest=rows=>createHash('sha256').update(canon(rows),'utf8').digest('hex');
export const emptyAutoArtifact=()=>({version:1,mode:'live',records:[],digest:recordDigest([])});
const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
function plain(v,max=1000){if(typeof v!=='string'||v.trim()!==v||v.length<1||v.length>max||/[\x00-\x1f<>\[\]@]|https?:\/\/|www\.|(?:\p{Nd}[ -]?){10,}|\b(?:roll|registration|aadhaar|phone|mobile)\s*(?:no\.?|number|#|:)\s*\p{Nd}/iu.test(v)||IDENTITY.test(v))throw Error('Unsafe auto-notice text')}
function tags(v){if(!Array.isArray(v)||!v.length||v.length>7||new Set(v).size!==v.length||v.some(t=>!EDUCATION.has(t)))throw Error('Invalid auto education tags')}
function allowedUrl(v,spec){const u=new URL(v);if(u.protocol!=='https:'||u.host!==spec.host||u.username||u.password||u.search||!u.pathname.startsWith(spec.noticePathPrefix)||u.pathname.includes('%')||u.pathname.includes('//')||v.includes('/../')||!/^\/[A-Za-z0-9_./-]+$/.test(u.pathname)||u.hash&&!/^#page=[1-9]\d{0,3}$/.test(u.hash)||u.href!==v||/(?:^|\/)(?:candidate|student|scorecard|individual-result|login|account|profile|merit-list|roll-number)(?:[/_.-]|$)|(?:\p{Nd}[ -]?){10,}/iu.test(u.pathname)||IDENTITY.test(u.pathname.replaceAll('/',' ')))throw Error('Unapproved automatic URL')}
const SHAR_ID='sdsc-shar-recruitment',SHAR_MODE='shar-html-v1';
const SHAR_HOST='apps.shar.gov.in',SHAR_FEED='https://apps.shar.gov.in/Recruitment/main.jsp',SHAR_POLICY='https://apps.shar.gov.in/Recruitment/copyright.jsp',SHAR_PREFIX='/Recruitment/css/images/';
const SHAR_FIELDS=['title','agency','eligibility','howToApply','startDate','deadline','deadlineText'];
const SHAR_ELIGIBILITY="Post-specific eligibility is stated in the linked detailed advertisement; this public listing does not establish an individual applicant's eligibility.";
const SHAR_LOCATORS={title:'Recruitment main page: advertisement heading',agency:'Recruitment main page: issuer heading',eligibility:'Recruitment main page: detailed advertisement link',howToApply:'Recruitment main page: advertisement and important dates table',startDate:'Important dates: registration starts on',deadline:'Important dates: registration closes on',deadlineText:'Important dates: registration closes on'};
function sharContract(spec){
 if(spec.id!==SHAR_ID||spec.mode!==SHAR_MODE||spec.host!==SHAR_HOST||spec.feed!==SHAR_FEED||spec.robots!=='https://'+SHAR_HOST+'/robots.txt'||spec.policy!==SHAR_POLICY||spec.permissionEvidence!==SHAR_POLICY||spec.schemaEvidence!==SHAR_FEED||spec.noticePathPrefix!==SHAR_PREFIX||spec.robotsUnavailablePolicy!=='verified-404-only'||spec.pollIntervalMinutes!==30||canon(spec.allowedFieldsByKind)!==canon({job:SHAR_FIELDS}))throw Error('Invalid exact SHAR adapter contract');
}
function sharRecord(r){
 const n=r.notice,d=r.detail,m=/^SDSC SHAR\/RMT\/(\d{2})\/(\d{4})$/.exec(r.reference);
 if(!m||n.kind!=='job'||n.scope!=='central'||n.agency!=='Satish Dhawan Space Centre SHAR'||n.title!=='SDSC SHAR recruitment advertisement '+m[1]+'/'+m[2]||n.sourceUrl!=='https://'+SHAR_HOST+SHAR_PREFIX+'Advt'+m[1]+'_'+m[2]+'.pdf'||n.eligibility!==SHAR_ELIGIBILITY||n.publishedAt.slice(0,4)!==m[2]||!['window','closed'].includes(n.timing)||Object.keys(n).some(k=>!requiredNotice.includes(k)&&!['startDate','deadline','deadlineText'].includes(k))||!n.startDate||!n.deadline||n.deadlineText!==n.deadline+' (exact time not verified)'||n.publishedAt>n.startDate||n.startDate>n.deadline||n.timing==='closed'&&n.checkedAt<n.deadline||n.timing==='window'&&(n.checkedAt<n.startDate||n.checkedAt>n.deadline))throw Error('Unverified SHAR notice facts');
 if(d.sections.length!==SHAR_FIELDS.length||d.sections.some(s=>!SHAR_FIELDS.includes(s.field)||SHAR_LOCATORS[s.field]!==s.locator))throw Error('Unverified SHAR fact locators');
 const times=/^The portal lists registration from (\d{4}-\d{2}-\d{2}) at ((?:[01]\d|2[0-3]):[0-5]\d) hrs to (\d{4}-\d{2}-\d{2}) at ((?:[01]\d|2[0-3]):[0-5]\d) hrs and payment closing (\d{4}-\d{2}-\d{2}) at ((?:[01]\d|2[0-3]):[0-5]\d) hrs \(timezone not stated\)\. Read the linked advertisement and check the issuing recruitment portal before acting\.$/.exec(n.nextStep);
 if(!times||times[1]!==n.startDate||times[3]!==n.deadline||!validDate(times[5])||times[5]<times[3]||Date.parse(times[5])-Date.parse(times[1])>180*86400000||times[1]===times[3]&&times[2]>=times[4]||times[3]===times[5]&&times[6]<times[4])throw Error('Unverified SHAR procedural dates');
}
function permission(spec,now,stage){
 if(!spec||!/^([a-z0-9][a-z0-9-]{1,63})$/.test(spec.id)||!['structured-json-v1',SHAR_MODE,UPPSC_MODE].includes(spec.mode)||spec.publicationApproved!==true||spec.retentionApproved!==true||spec.privacyReviewed!==true||spec.dataClassification!=='aggregate-public-notice-v1'||!/^[a-z0-9.-]+\.(gov|nic|ac)\.in$/.test(spec.host||'')||!/^\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*\/$/.test(spec.noticePathPrefix||''))throw Error('Source is not publication-approved');
 for(const k of ['feed','robots','policy','permissionEvidence','schemaEvidence'])allowedUrl(spec[k],{host:spec.host,noticePathPrefix:'/'});
 if(spec.robots!=='https://'+spec.host+'/robots.txt')throw Error('Unverified robots URL');
 const begin=Date.parse(spec.permissionReviewedAt),end=Date.parse(spec.permissionExpiresAt);
 if(![spec.permissionReviewedAt,spec.permissionExpiresAt].every(x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/.test(x))||!Number.isFinite(begin)||!Number.isFinite(end)||begin>+now||end<=begin||end-begin>30*86400000)throw Error('Unverified permission dates');
 if(stage==='publish'&&(spec.automationApproved!==true||+now>=end))throw Error('Source automation approval expired or revoked');
 if(spec.mode===SHAR_MODE)sharContract(spec);else if(spec.id===SHAR_ID)throw Error('SHAR requires reviewed HTML mode');
 if(spec.mode===UPPSC_MODE)verifyUPPSCSpec(spec);else if(spec.id===UPPSC_ID)throw Error('UPPSC requires reviewed table mode');
 const fields=spec.allowedFieldsByKind;
 if(!obj(fields)||!Object.keys(fields).length)throw Error('Missing approved source field contract');
 for(const [kind,allowed] of Object.entries(fields)){
  if(!AUTO_KINDS.has(kind)||!Array.isArray(allowed)||new Set(allowed).size!==allowed.length||allowed.some(k=>!DETAIL_FIELDS.has(k))||!['title','agency','eligibility'].every(k=>allowed.includes(k))||['job','exam-application','admission'].includes(kind)&&!allowed.includes('howToApply'))throw Error('Unverified aggregate fields');
 }
 return fields;
}
export function validateAutoArtifact(doc,registry,{stage='retain',now=new Date(),today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}={}){
 if(!['retain','publish'].includes(stage)||!(now instanceof Date)||!Number.isFinite(+now))throw Error('Invalid validation stage');
 keys(doc,['version','mode','records','digest']);
 if(doc.version!==1||doc.mode!=='live'||!Array.isArray(doc.records)||doc.records.length>400||doc.digest!==recordDigest(doc.records))throw Error('Automatic data artifact invalid');
 if(!obj(registry)||registry.version!==1||!Array.isArray(registry.sources))throw Error('Invalid source registry');
 const specs=new Map(registry.sources.map(s=>[s.id,s])),ids=new Set();
 if(specs.size!==registry.sources.length)throw Error('Duplicate source identity');
 for(const r of doc.records){
  keys(r,['notice','detail','sourceId','reference','revision','factDigest'],['supersedes']);
  const spec=specs.get(r.sourceId),n=r.notice,d=r.detail;
  const approvedFields=permission(spec,now,stage);
  plain(r.reference,100);if(!/^[\x20-\x7e]+$/.test(r.reference)||r.reference.includes('|'))throw Error('Unverified official reference');
  if(!Number.isSafeInteger(r.revision)||r.revision<1||r.revision>30||!/^[a-f0-9]{64}$/.test(r.factDigest)||r.revision===1&&own(r,'supersedes')||r.revision>1&&!/^[a-f0-9]{64}$/.test(r.supersedes))throw Error('Invalid revision');
  keys(n,requiredNotice,optionalNotice);
  if(!/^auto-[a-f0-9]{24}$/.test(n.id)||ids.has(n.id)||!Object.hasOwn(approvedFields,n.kind)||!SCOPES.has(n.scope)||!['window','released','closed','announced'].includes(n.timing))throw Error('Invalid automatic notice');
  ids.add(n.id);
  for(const field of ['agency','title','summary','eligibility','nextStep','windowLabel'])plain(n[field]);
  for(const field of ['region','qualification','vacancy','fee','age','deadlineText'])if(own(n,field))plain(n[field]);
  if(own(n,'educationTags'))tags(n.educationTags);
  const expectedSummary=[n.agency+' issued a notice for '+n.title+'. Check the official announcement and any later changes before acting.','Review the documented requirements, dates and next steps for '+n.title+' in the '+n.agency+' notice.'];
  if(!expectedSummary.includes(n.summary))throw Error('Unsupported summary text');
  const windowLabels={window:'Stated application or action deadline',released:'Stated examination or notice date',closed:'Past stated deadline',announced:'Dates to verify'};if(n.windowLabel!==windowLabels[n.timing])throw Error('Unsupported timing label');
  if(n.deadline&&n.deadlineText!==n.deadline+(n.cutoffTime?' at '+n.cutoffTime+' IST':' (exact time not verified)'))throw Error('Inconsistent display deadline');
  if(!validDate(n.publishedAt)||!validDate(n.checkedAt)||n.publishedAt>n.checkedAt||n.checkedAt>today)throw Error('Invalid automatic notice dates');
  for(const field of ['startDate','deadline'])if(own(n,field)&&!validDate(n[field]))throw Error('Invalid automatic schedule');
  if(n.deadline&&(!n.deadlineText||n.deadline<n.publishedAt)||n.startDate&&n.deadline&&n.startDate>n.deadline||n.timing==='window'&&!n.deadline||n.cutoffTime&&(!n.deadline||!/^([01]\d|2[0-3]):[0-5]\d$/.test(n.cutoffTime)))throw Error('Invalid automatic window');
  allowedUrl(n.sourceUrl,spec);
  keys(d,['reviewedAt','intro','sections','sourceUrl']);
  if(!validDate(d.reviewedAt)||d.reviewedAt<n.publishedAt||d.reviewedAt>n.checkedAt||d.sourceUrl!==n.sourceUrl||d.intro!==n.summary||!Array.isArray(d.sections)||!d.sections.length||d.sections.length>DETAIL_FIELDS.size)throw Error('Invalid automatic detail');
  const fields=new Set();
  for(const s of d.sections){
   keys(s,['field','value','locator']);if(!approvedFields[n.kind].includes(s.field)||fields.has(s.field))throw Error('Invalid auto detail field');
   fields.add(s.field);plain(s.locator,80);
   if(s.field==='educationTags')tags(s.value);else plain(s.value,600);
   const target=s.field==='howToApply'?'nextStep':s.field;
   if(own(n,target)&&canon(n[target])!==canon(s.value))throw Error('Detail factual mismatch');
  }
  if(!fields.has('howToApply')&&n.nextStep!=='Open the official announcement and follow its instructions.')throw Error('Unsupported next step');
  if(['job','exam-application','admission'].includes(n.kind)&&!fields.has('howToApply'))throw Error('Missing application procedure');
  for(const f of ['title','agency','eligibility','region','qualification','vacancy','fee','age','startDate','deadline','cutoffTime','deadlineText','educationTags'])if(own(n,f)&&!fields.has(f))throw Error('Missing fact locator');
  if(spec.mode===SHAR_MODE)sharRecord(r);
  if(spec.mode===UPPSC_MODE)verifyUPPSCRecord(r);
  const normalized={id:n.id,sourceId:r.sourceId,reference:r.reference,kind:n.kind,scope:n.scope,publishedAt:n.publishedAt,sourceUrl:n.sourceUrl,revision:r.revision,timing:n.timing,facts:Object.fromEntries(d.sections.map(s=>[s.field,{value:s.value,locator:s.locator}]))};
  if(r.revision>1)normalized.supersedes=r.supersedes;
  if(n.id!=='auto-'+recordDigest([r.sourceId,r.reference.toLowerCase(),n.kind]).slice(0,24)||r.factDigest!==recordDigest(normalized))throw Error('Verified fact digest or identity mismatch');
 }
 return doc;
}
export function validateReplacement(previous,next){
 if(previous.mode!=='live'||next.mode!=='live')throw Error('Fixture data cannot publish');
 const rows=new Map(next.records.map(r=>[r.notice.id,r]));
 for(const old of previous.records){
  const n=rows.get(old.notice.id);if(!n||n.sourceId!==old.sourceId||n.reference!==old.reference||n.revision<old.revision)throw Error('Cannot silently delete or regress a published notice');
  if(n.revision>old.revision&&(n.revision!==old.revision+1||n.supersedes!==old.factDigest))throw Error('Unconfirmed publication lineage');
  if(n.sourceId===UPPSC_ID&&n.revision>old.revision)throw Error('UPPSC correction needs separate reviewed contract');
  if(n.sourceId===SHAR_ID&&n.revision>old.revision){
   const before=old.notice,after=n.notice;
   if(before.timing!=='window'||after.timing!=='closed'||canon({...after,timing:before.timing,windowLabel:before.windowLabel,checkedAt:before.checkedAt})!==canon(before)||canon({...n.detail,reviewedAt:old.detail.reviewedAt})!==canon(old.detail))throw Error('Unconfirmed SHAR correction');
  }
  if(n.revision===old.revision){
   if(n.factDigest!==old.factDigest||canon({...n.notice,checkedAt:old.notice.checkedAt})!==canon(old.notice)||canon(n.detail)!==canon(old.detail)||n.notice.checkedAt<old.notice.checkedAt)throw Error('Unexpected same-revision mutation');
  }
 }
}

export function validateNewPublication(previous,next,registry,{now=new Date(),today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(now)}={}){
 const old=new Map(previous.records.map(r=>[r.notice.id,r]));
 const changes=next.records.filter(r=>canon(r)!==canon(old.get(r.notice.id)));
 return validateAutoArtifact({...next,records:changes,digest:recordDigest(changes)},registry,{stage:'publish',now,today});
}

// Public-only source approval is not permission to publish via the private data ref.
export function validatePrivateAutoArtifact(doc,registry,options={}){
 const valid=validateAutoArtifact(doc,registry,options),publicIds=new Set(registry.sources.filter(s=>s.publicOnly===true).map(s=>s.id));
 if(valid.records.some(r=>publicIds.has(r.sourceId)))throw Error('Public-only source forbidden on private publication ref');
 return valid;
}
