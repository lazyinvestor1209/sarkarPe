// CLI for one shared public release marker; never calls a hook itself.
import fs from 'node:fs/promises';
import {aggregateConfigured,aggregateSourceEnabled,bootstrapAggregate,emptyUPPSCState,validateUPPSCState,validateAggregateState,advanceAggregate,matchesAggregateStatus,bindAggregateReadback} from '../src/data/public-aggregate-validator.mjs';
import {validatePublicSharArtifact,validatePublicSharMarker,validatePublicSharState} from '../src/data/public-shar-validator.mjs';
import {recordDigest} from '../src/data/auto-notice-validator.mjs';
import {readGitHubPublicJson} from './public-shar-http.mjs';
import {allowedHook} from './auto-release-planner.mjs';
const root=new URL('../',import.meta.url),registry=JSON.parse(await fs.readFile(new URL('src/data/auto-source-registry.json',root),'utf8'));
const [mode,base,extra]=process.argv.slice(2),MAX=2_000_000;
const path=(name)=>base+'/'+name;
async function read(file){if((await fs.lstat(file)).isSymbolicLink()||(await fs.stat(file)).size>MAX)throw Error('Unsafe data file');return JSON.parse(await fs.readFile(file,'utf8'))}
const write=(file,obj)=>fs.writeFile(file,JSON.stringify(obj,null,2)+'\n');
async function actualStatus(){
 try{const r=await fetch('https://sarkarpe.com/notice-data-status.json',{redirect:'error',signal:AbortSignal.timeout(10000),headers:{Accept:'application/json','Cache-Control':'no-cache','User-Agent':'SarkarPePublicAggregate'}});
 if(!r.ok||Number(r.headers.get('content-length')||0)>1024)return null;
 const reader=r.body.getReader(),decoder=new TextDecoder();let bytes=0,data='';
 while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>1024){await reader.cancel();return null}data+=decoder.decode(value,{stream:true})}
 return JSON.parse(data+decoder.decode())}catch{return null}
}
const now=new Date();
try{
 if(mode==='enabled'){if(aggregateConfigured(registry)&&!aggregateSourceEnabled(registry))throw Error('Configured aggregate approval revoked or unavailable');console.log(aggregateConfigured(registry)?'true':'false');process.exit(0)}
 if(!aggregateSourceEnabled(registry)||process.env.NOTICE_PUBLIC_SHAR_POLL_ARMED!=='true')throw Error('Public aggregate disabled');
 const shar=validatePublicSharState(await read(path('public-shar-state.json')),registry,{now});
 if(mode==='bootstrap'){
  // Existing SHAR-only data must be empty before an additive migration; never
  // replace a published or pending artifact. The workflow verifies the tree.
  const old=validatePublicSharArtifact(await read(path('automated-notices.json')),registry,{now});
  const marker=validatePublicSharMarker(await read(path('release.json')),old);
  if(old.records.length||marker.attempts!==0||marker.pendingObservation!==null)throw Error('Nonempty legacy state needs review');
  for(const name of ['uppsc-state.json','aggregate-release.json']){try{await fs.lstat(path(name));throw Error('Bootstrapped state already exists')}catch(e){if(e.code!=='ENOENT')throw e}}
  await write(path('uppsc-state.json'),emptyUPPSCState());await write(path('aggregate-release.json'),bootstrapAggregate(now));process.exit(0)
 }
 const state=await read(path('aggregate-release.json')),uppsc=validateUPPSCState(await read(path('uppsc-state.json')),now);
 validateAggregateState(state,registry,now);
 if(mode==='check')process.exit(0);
 if(mode==='accept-uppsc'){
  const updated=validateUPPSCState(await read(extra),now);
  if(uppsc.lastCollectionSlot&&updated.lastCollectionSlot<=uppsc.lastCollectionSlot)throw Error('Regressed UPPSC slot');
  await write(path('uppsc-state.json'),updated);process.exit(0)
 }
 if(mode==='prepare'||mode==='confirm'){
  if(process.env.NOTICE_PUBLIC_SHAR_RELEASE_ARMED!=='true')throw Error('Release disabled');
  const slot=extra,actual=await actualStatus();let actualCommitBound=false,actualVerifiedBound=false,legacyBootstrapBound=false;
  const current=validateAggregateState(state,registry,now);
  if(actual?.version===1&&/^[a-f0-9]{40}$/.test(actual.sourceCommit||'')){
   const readAt=name=>readGitHubPublicJson('/repos/lazyinvestor1209/sarkarPe/contents/'+name+'?ref='+actual.sourceCommit,null,true);
   try{
    if(actual.mode==='public-aggregate'){
     const bound=bindAggregateReadback(state,await readAt('aggregate-release.json'),actual,registry,now);
     actualCommitBound=bound.actualCommitBound;actualVerifiedBound=bound.actualVerifiedBound;
    }else if(actual.mode==='public-shar'&&!state.pending&&state.lastReleaseSlot===null&&!current.verified.records.length){
     // Sole exception: first migration from the exact empty legacy publication.
     const old=validatePublicSharArtifact(await readAt('automated-notices.json'),registry,{now});
     const oldMarker=validatePublicSharMarker(await readAt('release.json'),old);
     validatePublicSharState(await readAt('public-shar-state.json'),registry,{now});
     legacyBootstrapBound=!old.records.length&&oldMarker.attempts===0&&oldMarker.pendingObservation===null&&matchesAggregateStatus(actual,current.verified,'public-shar')&&matchesAggregateStatus(actual,old,'public-shar');
    }
   }catch{}
  }
  if(mode==='confirm'&&!actualCommitBound){console.log('pending_unconfirmed');process.exit(0)}
  let result=advanceAggregate({state,shar,uppsc,registry,slot,now,actual,actualCommitBound,actualVerifiedBound,legacyBootstrapBound});
  if(mode==='prepare'&&result.action==='verified'&&result.state.lastReleaseSlot<slot)result=advanceAggregate({state:result.state,shar,uppsc,registry,slot,now,actual,actualVerifiedBound:actualCommitBound});
  if(result.action==='intent'&&!allowedHook(process.env.NOTICE_DEPLOY_HOOK_URL))throw Error('Verified existing hook missing');
  await write(path('aggregate-release.json'),result.state);
  // Existing trigger accepts and updates a stand-alone persisted marker.
  if(result.action==='intent')await write(process.env.RUNNER_TEMP+'/aggregate-hook-marker.json',result.state.marker);
  console.log(result.action);process.exit(0)
 }
 if(mode==='accept-hook'){
  const marker=await read(extra);
  if(!state.pending||!['accepted','ambiguous'].includes(marker.status)||recordDigest({...marker,status:'intent'})!==recordDigest(state.marker)||state.marker.status!=='intent')throw Error('Unexpected hook outcome');
  state.marker=marker;validateAggregateState(state,registry,now);await write(path('aggregate-release.json'),state);process.exit(0)
 }
 throw Error('Unknown aggregate operation')
}catch{console.error('Public aggregate rejected; no data activation.');process.exitCode=1}
