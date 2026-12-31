// Independent, public-only SarkarPe notice-slot recovery. No source polling,
// release hook, private queue, AI, user data or public HTTP route lives here.
import {validSlot,slotAt,slotStart,freshCollection} from '../../scripts/public-shar-slots.mjs';
const REPO='lazyinvestor1209/sarkarPe',REPO_ID=1516419686,OWNER_ID=360935507,WORKFLOW_ID=474235890;
const WORKFLOW_PATH='.github/workflows/public-shar-review.yml',WORKFLOW_SHA256='8378eb169821d7ec784af0de83644e7293c6d1df631519bcd8b8edd2d3b78f90';
const ROOT='/repos/'+REPO,STATE_BRANCH='shar-public-data',API='https://api.github.com';
const CRON='*/15 * * * *',MINUTE=60000,GRACE=15*MINUTE,MAX_BYTES=2*1024*1024;
const ACTIVE=['queued','in_progress','requested','waiting','pending'];
const MAX_PREFLIGHT_ATTEMPTS=3,RETRY_AFTER=15*MINUTE;
const sha40=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x),sha64=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
const utcStamp=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|\+00:00)$/.test(x)?Date.parse(x):NaN;
function exactKeys(x,keys){return obj(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k))}
export function decision(now,state,marker){
 if(!Number.isFinite(now)||!exactKeys(state,['version','sourceId','health','candidate'])||state.version!==1||state.sourceId!=='sdsc-shar-recruitment'||!obj(state.health)||!exactKeys(state.candidate,['version','mode','records','digest'])||state.candidate.version!==1||state.candidate.mode!=='live'||!Array.isArray(state.candidate.records)||state.candidate.records.length>400||!sha64(state.candidate.digest)||!obj(marker)||marker.version!==1||!sha64(marker.digest))return {status:'invalid_state'};
 const h=state.health,slot=slotAt(now),prefix=slot.slice(-2);
 const keys=['status','last_attempt_at','last_success_at','next_check_at','failures','last_observation','last_observed_id','last_observed_digest','last_collection_slot'];
 if(Object.keys(h).some(k=>!keys.includes(k))||!['never_checked','ok','blocked_or_failed'].includes(h.status))return {status:'invalid_health'};
 if(h.status==='never_checked')return {status:'initial_poll_required'};
 const attempt=utcStamp(h.last_attempt_at),next=utcStamp(h.next_check_at),success=utcStamp(h.last_success_at);
 if(!Number.isFinite(attempt)||attempt>now||!Number.isFinite(next)||next<attempt||!Number.isInteger(h.failures)||h.failures<0||h.failures>32||h.status==='ok'&&(!Number.isFinite(success)||success!==attempt||h.failures!==0)||Number.isFinite(success)&&success>attempt)return {status:'invalid_health'};
 if(Object.hasOwn(h,'last_collection_slot')&&(!validSlot(h.last_collection_slot)||slotAt(attempt)!==h.last_collection_slot||h.last_collection_slot>slot))return {status:'invalid_slot'};
 if(Object.hasOwn(marker,'lastReleaseSlot')&&(!validSlot(marker.lastReleaseSlot)||marker.lastReleaseSlot>slot))return {status:'invalid_release_slot'};
 if(h.last_collection_slot!==slot){
  if(now<slotStart(slot)+GRACE)return {status:'collection_grace'};
  if(next>now||now-attempt<60*MINUTE)return {status:'source_cooldown'};
  return {status:'eligible',slot,phase:prefix+'-collect'};
 }
 if(marker.lastReleaseSlot===slot)return {status:'release_already_checked'};
 if(!freshCollection(h,slot,now))return {status:'release_not_fresh'};
 if(now<Math.max(slotStart(slot,true)+GRACE,attempt+GRACE))return {status:'release_grace'};
 return {status:'eligible',slot,phase:prefix+'-release'};
}
async function request(token,path,{raw=false,post=null,limit=MAX_BYTES}={}){
 if(path!=='/user'&&path!==ROOT&&!path.startsWith(ROOT+'/'))throw Error('invalid exact endpoint');
 const res=await fetch(API+path,{method:post?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(12000),
  headers:{Authorization:'Bearer '+token,Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json','User-Agent':'SarkarPePublicSlotWatchdog','X-GitHub-Api-Version':'2022-11-28',...(post?{'Content-Type':'application/json'}:{})},body:post?JSON.stringify(post):undefined});
 if(post){if(res.status!==204)throw Error('unconfirmed dispatch');return null;}
 if(!res.ok||Number(res.headers.get('Content-Length')||0)>limit)throw Error('unverified read');
 const reader=res.body.getReader(),decoder=new TextDecoder();let bytes=0,text='';
 while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>limit){await reader.cancel();throw Error('read bound')}text+=decoder.decode(value,{stream:true})}
 text+=decoder.decode();return raw?text:JSON.parse(text);
}
function refIdentity(x,branch){if(x?.ref!=='refs/heads/'+branch||x.object?.type!=='commit'||!sha40(x.object.sha))throw Error('invalid ref');return x.object.sha}
async function hashText(text){const raw=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return Array.from(new Uint8Array(raw),x=>x.toString(16).padStart(2,'0')).join('')}
function approvedRegistry(reg,now){
 // Legacy watchdog only understands SHAR health, not the aggregate partitions.
 if(reg?.version!==1||!Array.isArray(reg.sources)||Object.hasOwn(reg,'publicAggregateVersion'))return false;
 const specs=reg.sources.filter(s=>s.id==='sdsc-shar-recruitment');if(specs.length!==1)return false;
 const s=specs[0],review=utcStamp(s.permissionReviewedAt),expiry=utcStamp(s.permissionExpiresAt);
 return s.mode==='shar-html-v1'&&s.host==='apps.shar.gov.in'&&s.feed==='https://apps.shar.gov.in/Recruitment/main.jsp'&&s.robots==='https://apps.shar.gov.in/robots.txt'&&s.permissionEvidence==='https://apps.shar.gov.in/Recruitment/copyright.jsp'&&['publicOnly','publicSafeReviewed','automationApproved','publicationApproved','privacyReviewed','retentionApproved'].every(k=>s[k]===true)&&Number.isFinite(review)&&Number.isFinite(expiry)&&review<=now&&now<expiry;
}
async function activeRun(token){
 for(const status of ACTIVE){
  const runs=await request(token,ROOT+'/actions/workflows/'+WORKFLOW_ID+'/runs?branch=main&status='+status+'&per_page=1',{limit:100000});
  if(!Number.isSafeInteger(runs?.total_count)||runs.total_count<0||!Array.isArray(runs.workflow_runs)||runs.workflow_runs.length!==Math.min(runs.total_count,1))throw Error('unverified active runs');
  if(runs.total_count>0)return true;
 }
 return false;
}
async function snapshot(token,now){
 const [repo,user,main,workflow,dataRef]=await Promise.all([
  request(token,ROOT,{limit:65536}),request(token,'/user',{limit:65536}),request(token,ROOT+'/git/ref/heads/main',{limit:8192}),
  request(token,ROOT+'/actions/workflows/'+WORKFLOW_ID,{limit:8192}),request(token,ROOT+'/git/ref/heads/'+STATE_BRANCH,{limit:8192})]);
 if(repo.id!==REPO_ID||repo.full_name!==REPO||repo.private!==false||repo.default_branch!=='main'||user.id!==OWNER_ID||workflow.id!==WORKFLOW_ID||workflow.path!==WORKFLOW_PATH||workflow.state!=='active')throw Error('fixed public destination not verified');
 const mainSha=refIdentity(main,'main'),stateSha=refIdentity(dataRef,STATE_BRANCH);
 const [source,registry,stateText,markerText]=await Promise.all([
  request(token,ROOT+'/contents/'+WORKFLOW_PATH+'?ref='+mainSha,{raw:true,limit:65536}),
  request(token,ROOT+'/contents/src/data/auto-source-registry.json?ref='+mainSha,{raw:true,limit:65536}),
  request(token,ROOT+'/contents/public-shar-state.json?ref='+stateSha,{raw:true}),
  request(token,ROOT+'/contents/release.json?ref='+stateSha,{raw:true,limit:8192})]);
 if(await hashText(source)!==WORKFLOW_SHA256||!approvedRegistry(JSON.parse(registry),now))throw Error('reviewed public slot workflow or source policy changed');
 const desired=decision(now,JSON.parse(stateText),JSON.parse(markerText));
 if(desired.status==='eligible'&&await activeRun(token))return {desired:{status:'active_run'},mainSha,stateSha};
 return {desired,mainSha,stateSha};
}
const claimKey='checkpoint';
export class PublicSlotGuard{
 constructor(ctx,env){this.ctx=ctx;this.env=env}
 async claim(slot,phase){
  const id=crypto.randomUUID(),now=Date.now();
  return this.ctx.storage.transaction(async tx=>{
   if(slotAt(now)!==slot)return null;
   const prior=await tx.get(claimKey);
   if(prior&&(!validSlot(prior.slot)||prior.slot>slot||!obj(prior.claims)))return null;
   const claims=prior?.slot===slot?prior.claims:{},old=claims[phase];
   // Only a recorded, explicitly pre-POST failure can be reclaimed. A
   // claimed/in-flight, intent, ambiguous, accepted or malformed record is
   // never retried; the claim ID prevents stale callers marking an intent.
   if(old){
    if(!['withheld','preflight_failed'].includes(old.status)||typeof old.id!=='string'||!Number.isSafeInteger(old.attempts)||old.attempts<1||old.attempts>=MAX_PREFLIGHT_ATTEMPTS||!Number.isFinite(old.retryAt)||now<old.retryAt)return null;
   }
   const attempt={id,status:'claimed',attempts:(old?.attempts||0)+1,claimedAt:now};
   await tx.put(claimKey,{slot,claims:{...claims,[phase]:attempt}});return id;
  });
 }
 async mark(slot,phase,id,from,status,retry=false){
  return this.ctx.storage.transaction(async tx=>{
   const cur=await tx.get(claimKey),claim=cur?.claims?.[phase];
   if(cur?.slot!==slot||claim?.id!==id||claim?.status!==from)return false;
   const now=Date.now();
   if(status==='intent'&&slotAt(now)!==slot)return false;
   await tx.put(claimKey,{slot,claims:{...cur.claims,[phase]:{...claim,status,updatedAt:now,...(retry?{retryAt:now+RETRY_AFTER}:{})}}});return true;
  });
 }
 async fetch(req){
  if(req.method!=='POST'||req.url!=='https://shar-recovery.internal/scan')return new Response('not_found',{status:404});
  if(this.env.PUBLIC_SHAR_RECOVERY_ARMED!=='true'||!this.env.PUBLIC_SHAR_GH_DISPATCH_TOKEN)return new Response('disabled');
  try{
   const token=this.env.PUBLIC_SHAR_GH_DISPATCH_TOKEN;
   const first=await snapshot(token,Date.now()),{desired}=first;
   if(desired.status!=='eligible')return new Response(desired.status);
   const {slot,phase}=desired,id=await this.claim(slot,phase);
   if(!id)return new Response('slot_already_claimed_or_backoff');
   // Recheck exact branch, immutable health and active workflow immediately
   // before POST. A provable preflight failure may be retried only after a
   // bounded delay and only by a new transactional claim ID for this phase.
   let second;
   try{second=await snapshot(token,Date.now())}catch{
    await this.mark(slot,phase,id,'claimed','preflight_failed',true);
    return new Response('preflight_failed');
   }
   if(second.desired.status!=='eligible'||second.desired.slot!==slot||second.desired.phase!==phase||first.mainSha!==second.mainSha||first.stateSha!==second.stateSha||slotAt(Date.now())!==slot){
    await this.mark(slot,phase,id,'claimed','withheld',true);return new Response('changed_before_dispatch');
   }
   // The same owner/phase must durably transition exactly from claimed to
   // intent. Once intent exists, including a failed or ambiguous POST, no
   // recovery invocation is permitted to issue the same dispatch again.
   if(!await this.mark(slot,phase,id,'claimed','intent'))return new Response('claim_lost_or_slot_changed');
   if(slotAt(Date.now())!==slot){await this.mark(slot,phase,id,'intent','intent_withheld');return new Response('slot_changed_after_intent')}
   await request(token,ROOT+'/actions/workflows/'+WORKFLOW_ID+'/dispatches',{post:{ref:'main',inputs:{phase,date:slot.slice(0,10)}}});
   await this.mark(slot,phase,id,'intent','accepted');return new Response('accepted');
  }catch{return new Response('blocked_or_ambiguous')}
 }
}
export default {
 async scheduled(event,env,ctx){if(event.cron!==CRON||env.PUBLIC_SHAR_RECOVERY_ARMED!=='true')return;
  ctx.waitUntil((async()=>{try{const r=await env.PUBLIC_GUARD.get(env.PUBLIC_GUARD.idFromName('public-shar-named-slots')).fetch('https://shar-recovery.internal/scan',{method:'POST'});console.log(JSON.stringify({status:await r.text()}))}catch{console.log(JSON.stringify({status:'guard_unavailable'}))}})());
 },
 async fetch(){return new Response('Not found',{status:404})}
};
