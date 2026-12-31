// Independent exact review-only UPPSC projection validator. Never a live reader.
import {createHash} from 'node:crypto';
const SOURCE='uppsc-recruitment', BOARD='https://uppsc.up.nic.in/CandidatePages/Notifications.aspx';
const AGENCY='Uttar Pradesh Public Service Commission', EXAM='Judicial Service Civil Judge (Junior Division)';
const ELIGIBILITY='This public advertisement table does not state eligibility, vacancies, age, salary or the fee amount.';
function locators(ref){
 const prefix='Table row '+ref+': ';
 return {title:prefix+'examination and reference',agency:'Official UPPSC page: issuer heading',
 eligibility:prefix+'eligibility not listed',howToApply:prefix+'fee, reconciliation and modification dates',
 region:'Official UPPSC page: issuing commission and state',startDate:prefix+'application start date',
 deadline:prefix+'application last date',deadlineText:prefix+'application last date'};
}
const FIELDS=Object.keys(locators(''));
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function canon(v){if(v===null||typeof v!=='object')return JSON.stringify(v);if(Array.isArray(v))return '['+v.map(canon).join(',')+']';return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canon(v[k])).join(',')+'}'}
const hash=v=>createHash('sha256').update(canon(v),'utf8').digest('hex');
function exact(o,fields){if(!obj(o)||Object.keys(o).length!==fields.length||fields.some(k=>!Object.hasOwn(o,k)))throw Error('Unexpected UPPSC review data')}
const date=v=>typeof v==='string'&&/^20\d\d-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const time=v=>typeof v==='string'&&/^20\d\d-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().replace('.000Z','Z')===v;
const sha=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
export function verifyUPPSCReview(doc){
 exact(doc,['version','mode','sourceId','observedAt','observations','candidate']);
 if(doc.version!==1||doc.mode!=='review-only'||doc.sourceId!==SOURCE||!time(doc.observedAt)||
    !Array.isArray(doc.observations)||doc.observations.length>20)throw Error('Invalid review-only UPPSC context');
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(doc.observedAt));
 const artifact=doc.candidate;
 exact(artifact,['version','mode','records','digest']);
 if(artifact.version!==1||artifact.mode!=='candidate'||!Array.isArray(artifact.records)||artifact.records.length!==doc.observations.length||
    !sha(artifact.digest)||artifact.digest!==hash(artifact.records))throw Error('Invalid nonpublishable candidate digest');
 const seen=new Set();
 for(let i=0;i<artifact.records.length;i++){
  const r=artifact.records[i],ob=doc.observations[i];
  exact(r,['notice','detail','sourceId','reference','revision','factDigest']);
  exact(ob,['sourceRecordId','sourceFingerprint','candidateId']);
  const n=r.notice,d=r.detail;
  exact(n,['id','kind','scope','agency','title','summary','eligibility','nextStep','windowLabel','timing','publishedAt','checkedAt','sourceUrl','region','startDate','deadline','deadlineText']);
  exact(d,['reviewedAt','intro','sections','sourceUrl']);
  if(typeof r.reference!=='string'||!/^A-\d{1,3}\/E-\d{1,3}\/20\d\d$/.test(r.reference)||r.sourceId!==SOURCE||r.revision!==1)throw Error('Invalid UPPSC reference');
  const ref=r.reference,key='auto-'+hash([SOURCE,ref.toLowerCase(),'job']).slice(0,24),title='UPPSC '+EXAM+' Examination '+ref.slice(-4)+' ('+ref+')',LOCATORS=locators(ref);
  const summary=AGENCY+' issued a notice for '+title+'. Check the official announcement and any later changes before acting.';
  if(n.id!==key||seen.has(key)||i>0&&artifact.records[i-1].notice.id>=key||n.kind!=='job'||n.scope!=='state'||n.agency!==AGENCY||
     n.title!==title||n.summary!==summary||n.eligibility!==ELIGIBILITY||n.windowLabel!=='Stated application or action deadline'||n.timing!=='window'||
     n.region!=='Uttar Pradesh'||n.sourceUrl!==BOARD||d.sourceUrl!==BOARD||d.intro!==summary||
     ![n.publishedAt,n.startDate,n.deadline].every(date)||n.publishedAt.slice(0,4)!==ref.slice(-4)||n.publishedAt>n.startDate||
     n.startDate>today||today>n.deadline||n.checkedAt!==today||d.reviewedAt!==today||n.deadlineText!==n.deadline+' (exact time not verified)')throw Error('Invalid UPPSC stated window');
  seen.add(key);
  const m=typeof n.nextStep==='string'&&/^The table lists fee deposit closing (20\d\d-\d\d-\d\d), fee reconciliation closing (20\d\d-\d\d-\d\d), and modification from (20\d\d-\d\d-\d\d) to (20\d\d-\d\d-\d\d)\. View the matching advertisement on the official table before applying\.$/.exec(n.nextStep);
  if(!m||!m.slice(1).every(date)||n.startDate>m[1]||m[1]>m[2]||n.deadline>m[2]||n.startDate>m[3]||m[3]>m[4])throw Error('Invalid source table supplemental dates');
  const raw={source:'uppsc',agency:AGENCY,kind:'recruitment',exam:EXAM,reference:ref,sourceUrl:BOARD,
   sourceLocator:'Public advertisement table row '+ref,advertisementDate:n.publishedAt,applicationStartDate:n.startDate,applicationCloseDate:n.deadline,
   feeDepositionCloseDate:m[1],feeReconciliationCloseDate:m[2],modificationStartDate:m[3],modificationEndDate:m[4]};
  if(ob.candidateId!==key||ob.sourceRecordId!==hash(['uppsc',ref])||ob.sourceFingerprint!==hash(raw))throw Error('UPPSC observation/digest mismatch');
  const values={title,agency:AGENCY,eligibility:ELIGIBILITY,howToApply:n.nextStep,region:n.region,startDate:n.startDate,deadline:n.deadline,deadlineText:n.deadlineText};
  if(!Array.isArray(d.sections)||d.sections.length!==FIELDS.length)throw Error('UPPSC fact field contract');
  for(let j=0;j<FIELDS.length;j++){
   const section=d.sections[j],field=FIELDS[j];exact(section,['field','value','locator']);
   if(section.field!==field||section.value!==values[field]||section.locator!==LOCATORS[field])throw Error('Invalid UPPSC exact fact/reference');
  }
  const facts=Object.fromEntries(FIELDS.map(field=>[field,{value:values[field],locator:LOCATORS[field]}]));
  const normalized={id:key,sourceId:SOURCE,reference:ref,kind:'job',scope:'state',publishedAt:n.publishedAt,sourceUrl:BOARD,revision:1,timing:'window',facts};
  if(r.factDigest!==hash(normalized))throw Error('UPPSC exact candidate digest mismatch');
 }
 return doc;
}

