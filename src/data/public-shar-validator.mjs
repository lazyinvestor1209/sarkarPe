// Separate public-only contract; never used for owner/private state.
import {validateAutoArtifact,validateReplacement,validateNewPublication} from './auto-notice-validator.mjs';
export const SHAR_PUBLIC_ID='sdsc-shar-recruitment';
export const SHAR_PUBLIC_BRANCH='shar-public-data';
const healthKeys=['status','last_attempt_at','next_check_at','last_success_at','failures','last_observation'];
const own=(o,k)=>Object.hasOwn(o,k),obj=o=>o&&typeof o==='object'&&!Array.isArray(o);
function exact(o,fields){if(!obj(o)||Object.keys(o).length!==fields.length||fields.some(k=>!own(o,k)))throw Error('Unexpected public data structure')}
export function validatePublicSharArtifact(doc,registry,options={}){
 const valid=validateAutoArtifact(doc,registry,options);
 const spec=registry.sources.find(s=>s.id===SHAR_PUBLIC_ID);
 if(!spec||spec.mode!=='shar-html-v1'||spec.host!=='apps.shar.gov.in'||spec.feed!=='https://apps.shar.gov.in/Recruitment/main.jsp')throw Error('Missing exact SHAR source contract');
 if(valid.records.some(r=>r.sourceId!==SHAR_PUBLIC_ID)||valid.records.length&&spec?.publicSafeReviewed!==true)throw Error('Public SHAR approval required');
 return valid;
}
export function validatePublicSharState(doc,registry,options={}){
 exact(doc,['version','sourceId','health','candidate']);
 const h=doc.health,now=options.now||new Date();
 if(doc.version!==1||doc.sourceId!==SHAR_PUBLIC_ID||!obj(h)||Object.keys(h).some(k=>!healthKeys.includes(k))||!['never_checked','ok','blocked_or_failed'].includes(h.status))throw Error('Unexpected public SHAR state');
 if(own(h,'failures')&&(!Number.isInteger(h.failures)||h.failures<0||h.failures>32))throw Error('Invalid public failure count');
 if(own(h,'last_observation')&&!['historical_closed_ignored','validated_listing','unconfirmed_revision_held'].includes(h.last_observation))throw Error('Invalid listing observation');
 for(const k of healthKeys.slice(1,4))if(own(h,k)&&(typeof h[k]!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|\+00:00)$/.test(h[k])||!Number.isFinite(Date.parse(h[k]))||k!=='next_check_at'&&Date.parse(h[k])>+now+60000))throw Error('Invalid public health timestamp');
 validatePublicSharArtifact(doc.candidate,registry,options);
 return doc;
}
export function validatePublicSharChange(previous,next,registry,options={}){
 validatePublicSharArtifact(previous,registry,options);validatePublicSharArtifact(next,registry,options);
 validateReplacement(previous,next);
 const oldIds=new Set(previous.records.map(r=>r.notice.id));
 if(next.records.some(r=>!oldIds.has(r.notice.id)&&(r.notice.timing!=='window'||r.revision!==1)))throw Error('Unknown closed or noninitial SHAR record cannot be newly published');
 validateNewPublication(previous,next,registry,options);
 return next;
}

// Do not first publish a closed or stale expired job even if a prior poll saw it.
export function selectPublicSharRecords(candidate,previous,today){
 if(typeof today!=='string'||!/^\d{4}-\d\d-\d\d$/.test(today))throw Error('Invalid selection date');
 const known=new Set(previous.records.map(r=>r.notice.id));
 return candidate.records.filter(r=>known.has(r.notice.id)||r.notice.timing==='window'&&r.notice.deadline>=today);
}
