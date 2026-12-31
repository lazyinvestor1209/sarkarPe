// Shared, single-public-branch coordinator. Verified partition data never disappears on source failures.
import {recordDigest,emptyAutoArtifact,validateAutoArtifact,validateReplacement,validateNewPublication} from './auto-notice-validator.mjs';
import {validatePublicSharState,validatePublicSharChange,selectPublicSharRecords,matchesPublicSharObservation} from './public-shar-validator.mjs';
import {combineReviewedPublicNotices,stageUPPSCRelease} from '../../scripts/public-uppsc-release.mjs';
import {verifyUPPSCReview,verifyUPPSCSpec,UPPSC_ID} from './uppsc-notice-contract.mjs';
import {freshCollection,validSlot,releaseDue,slotAt} from '../../scripts/public-shar-slots.mjs';
import {planRelease,markerValid} from '../../scripts/auto-release-planner.mjs';
const own=(o,k)=>Object.hasOwn(o,k),obj=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
const exact=(o,ks)=>{if(!obj(o)||Object.keys(o).length!==ks.length||ks.some(k=>!own(o,k)))throw Error('Unexpected aggregate state shape')};
const date=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(v)&&Number.isFinite(Date.parse(v));
const digest=v=>/^[a-f0-9]{64}$/.test(v||'');
const sha=v=>/^[a-f0-9]{40}$/.test(v||'');
export function matchesAggregateStatus(actual,expected,mode='public-aggregate'){
 return obj(actual)&&Object.keys(actual).length===5&&['version','mode','digest','count','sourceCommit'].every(k=>own(actual,k))&&actual.version===1&&actual.mode===mode&&actual.digest===expected.digest&&actual.count===expected.records.length&&sha(actual.sourceCommit);
}
export function aggregateConfigured(registry){return registry.publicAggregateVersion===1}
export function aggregateSourceEnabled(registry){
 if(!aggregateConfigured(registry))return false;
 const s=registry.sources.find(s=>s.id===UPPSC_ID);
 if(!s||!['publicSafeReviewed','publicationApproved','automationApproved','retentionApproved','privacyReviewed'].every(k=>s[k]===true))return false;
 verifyUPPSCSpec(s);return true;
}
export function emptyUPPSCState(){return {version:1,sourceId:UPPSC_ID,lastCollectionSlot:null,status:'never_checked',attemptedAt:null,review:null}}
export function validateUPPSCState(s,now=new Date()){
 exact(s,['version','sourceId','lastCollectionSlot','status','attemptedAt','review']);
 if(s.version!==1||s.sourceId!==UPPSC_ID||!['never_checked','ok','blocked_or_failed'].includes(s.status))throw Error('Invalid UPPSC health');
 if(s.status==='never_checked'){if(s.lastCollectionSlot!==null||s.attemptedAt!==null||s.review!==null)throw Error('Invalid empty UPPSC state');return s}
 if(!validSlot(s.lastCollectionSlot)||!date(s.attemptedAt)||slotAt(new Date(s.attemptedAt))!==s.lastCollectionSlot||+new Date(s.attemptedAt)>+now+60000)throw Error('Invalid attempted collection');
 if(s.status==='ok'){verifyUPPSCReview(s.review);if(s.review.observedAt!==s.attemptedAt)throw Error('Review not exact latest observation')}
 else if(s.review!==null)verifyUPPSCReview(s.review);
 return s;
}
function parts(value,registry,now,curated){
 exact(value,['shar','uppsc']);
 return combineReviewedPublicNotices(value.shar,value.uppsc,registry,curated,now);
}
export function bootstrapAggregate(now=new Date()){
 return {version:1,verified:{shar:emptyAutoArtifact(),uppsc:emptyAutoArtifact()},receipt:null,pending:null,lastReleaseSlot:null,
   marker:{version:1,digest:emptyAutoArtifact().digest,attempts:0,dailyAttempts:0,day:now.toISOString().slice(0,10),status:'ready',lastAttemptAt:null}};
}
export function validateAggregateState(state,registry,now=new Date(),curated=[]){
 exact(state,['version','verified','receipt','pending','lastReleaseSlot','marker']);
 exact(state.marker,['version','digest','attempts','dailyAttempts','day','status','lastAttemptAt']);
 if(state.version!==1||!markerValid(state.marker)||state.lastReleaseSlot!==null&&!validSlot(state.lastReleaseSlot))throw Error('Invalid aggregate release marker');
 const verified=parts(state.verified,registry,now,curated);
 if(verified.records.length){
  exact(state.receipt,['digest','count','sourceCommit','verifiedAt']);
  if(state.receipt.digest!==verified.digest||state.receipt.count!==verified.records.length||!sha(state.receipt.sourceCommit)||!date(state.receipt.verifiedAt)||+new Date(state.receipt.verifiedAt)>+now+60000)throw Error('Invalid aggregate receipt');
 }else if(state.receipt!==null)throw Error('Unexpected empty aggregate receipt');
 let pending=null;
 if(state.pending){
  exact(state.pending,['partitions','slot','sharObservation','uppscReview']);
  const p=state.pending;
  if(!validSlot(p.slot)||p.slot!==state.lastReleaseSlot)throw Error('Invalid pending slot');
  pending=parts(p.partitions,registry,now,curated);validateReplacement(verified,pending);
  if(pending.digest===verified.digest||state.marker.digest!==pending.digest||!['intent','accepted','ambiguous'].includes(state.marker.status)||state.marker.attempts<1)throw Error('Unexpected pending aggregate digest');
  for(const [key,proof] of [['shar',p.sharObservation],['uppsc',p.uppscReview]]){
   const changed=p.partitions[key].digest!==state.verified[key].digest;
   if(changed!==(proof!==null))throw Error('Unbound pending partition');
  }
  if(p.sharObservation){
   exact(p.sharObservation,['id','factDigest','recordDigest']);
   const oldById=new Map(state.verified.shar.records.map(r=>[r.notice.id,r]));
   const changed=p.partitions.shar.records.filter(r=>!oldById.has(r.notice.id)||recordDigest(oldById.get(r.notice.id))!==recordDigest(r));
   if(changed.length!==1||changed[0].notice.id!==p.sharObservation.id||changed[0].factDigest!==p.sharObservation.factDigest||recordDigest(changed[0])!==p.sharObservation.recordDigest)throw Error('Unbound SHAR pending observation');
  }
  if(p.uppscReview){
   verifyUPPSCReview(p.uppscReview);
   const oldIds=new Set(state.verified.uppsc.records.map(r=>r.notice.id));
   for(const old of state.verified.uppsc.records)if(!p.partitions.uppsc.records.some(r=>recordDigest(r)===recordDigest(old)))throw Error('UPPSC held revision changed');
   for(const r of p.partitions.uppsc.records.filter(r=>!oldIds.has(r.notice.id)))
    if(!p.uppscReview.candidate.records.some(x=>recordDigest(x)===recordDigest(r)))throw Error('Unbound UPPSC pending observation');
  }
 }else if(state.marker.digest!==verified.digest||verified.records.length&&state.marker.status!=='verified')throw Error('Invalid durable verified marker');
 return {state,verified,pending};
}
// Only the immutable sourceCommit returned by the actual site may supply this
// prior manifest. The transport pins the fetched file to that commit.
export function bindAggregateReadback(state,priorState,actual,registry,now=new Date(),curated=[]){
 const current=validateAggregateState(state,registry,now,curated),prior=validateAggregateState(priorState,registry,now,curated);
 const actualCommitBound=!!(current.pending&&prior.pending&&recordDigest(prior.state.pending)===recordDigest(state.pending)&&matchesAggregateStatus(actual,current.pending)&&prior.state.marker.digest===actual.digest);
 const priorParts=prior.pending?prior.state.pending.partitions:prior.state.verified,priorDoc=prior.pending||prior.verified;
 const actualVerifiedBound=matchesAggregateStatus(actual,current.verified)&&matchesAggregateStatus(actual,priorDoc)&&recordDigest(priorParts)===recordDigest(state.verified);
 return {actualCommitBound,actualVerifiedBound};
}
export function pendingStillFresh(p,shar,uppsc,now){
 if(!releaseDue(p.slot,now))return false;
 if(p.sharObservation&&!freshCollection(shar.health,p.slot,now))return false;
 if(p.sharObservation){
  const observed=shar.candidate.records.find(r=>r.notice.id===p.sharObservation.id),today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
  if(!observed||!matchesPublicSharObservation(shar.health,observed)||recordDigest(observed)!==p.sharObservation.recordDigest||observed.notice.timing==='window'&&observed.notice.deadline<today)return false;
 }
 if(p.uppscReview){
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
  if(!freshCollection({last_collection_slot:uppsc.lastCollectionSlot,last_attempt_at:uppsc.attemptedAt,last_success_at:uppsc.review?.observedAt,status:uppsc.status},p.slot,now)||recordDigest(uppsc.review)!==recordDigest(p.uppscReview)||p.uppscReview.candidate.records.some(r=>r.notice.deadline<today))return false;
 }
 return true;
}
// The caller must independently verify the public readback's sourceCommit binds to
// exact pending data in the same branch. No hook acceptance implies success.
export function advanceAggregate({state,shar,uppsc,registry,slot,now,curated=[],actual=null,actualCommitBound=false,actualVerifiedBound=false,legacyBootstrapBound=false}){
 if(!aggregateSourceEnabled(registry)||!releaseDue(slot,now))throw Error('Aggregate release disabled or outside slot');
 validatePublicSharState(shar,registry,{now});validateUPPSCState(uppsc,now);
 const valid=validateAggregateState(state,registry,now,curated);
 let next=structuredClone(state);
 if(valid.pending){
  if(actualCommitBound&&matchesAggregateStatus(actual,valid.pending)){
   next.verified=next.pending.partitions;next.pending=null;
   next.receipt={digest:actual.digest,count:actual.count,sourceCommit:actual.sourceCommit,verifiedAt:now.toISOString()};next.marker={...next.marker,status:'verified'};
   validateAggregateState(next,registry,now,curated);
   return {state:next,action:'verified'};
  }
  // Only another named release slot, a known unchanged public readback and
  // fresh matching observations may retry; cap the shared hook attempts.
  if(state.lastReleaseSlot>=slot||!actualVerifiedBound||!matchesAggregateStatus(actual,valid.verified))return {state:next,action:'pending_unconfirmed'};
  const p=next.pending;
  if(p.sharObservation&&!shar.candidate.records.some(r=>r.notice.id===p.sharObservation.id&&r.factDigest===p.sharObservation.factDigest&&recordDigest(r)===p.sharObservation.recordDigest&&matchesPublicSharObservation(shar.health,r)))return {state:next,action:'pending_source_changed'};
  if(p.uppscReview){
   if(uppsc.status!=='ok'||recordDigest(uppsc.review.candidate.records.map(r=>r.factDigest))!==recordDigest(p.uppscReview.candidate.records.map(r=>r.factDigest)))return {state:next,action:'pending_source_changed'};
   if(recordDigest(uppsc.review.candidate.records)!==recordDigest(p.uppscReview.candidate.records))return {state:next,action:'pending_source_changed'};
   p.uppscReview=uppsc.review;
  }
  p.slot=slot;next.lastReleaseSlot=slot;
  if(!pendingStillFresh(p,shar,uppsc,now))return {state,action:'pending_source_not_fresh'};
  const retry=planRelease(valid.pending,valid.pending,next.marker,now,actual);
  if(retry.status!=='intent')return {state,action:retry.status};
  next.marker=retry.marker;validateAggregateState(next,registry,now,curated);
  return {state:next,action:'intent'};
 }
 if(state.lastReleaseSlot&&state.lastReleaseSlot>=slot)return {state:next,action:'already_checked'};
 const exactPrior=actualVerifiedBound&&matchesAggregateStatus(actual,valid.verified);
 const firstLegacy=legacyBootstrapBound&&state.lastReleaseSlot===null&&!valid.verified.records.length&&matchesAggregateStatus(actual,valid.verified,'public-shar');
 if(!exactPrior&&!firstLegacy)return {state:next,action:'verified_readback_unavailable'};
 let sharNext=next.verified.shar,uppscNext=next.verified.uppsc,sharObservation=null,uppscReview=null;
 if(freshCollection(shar.health,slot,now)&&shar.health.last_observation!=='unconfirmed_revision_held'){
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
  const records=selectPublicSharRecords(shar.candidate,sharNext,today,shar.health);
  const candidate={version:1,mode:'live',records,digest:recordDigest(records)};
  validatePublicSharChange(sharNext,candidate,registry,{now,today});
  if(candidate.digest!==sharNext.digest){const r=records.find(r=>matchesPublicSharObservation(shar.health,r));if(!r)throw Error('Missing SHAR exact source facts');sharObservation={id:r.notice.id,factDigest:r.factDigest,recordDigest:recordDigest(r)};sharNext=candidate}
 }
 if(uppsc.status==='ok'&&freshCollection({last_collection_slot:uppsc.lastCollectionSlot,last_attempt_at:uppsc.attemptedAt,last_success_at:uppsc.review.observedAt,status:'ok'},slot,now)){
  // Changed existing UPPSC fact digest needs separate source review; never
  // replace a previously released record or block independent source updates.
  const known=new Map(uppscNext.records.map(r=>[r.notice.id,r.factDigest]));
  if(!uppsc.review.candidate.records.some(r=>known.has(r.notice.id)&&known.get(r.notice.id)!==r.factDigest)){
   const proposal=stageUPPSCRelease(uppsc.review,uppscNext,registry,now,slot);
   if(proposal.changed){uppscNext=proposal.doc;uppscReview=uppsc.review}
  }
 }
 const partitions={shar:sharNext,uppsc:uppscNext},combined=parts(partitions,registry,now,curated);
 validateReplacement(valid.verified,combined);validateNewPublication(valid.verified,combined,registry,{now});
 // An unchanged first legacy baseline cannot advance the release marker: there
 // is no aggregate build yet, so the next genuine candidate still needs the
 // exact empty legacy bootstrap readback. Collection dedup remains per source.
 if(combined.digest===valid.verified.digest){if(!firstLegacy)next.lastReleaseSlot=slot;return {state:next,action:'unchanged'}}
 next.lastReleaseSlot=slot;
 const plan=planRelease(combined,valid.verified,next.marker,now,actual);
 if(plan.status!=='intent')return {state,action:plan.status};
 next.pending={partitions,slot,sharObservation,uppscReview};next.marker=plan.marker;
 validateAggregateState(next,registry,now,curated);
 return {state:next,action:'intent'};
}
export function renderAggregate(state,shar,uppsc,registry,now=new Date(),curated=[]){
 if(!aggregateSourceEnabled(registry))throw Error('Aggregate disabled');
 const {verified,pending}=validateAggregateState(state,registry,now,curated);
 if(!pending)return verified;
 validatePublicSharState(shar,registry,{now});validateUPPSCState(uppsc,now);
 if(!pendingStillFresh(state.pending,shar,uppsc,now))throw Error('Pending aggregate stale; retain previous deployment');
 validateNewPublication(verified,pending,registry,{now});
 return pending;
}
