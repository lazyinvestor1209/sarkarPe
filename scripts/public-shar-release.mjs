// All files are on the isolated public SHAR data worktree. No private state.
import fs from 'node:fs/promises';
import {validatePublicSharState,validatePublicSharArtifact,validatePublicSharChange,selectPublicSharRecords,matchesPublicSharObservation,pendingPublicSharMatches,validatePublicSharMarker} from '../src/data/public-shar-validator.mjs';
import {recordDigest} from '../src/data/auto-notice-validator.mjs';
import {planRelease,allowedHook} from './auto-release-planner.mjs';
const root=new URL('../',import.meta.url);
const registry=JSON.parse(await fs.readFile(new URL('src/data/auto-source-registry.json',root),'utf8'));
const [mode,stateFile,otherFile,markerFile]=process.argv.slice(2);
const MAX=2_000_000;
async function read(file){if(!file||(await fs.stat(file)).size>MAX)throw Error('Oversized or missing public data');return JSON.parse(await fs.readFile(file,'utf8'))}
const write=(file,obj)=>fs.writeFile(file,JSON.stringify(obj,null,2)+'\n');
async function actualStatus(){
 try{const res=await fetch('https://sarkarpe.com/notice-data-status.json',{redirect:'error',signal:AbortSignal.timeout(10000),headers:{Accept:'application/json','Cache-Control':'no-cache','User-Agent':'SarkarPePublicSHAR'}});if(!res.ok||Number(res.headers.get('content-length')||0)>1024)return null;
 const reader=res.body.getReader();const decoder=new TextDecoder();let size=0,text='';while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>1024){await reader.cancel();return null}text+=decoder.decode(value,{stream:true})}const r=JSON.parse(text+decoder.decode());
 if(r.version!==1||!/^[a-f0-9]{64}$/.test(r.digest)||!Number.isSafeInteger(r.count)||r.count<0||r.count>400)return null;return r;
 }catch{return null}
}
try{
 if(process.env.NOTICE_PUBLIC_SHAR_POLL_ARMED!=='true')throw Error('Public polling disabled');
 const prior=validatePublicSharState(await read(stateFile),registry);
 if(mode==='check'){
  const previous=validatePublicSharArtifact(await read(otherFile),registry);validatePublicSharMarker(await read(markerFile),previous);
 }else if(mode==='accept-poll'){
  const next=validatePublicSharState(await read(otherFile),registry);
  validatePublicSharChange(prior.candidate,next.candidate,registry);
  await write(stateFile,next);
 }else if(mode==='prepare'){
  if(process.env.NOTICE_PUBLIC_SHAR_RELEASE_ARMED!=='true')throw Error('Public release disabled');
  const previous=validatePublicSharArtifact(await read(otherFile),registry);
  let marker=validatePublicSharMarker(await read(markerFile),previous);
  const now=new Date(),today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
  const actual=previous.records.length?await actualStatus():null;
  // Resolve prior intent before accepting any new record. An unrelated source
  // observation cannot cause a not-yet-confirmed older artifact to be retried.
  if(previous.records.length){
   if(actual?.digest===previous.digest&&actual.count===previous.records.length){
    marker={...marker,status:'verified',pendingObservation:null};
    await write(markerFile,marker);
   }else if(marker.status==='verified'){
    console.log('prior_readback_unconfirmed');process.exit(0);
   }else{
    if(!pendingPublicSharMatches(marker,prior,previous,now)){console.log('pending_observation_changed');process.exit(0)}
    const plan=planRelease(previous,previous,marker,now,actual);
    if(plan.status==='intent'&&!allowedHook(process.env.NOTICE_DEPLOY_HOOK_URL))throw Error('Verified hook missing');
    await write(markerFile,validatePublicSharMarker({...plan.marker,pendingObservation:marker.pendingObservation},previous));
    console.log(plan.status);process.exit(0);
   }
  }
  if(prior.health.status!=='ok'||prior.health.last_observation==='unconfirmed_revision_held'||!prior.health.last_success_at||Date.now()-Date.parse(prior.health.last_success_at)>60*60000){console.log('source_not_fresh');process.exit(0)}
  const records=selectPublicSharRecords(prior.candidate,previous,today,prior.health);
  const next={...prior.candidate,records,digest:recordDigest(records)};
  validatePublicSharChange(previous,next,registry,{now,today});
  const plan=planRelease(next,previous,marker,now,actual);
  let pendingObservation=null;
  if(plan.changed){
   const observed=records.find(r=>matchesPublicSharObservation(prior.health,r));
   if(!observed)throw Error('Publication changed without exact observed facts');
   pendingObservation={id:observed.notice.id,factDigest:observed.factDigest};
  }
  // No change of publication ref or durable intent if the operator has not
  // installed the exact allowed production hook.
  if((plan.changed||plan.status==='intent')&&!allowedHook(process.env.NOTICE_DEPLOY_HOOK_URL))throw Error('Verified hook missing');
  const nextMarker=validatePublicSharMarker({...plan.marker,pendingObservation:plan.status==='verified'?null:pendingObservation},next);
  if(plan.changed)await write(otherFile,next);
  await write(markerFile,nextMarker);
  console.log(plan.status);
 }else throw Error('Invalid public SHAR operation');
}catch{console.error('Public SHAR data or release blocked');process.exitCode=1;}