export const UPPSC_MODE='uppsc-table-v1';
export const UPPSC_ID=SOURCE;
export const UPPSC_BOARD=BOARD;
export const UPPSC_FIELDS=Object.freeze([...FIELDS]);
const COPYRIGHT='https://uppsc.up.nic.in/FooterPages/CopyrightPolicy.aspx',LINKS='https://uppsc.up.nic.in/FooterPages/hlp.aspx';
export function verifyUPPSCSpec(s){
 if(s?.id!==SOURCE||s.mode!==UPPSC_MODE||s.publicOnly!==true||s.publicSafeReviewed!==true||
   s.host!=='uppsc.up.nic.in'||s.feed!==BOARD||s.policy!==COPYRIGHT||s.permissionEvidence!==COPYRIGHT||
   s.linkPolicy!==LINKS||s.schemaEvidence!==BOARD||s.robots!=='https://uppsc.up.nic.in/robots.txt'||
   s.noticePathPrefix!=='/CandidatePages/'||s.robotsUnavailablePolicy!=='verified-404-only'||
   canon(s.allowedFieldsByKind)!==canon({job:FIELDS})) throw Error('Invalid exact UPPSC adapter contract');
}
export function verifyUPPSCRecord(record){
 const n=record.notice, ref=record.reference, next=n.nextStep;
 const m=typeof next==='string'&&/^The table lists fee deposit closing (20\d\d-\d\d-\d\d), fee reconciliation closing (20\d\d-\d\d-\d\d), and modification from (20\d\d-\d\d-\d\d) to (20\d\d-\d\d-\d\d)\. View the matching advertisement on the official table before applying\.$/.exec(next);
 if(!m) throw Error('Invalid UPPSC table fields');
 const raw={source:'uppsc',agency:AGENCY,kind:'recruitment',exam:EXAM,reference:ref,sourceUrl:BOARD,sourceLocator:'Public advertisement table row '+ref,
 advertisementDate:n.publishedAt,applicationStartDate:n.startDate,applicationCloseDate:n.deadline,
 feeDepositionCloseDate:m[1],feeReconciliationCloseDate:m[2],modificationStartDate:m[3],modificationEndDate:m[4]};
 verifyUPPSCReview({version:1,mode:'review-only',sourceId:SOURCE,observedAt:n.checkedAt+'T06:00:00Z',
 observations:[{sourceRecordId:hash(['uppsc',ref]),sourceFingerprint:hash(raw),candidateId:n.id}],
 candidate:{version:1,mode:'candidate',records:[record],digest:hash([record])}});
 return record;
}
