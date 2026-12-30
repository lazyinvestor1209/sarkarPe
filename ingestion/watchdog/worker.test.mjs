import test from 'node:test';
import assert from 'node:assert/strict';
import {hourKey,slotKey,decide,eligible,DispatchGuard} from './worker.mjs';
const now=Date.parse('2026-12-29T12:37:00Z'),repo={id:1516419686,full_name:'lazyinvestor1209/sarkarPe',private:true,default_branch:'main'},state={version:1,slots:{}};
const run=(status,conclusion,event='schedule')=>({status,conclusion,event,head_branch:'main',created_at:'2026-12-29T12:17:00Z'});
const rs=(...workflow_runs)=>({total_count:workflow_runs.length,workflow_runs});
test('only recovery window and exact trusted state',()=>{
 assert.equal(hourKey(now),'2026-12-29T12:00Z');assert.equal(eligible(now),true);
 assert.equal(decide(now,repo,state,rs()),'eligible');
 assert.equal(decide(now-60000,repo,state,rs()),'outside_window');
 assert.equal(decide(now,{...repo,private:false},state,rs()),'unknown_repo');
 assert.equal(decide(now,repo,{version:2},rs()),'unknown_state');
 assert.equal(decide(now,repo,{version:1,slots:{[hourKey(now)]:{status:'ok'}}},rs()),'already_recorded');
});
test('queued, active, success and unknown runs never dispatch',()=>{
 assert.equal(decide(now,repo,state,rs(run('queued',null))),'active_run');
 assert.equal(decide(now,repo,state,rs(run('in_progress',null))),'active_run');
 assert.equal(decide(now,repo,state,rs(run('completed','success'))),'completed_run');
 assert.equal(decide(now,repo,state,rs(run('completed','skipped'))),'completed_run');
 assert.equal(decide(now,repo,state,rs(run('completed','unknown'))),'ambiguous_runs');
 assert.equal(decide(now,repo,state,{total_count:51,workflow_runs:[]}), 'ambiguous_runs');
 assert.equal(decide(now,repo,state,rs(run('completed','failure','issues'))),'eligible');
 assert.equal(decide(now,repo,state,rs(run('completed','failure'))),'eligible');
});

class MemoryStorage {
 constructor(){this.data=new Map();this.serial=Promise.resolve()}
 get(k){return Promise.resolve(this.data.get(k))}
 put(k,v){this.data.set(k,v);return Promise.resolve()}
 delete(k){this.data.delete(k);return Promise.resolve()}
 list(){return Promise.resolve(new Map(this.data))}
 transaction(fn){const pending=this.serial.then(()=>fn(this));this.serial=pending.catch(()=>{});return pending}
}
test('one durable claim across concurrent invocations, ambiguous dispatch never retried', async()=>{
 const real=globalThis.fetch,clock=Date.now;
 Date.now=()=>now;
 let posts=0;
 globalThis.fetch=async(url,opts)=>{
  if(opts.method==='POST'){posts++;return new Response(null,{status:503})}
  if(url.endsWith('/sarkarPe'))return Response.json(repo);
  if(url.includes('/contents/state.json'))return Response.json(state);
  if(url.includes('/runs?'))return Response.json(rs());
  throw Error('unexpected request');
 };
 try{
  const storage=new MemoryStorage();
  const worker=new DispatchGuard({storage},{RECOVERY_ARMED:'true',GITHUB_DISPATCH_TOKEN:'synthetic-fixture'});
  const outcomes=await Promise.all([worker.fetch(),worker.fetch(),worker.fetch()]);
  assert.equal(posts,1);
  assert.equal((await storage.get('claim:'+hourKey(now))).status,'intent');
  assert.ok((await Promise.all(outcomes.map(r=>r.text()))).includes('blocked_or_ambiguous'));
  await worker.fetch();assert.equal(posts,1);
 }finally{globalThis.fetch=real;Date.now=clock}
});
test('disabled guard makes no network calls',async()=>{
 const real=globalThis.fetch;globalThis.fetch=async()=>{throw Error('unexpected request')};
 try{
  const worker=new DispatchGuard({storage:new MemoryStorage()},{RECOVERY_ARMED:'false'});
  assert.equal(await (await worker.fetch()).text(),'disabled');
 }finally{globalThis.fetch=real}
});

test('late second snapshot cannot dispatch beyond recovery window',async()=>{
 const real=globalThis.fetch,clock=Date.now;let nowValue=now,reads=0,posts=0;
 Date.now=()=>nowValue;
 globalThis.fetch=async(url,opts)=>{
  if(opts.method==='POST'){posts++;return new Response(null,{status:204})}
  if(url.endsWith('/sarkarPe'))return Response.json(repo);
  if(url.includes('/contents/state.json'))return Response.json(state);
  if(url.includes('/runs?')){
   reads++;if(reads===2)nowValue=Date.parse('2026-12-29T12:55:00Z');
   return Response.json(rs());
  }
  throw Error('unexpected request');
 };
 try{
  const storage=new MemoryStorage();
  const worker=new DispatchGuard({storage},{RECOVERY_ARMED:'true',GITHUB_DISPATCH_TOKEN:'synthetic-fixture'});
  assert.equal(await (await worker.fetch()).text(),'outside_window');
  assert.equal(posts,0);
  assert.equal((await storage.get('claim:'+hourKey(now))).status,'withheld');
 }finally{globalThis.fetch=real;Date.now=clock}
});

test('optional half-hour recovery uses anchored keys, not the wall hour',()=>{
 const a=Date.parse('2026-12-29T12:57:00Z'),b=a+8*60000;
 assert.equal(slotKey(a,30),'2026-12-29T12:47Z');assert.equal(slotKey(b,30),slotKey(a,30));
 assert.equal(eligible(a,30),true);assert.equal(eligible(b,30),true);assert.equal(eligible(a+17*60000,30),false);
 assert.equal(decide(a,repo,{version:1,slots:{[slotKey(a,30)]:{status:'ok'}}},rs(),30),'already_recorded');
 assert.equal(decide(a,repo,state,rs({...run('in_progress',null),created_at:'2026-12-29T12:48:00Z'}),30),'active_run');
});
