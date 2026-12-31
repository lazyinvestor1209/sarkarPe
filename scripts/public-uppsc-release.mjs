// Typed isolated release path. No production caller or branch creation here.
import {verifyUPPSCReview,UPPSC_ID} from '../src/data/uppsc-notice-contract.mjs';
import {validateAutoArtifact,validateNewPublication,validateReplacement,emptyAutoArtifact,recordDigest} from '../src/data/auto-notice-validator.mjs';
import {slotAt,releaseDue,freshCollection} from './public-shar-slots.mjs';
const repo='lazyinvestor1209/sarkarPe', repoId=1516419686;
export const UPPSC_BRANCH='uppsc-public-data';
export function stageUPPSCRelease(review,previous,registry,now,slot){
 verifyUPPSCReview(review);
 const spec=registry.sources.find(s=>s.id===UPPSC_ID);
 if(!spec?.publicationApproved||!spec?.automationApproved||!spec?.retentionApproved||!spec?.privacyReviewed||!spec?.publicSafeReviewed)throw Error('UPPSC source not approved');
 if(!releaseDue(slot,now)||!freshCollection({last_collection_slot:slot,last_attempt_at:review.observedAt,last_success_at:review.observedAt,status:'ok'},slot,now))throw Error('UPPSC release observation stale or wrong slot');
 validateAutoArtifact(previous,registry,{now});
 if(previous.records.some(r=>r.sourceId!==UPPSC_ID))throw Error('Wrong UPPSC previous records');
 const records=new Map(previous.records.map(r=>[r.notice.id,r]));
 for(const row of review.candidate.records){
  const old=records.get(row.notice.id);
  if(old){
   if(old.factDigest!==row.factDigest)throw Error('UPPSC revision needs independent correction review');
   continue; // no same-digest clock churn/rebuild
  }
  records.set(row.notice.id,row);
 }
 const sorted=[...records.values()].sort((a,b)=>a.notice.id.localeCompare(b.notice.id));
 const doc={version:1,mode:'live',records:sorted,digest:recordDigest(sorted)};
 validateAutoArtifact(doc,registry,{now});validateReplacement(previous,doc);validateNewPublication(previous,doc,registry,{now});
 return {changed:doc.digest!==previous.digest,doc,marker:{version:1,sourceId:UPPSC_ID,slot,observedAt:review.observedAt,digest:doc.digest,reviewDigest:recordDigest(review)}};
}
export async function readPublicUPPSCData(gitread,registry,{now=new Date()}={}){
 const root='/repos/'+repo,m=await gitread(root,null);
 if(m?.id!==repoId||m.private!==false||m.default_branch!=='main'||m.full_name!==repo)throw Error('UPPSC repository identity failed');
 const ref=await gitread(root+'/git/ref/heads/'+UPPSC_BRANCH,null),sha=ref?.object?.sha;
 if(ref?.ref!=='refs/heads/'+UPPSC_BRANCH||ref.object?.type!=='commit'||!/^[a-f0-9]{40}$/.test(sha||''))throw Error('UPPSC release ref identity failed');
 const read=path=>gitread(root+'/contents/'+path+'?ref='+sha,null,true);
 const [doc,review,marker]=await Promise.all([read('automated-notices.json'),read('review.json'),read('release.json')]);
 // This initial reader accepts one fresh bounded publication only. Later retention/revision state needs separately checked contract.
 const replay=stageUPPSCRelease(review,emptyAutoArtifact(),registry,now,marker?.slot);
 if(!replay.changed||recordDigest(replay.doc)!==recordDigest(doc)||recordDigest(replay.marker)!==recordDigest(marker))throw Error('UPPSC release digest or observation mismatch');
 return {doc,sourceCommit:sha};
}
export function combineReviewedPublicNotices(shar,uppsc,registry,curatedReferences=[],now=new Date()){
 for(const [value,source] of [[shar,'sdsc-shar-recruitment'],[uppsc,UPPSC_ID]]){
  validateAutoArtifact(value,registry,{now});
  if(value.records.some(r=>r.sourceId!==source))throw Error('Wrong aggregate source partition');
 }
 const keys=new Set(curatedReferences),records=[];
 for(const row of [...shar.records,...uppsc.records]){
  const key=[row.notice.agency.trim().toLowerCase(),row.reference.trim().toLowerCase(),row.notice.kind].join('|');
  if(keys.has(key))throw Error('Potential curated or automatic duplicate');
  keys.add(key);records.push(row);
 }
 records.sort((a,b)=>a.notice.id.localeCompare(b.notice.id));
 const doc={version:1,mode:'live',records,digest:recordDigest(records)};
 return validateAutoArtifact(doc,registry,{now});
}
