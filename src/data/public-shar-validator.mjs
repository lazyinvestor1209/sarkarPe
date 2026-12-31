// Separate public-only contract; never used for owner/private state.
import {validSlot,slotAt,freshCollection,FRESH_MINUTES} from '../../scripts/public-shar-slots.mjs';
import {markerValid} from '../../scripts/auto-release-planner.mjs';
import {validateAutoArtifact,validateReplacement,validateNewPublication} from './auto-notice-validator.mjs';
export const SHAR_PUBLIC_ID='sdsc-shar-recruitment';
export const SHAR_PUBLIC_BRANCH='shar-public-data';
const healthKeys=['status','last_attempt_at','next_check_at','last_success_at','failures','last_observation','last_observed_id','last_observed_digest','last_collection_slot'];
const own=(o,k)=>Object.hasOwn(o,k),obj=o=>o&&typeof o==='object'&&!Array.isArray(o);
function exact(o,fields){if(!obj(o)||Object.keys(o).length!==fields.length||fields.some(k=>!own(o,k)))throw Error('Unexpected public data structure')}
export function validatePublicSharArtifact(doc,registry,options={}){
 const valid=validateAutoArtifact(doc,registry,options);
 const spec=registry.sources.find(s=>s.id===SHAR_PUBLIC_ID);
 if(!spec||spec.publicOnly!==true||spec.mode!=='shar-html-v1'||spec.host!=='apps.shar.gov.in'||spec.feed!=='https://apps.shar.gov.in/Recruitment/main.jsp')throw Error('Missing exact SHAR source contract');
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
 if(own(h,'last_collection_slot')&&(!validSlot(h.last_collection_slot)||!own(h,'last_attempt_at')||slotAt(Date.parse(h.last_attempt_at))!==h.last_collection_slot))throw Error('Invalid exact collection slot');
 validatePublicSharArtifact(doc.candidate,registry,options);
 const hasObservation=own(h,'last_observation'),hasId=own(h,'last_observed_id'),hasDigest=own(h,'last_observed_digest');
 if(hasObservation!==hasId||hasId&&(typeof h.last_observed_id!=='string'||!/^auto-[a-f0-9]{24}$/.test(h.last_observed_id)))throw Error('Invalid latest observed source identity');
 if(h.last_observation==='validated_listing'){
  if(!hasDigest||typeof h.last_observed_digest!=='string'||!doc.candidate.records.some(r=>r.notice.id===h.last_observed_id&&r.factDigest===h.last_observed_digest))throw Error('Latest observation must match exact retained candidate');
 }else if(hasDigest)throw Error('Unverified observation may not claim facts digest');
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

// Only exact current validated observation can contribute a changed or new row.
// All already-published rows remain last-good if a different advert is observed.
export function selectPublicSharRecords(candidate,previous,today,health){
 if(typeof today!=='string'||!/^\d{4}-\d\d-\d\d$/.test(today))throw Error('Invalid selection date');
 validateReplacement(previous,candidate);
 const known=new Map(previous.records.map(r=>[r.notice.id,r]));
 return candidate.records.flatMap(r=>{
  const published=known.get(r.notice.id),current=matchesPublicSharObservation(health,r);
  if(published)return [current?r:published];
  return current&&r.notice.timing==='window'&&r.notice.deadline>=today?[r]:[];
 });
}
export function matchesPublicSharObservation(health,record){
 return health?.status==='ok'&&health.last_observation==='validated_listing'&&health.last_observed_id===record?.notice?.id&&health.last_observed_digest===record?.factDigest;
}
export function pendingPublicSharMatches(marker,state,publication,now=new Date()){
 const p=marker.pendingObservation;
 const health=state.health,success=Date.parse(health.last_success_at);
 if(!p||!Number.isFinite(success)||+now<success)return false;
 if(own(health,'last_collection_slot')?!freshCollection(health,health.last_collection_slot,now):+now-success>60*60000)return false;
 const record=publication.records.find(r=>r.notice.id===p.id&&r.factDigest===p.factDigest);
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 return !!record&&(record.notice.timing!=='window'||record.notice.deadline>=today)&&matchesPublicSharObservation(state.health,record)&&state.candidate.records.some(r=>r.notice.id===p.id&&r.factDigest===p.factDigest);
}

export function validatePublicSharMarker(marker,publication){
 const ks=['version','digest','attempts','dailyAttempts','day','status','lastAttemptAt','pendingObservation'];
 if(own(marker,'lastReleaseSlot')){ks.push('lastReleaseSlot');if(!validSlot(marker.lastReleaseSlot))throw Error('Invalid release slot')}
 exact(marker,ks);
 if(!markerValid(marker)||marker.digest!==publication.digest||marker.attempts===0&&marker.lastAttemptAt!==null||marker.attempts>0&&(!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(marker.lastAttemptAt)))throw Error('Invalid public release marker');
 const p=marker.pendingObservation;
 if(p!==null){
  exact(p,['id','factDigest']);
  if(!publication.records.some(r=>r.notice.id===p.id&&r.factDigest===p.factDigest))throw Error('Pending observation not in public artifact');
 }
 if(marker.status==='verified'||publication.records.length===0){if(p!==null)throw Error('Unexpected pending observation')}
 else if(p===null)throw Error('Unverified nonempty publication requires exact pending observation');
 return marker;
}
