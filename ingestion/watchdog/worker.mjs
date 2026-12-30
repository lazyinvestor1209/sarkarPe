const REPO='lazyinvestor1209/sarkarPe';
const REPO_ID=1516419686;
const FILE='notice-review.yml';
const MAX_BYTES=2*1024*1024;
const HOUR=3600000;
export function hourKey(now){return new Date(Math.floor(now/HOUR)*HOUR).toISOString().slice(0,13)+':00Z'}
export function eligible(now){const minute=new Date(now).getUTCMinutes();return minute>=37&&minute<55}
export function decide(now,repo,state,runs){
 if(!eligible(now))return 'outside_window';
 if(repo.id!==REPO_ID||repo.full_name!==REPO||repo.private!==true||repo.default_branch!=='main')return 'unknown_repo';
 if(state.version!==1||!state.slots||typeof state.slots!=='object'||Array.isArray(state.slots))return 'unknown_state';
 const key=hourKey(now);
 if(Object.hasOwn(state.slots,key))return 'already_recorded';
 if(!Array.isArray(runs.workflow_runs)||!Number.isSafeInteger(runs.total_count)||runs.total_count>50||runs.workflow_runs.length!==runs.total_count)return 'ambiguous_runs';
 const since=Date.parse(key),until=since+HOUR;
 for(const run of runs.workflow_runs){
  const stamp=Date.parse(run.created_at);
  if(!Number.isFinite(stamp)||run.head_branch!=='main'||!['schedule','workflow_dispatch','issues'].includes(run.event))return 'ambiguous_runs';
  if(stamp<since||stamp>=until||run.event==='issues')continue;
  if(run.status!=='completed')return 'active_run';
  if(run.conclusion==='success'||run.conclusion==='skipped'||run.conclusion==='neutral')return 'completed_run';
  if(!['failure','cancelled','timed_out','startup_failure'].includes(run.conclusion))return 'ambiguous_runs';
 }
 return 'eligible';
}
async function api(token,path,method='GET',body){
 if(!path.startsWith('/repos/'+REPO))throw new Error('wrong destination');
 const res=await fetch('https://api.github.com'+path,{method,redirect:'error',
  headers:{Authorization:'Bearer '+token,Accept:path.includes('/contents/state.json?')?'application/vnd.github.raw+json':'application/vnd.github+json','User-Agent':'SarkarPeNoticeWatchdog',
    ...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(12000)});
 if(method==='POST'){if(res.status!==204)throw new Error('dispatch unconfirmed');return null;}
 if(!res.ok)throw new Error('read failed');
 const len=Number(res.headers.get('Content-Length')||0);if(len>MAX_BYTES)throw new Error('response too large');
 const reader=res.body.getReader();let total=0,text='';const decoder=new TextDecoder();
 while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX_BYTES){await reader.cancel();throw new Error('response too large')}text+=decoder.decode(value,{stream:true})}
 text+=decoder.decode();return JSON.parse(text);
}
async function snapshot(token,now){
 const root='/repos/'+REPO;
 const repo=await api(token,root);
 if(repo.id!==REPO_ID||repo.private!==true||repo.default_branch!=='main')throw new Error('repository not verified');
 const state=await api(token,root+'/contents/state.json?ref=notice-ingestion-state');
 const runs=await api(token,root+'/actions/workflows/'+FILE+'/runs?branch=main&per_page=50&created='+encodeURIComponent('>='+hourKey(now).slice(0,16)+':00Z'));
 return {repo,state,runs};
}
export class DispatchGuard{
 constructor(ctx,env){this.ctx=ctx;this.env=env}
 async fetch(){
  if(this.env.RECOVERY_ARMED!=='true'||!this.env.GITHUB_DISPATCH_TOKEN)return new Response('disabled');
  const now=Date.now();
  if(!eligible(now))return new Response('outside_window');
  try{
   let s=await snapshot(this.env.GITHUB_DISPATCH_TOKEN,now);
   const first=decide(now,s.repo,s.state,s.runs);
   if(first!=='eligible')return new Response(first);
   const key=hourKey(now);
   const won=await this.ctx.storage.transaction(async tx=>{
    if(await tx.get('claim:'+key))return false;
    await tx.put('claim:'+key,{status:'claimed',claimedAt:now});
    return true;
   });
   if(!won)return new Response('duplicate_claim');
   // Recheck immediately before dispatch; never replay an ambiguous POST.
   s=await snapshot(this.env.GITHUB_DISPATCH_TOKEN,now);
   const checkedAt=Date.now();
   const second=hourKey(checkedAt)===key?decide(checkedAt,s.repo,s.state,s.runs):'hour_changed';
   if(second!=='eligible'){
    await this.ctx.storage.put('claim:'+key,{status:'withheld',checkedAt:Date.now()});
    return new Response(second);
   }
   await this.ctx.storage.put('claim:'+key,{status:'intent',checkedAt:Date.now()});
   // DO writes and network checks can cross the boundary; recheck just before POST.
   const dispatchAt=Date.now();
   if(!eligible(dispatchAt)||hourKey(dispatchAt)!==key){
    await this.ctx.storage.put('claim:'+key,{status:'withheld',checkedAt:dispatchAt});
    return new Response('window_changed');
   }
   await api(this.env.GITHUB_DISPATCH_TOKEN,'/repos/'+REPO+'/actions/workflows/'+FILE+'/dispatches','POST',{ref:'main'});
   await this.ctx.storage.put('claim:'+key,{status:'accepted',checkedAt:Date.now()});
   // An accepted dispatch is not proof of successful polling. The next hour can
   // catch up all unseen notice IDs without replaying this same dispatch.
   const keys=await this.ctx.storage.list({prefix:'claim:',limit:256});
   for(const [old] of keys)if(old<'claim:'+hourKey(now-96*HOUR))await this.ctx.storage.delete(old);
   return new Response('accepted');
  }catch{return new Response('blocked_or_ambiguous')}
 }
}
export default {
 async scheduled(event,env,ctx){
  if(env.RECOVERY_ARMED!=='true')return;
  ctx.waitUntil(env.GUARD.get(env.GUARD.idFromName('notice-review')).fetch('https://internal.invalid/'));
 },
 async fetch(){return new Response('Not found',{status:404})}
};
