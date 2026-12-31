import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {decision,PublicSlotGuard} from './worker.mjs';
import {slotAt,slotStart,validSlot} from '../../scripts/public-shar-slots.mjs';
const workflow=await fs.readFile(new URL('../../.github/workflows/public-shar-review.yml',import.meta.url),'utf8');
const registry=await fs.readFile(new URL('../../src/data/auto-source-registry.json',import.meta.url),'utf8');
const now=Date.parse('2026-12-30T22:45:00Z'),repo={id:1516419686,full_name:'lazyinvestor1209/sarkarPe',private:false,default_branch:'main'};
const digest='4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945';
const marker={version:1,digest,attempts:0,dailyAttempts:0,day:'2026-12-30',status:'ready',lastAttemptAt:null,pendingObservation:null};
const empty={version:1,sourceId:'sdsc-shar-recruitment',health:{status:'never_checked'},candidate:{version:1,mode:'live',records:[],digest}};
function stateAt(at,slot,status='ok'){
 return {...empty,health:{status,last_attempt_at:at,last_success_at:at,next_check_at:new Date(Date.parse(at)+3600000).toISOString(),failures:0,last_collection_slot:slot}};
}
const previous=stateAt('2026-12-30T11:30:00Z','2026-12-30:pm');
const am=stateAt('2026-12-30T22:30:00Z','2026-12-31:am'),pm=stateAt('2026-12-31T11:30:00Z','2026-12-31:pm');
test('exact IST crossover, two collection slots, separate release grace and no-repeat',()=>{
 assert.equal(slotAt(Date.parse('2026-12-30T22:29:59Z')),'2026-12-30:pm');
 assert.equal(slotAt(Date.parse('2026-12-30T22:30:00Z')),'2026-12-31:am');
 assert.equal(slotAt(Date.parse('2026-12-31T11:30:00Z')),'2026-12-31:pm');
 assert.equal(slotStart('2026-12-31:am',true),Date.parse('2026-12-30T23:30:00Z'));
 assert.equal(validSlot('2026-02-30:am'),false);
 assert.equal(decision(now,empty,marker).status,'initial_poll_required');
 assert.equal(decision(now-60000,previous,marker).status,'collection_grace');
 assert.deepEqual(decision(now,previous,marker),{status:'eligible',slot:'2026-12-31:am',phase:'am-collect'});
 assert.equal(decision(now,am,marker).status,'release_not_fresh');
 assert.equal(decision(Date.parse('2026-12-30T23:35:00Z'),am,marker).status,'release_grace');
 assert.deepEqual(decision(Date.parse('2026-12-30T23:45:00Z'),am,marker),{status:'eligible',slot:'2026-12-31:am',phase:'am-release'});
 assert.equal(decision(Date.parse('2026-12-30T23:45:00Z'),am,{...marker,lastReleaseSlot:'2026-12-31:am'}).status,'release_already_checked');
 const evening=Date.parse('2026-12-31T11:45:00Z');
 assert.deepEqual(decision(evening,am,marker),{status:'eligible',slot:'2026-12-31:pm',phase:'pm-collect'});
 assert.deepEqual(decision(evening,pm,marker),{status:'eligible',slot:'2026-12-31:pm',phase:'pm-release'});
 assert.equal(decision(evening,pm,{...marker,lastReleaseSlot:'2026-12-31:pm'}).status,'release_already_checked');
 const failed={...am,health:{...am.health,status:'blocked_or_failed',failures:1,last_success_at:previous.health.last_success_at}};
 assert.equal(decision(Date.parse('2026-12-30T23:45:00Z'),failed,marker).status,'release_not_fresh');
 assert.equal(decision(evening,{...failed,health:{...failed.health,next_check_at:'2027-01-01T00:00:00Z'}},marker).status,'source_cooldown');
});
class Store{
 constructor(){this.values=new Map();this.serial=Promise.resolve()}
 async get(k){return this.values.get(k)}
 async put(k,v){this.values.set(k,structuredClone(v))}
 transaction(fn){const pending=this.serial.then(()=>fn(this));this.serial=pending.catch(()=>{});return pending}
}
const request=()=>new Request('https://shar-recovery.internal/scan',{method:'POST'});
function mocked({state=previous,release=marker,active=null,wrongRepo=false,changedWorkflow=false,secondRef=false,postStatus=204}={}){
 let posts=[],reads=0,refReads=0;
 const fetch=async(url,opts)=>{
  reads++;
  if(opts.method==='POST'){posts.push({url,body:JSON.parse(opts.body)});return new Response(null,{status:postStatus})}
  if(url.endsWith('/user'))return Response.json({id:360935507});
  if(url.endsWith('/sarkarPe'))return Response.json(wrongRepo?{...repo,private:true}:repo);
  if(url.endsWith('/git/ref/heads/main'))return Response.json({ref:'refs/heads/main',object:{type:'commit',sha:'a'.repeat(40)}});
  if(url.endsWith('/git/ref/heads/shar-public-data'))return Response.json({ref:'refs/heads/shar-public-data',object:{type:'commit',sha:(secondRef&&++refReads>1?'c':'b').repeat(40)}});
  if(url.endsWith('/actions/workflows/474235890'))return Response.json({id:474235890,path:'.github/workflows/public-shar-review.yml',state:'active'});
  if(url.includes('/contents/.github/workflows/public-shar-review.yml?ref='))return new Response(changedWorkflow?workflow+'\n':workflow);
  if(url.includes('/contents/src/data/auto-source-registry.json?ref='))return new Response(registry);
  if(url.includes('/contents/public-shar-state.json?ref='))return Response.json(state);
  if(url.includes('/contents/release.json?ref='))return Response.json(release);
  if(url.includes('/runs?branch=main&status=')){const isActive=active&&url.includes('status='+active+'&');return Response.json({total_count:isActive?1:0,workflow_runs:isActive?[{id:10}]:[]})}
  throw Error('unexpected endpoint');
 };
 return {fetch,posts,get reads(){return reads}};
}
test('owner-scoped one durable dispatch intent per named slot under concurrency; ambiguity never replayed',async()=>{
 const real=globalThis.fetch,clock=Date.now;Date.now=()=>now;
 const m=mocked({postStatus:503}),storage=new Store();globalThis.fetch=m.fetch;
 try{
  const guard=new PublicSlotGuard({storage},{PUBLIC_SHAR_RECOVERY_ARMED:'true',PUBLIC_SHAR_GH_DISPATCH_TOKEN:'synthetic'});
  const out=await Promise.all([guard.fetch(request()),guard.fetch(request()),guard.fetch(request())]);
  assert.equal(m.posts.length,1);assert.ok((await Promise.all(out.map(r=>r.text()))).includes('blocked_or_ambiguous'));
  assert.deepEqual(m.posts[0],{url:'https://api.github.com/repos/lazyinvestor1209/sarkarPe/actions/workflows/474235890/dispatches',body:{ref:'main',inputs:{phase:'am-collect',date:'2026-12-31'}}});
  assert.equal((await storage.get('checkpoint')).claims['am-collect'].status,'intent');
  assert.equal(await (await guard.fetch(request())).text(),'slot_already_claimed');assert.equal(m.posts.length,1);
 }finally{globalThis.fetch=real;Date.now=clock}
});
test('active, changed, wrong public identity, disabled and invalid internal entry fail closed',async()=>{
 const real=globalThis.fetch,clock=Date.now;Date.now=()=>now;
 try{
  for(const [config,expected] of [[{active:'waiting'},'active_run'],[{wrongRepo:true},'blocked_or_ambiguous'],[{changedWorkflow:true},'blocked_or_ambiguous'],[{secondRef:true},'changed_before_dispatch']]){
   const m=mocked(config);globalThis.fetch=m.fetch;
   const g=new PublicSlotGuard({storage:new Store()},{PUBLIC_SHAR_RECOVERY_ARMED:'true',PUBLIC_SHAR_GH_DISPATCH_TOKEN:'synthetic'});
   assert.equal(await (await g.fetch(request())).text(),expected);assert.equal(m.posts.length,0);
  }
  const m=mocked();globalThis.fetch=m.fetch;
  const disabled=new PublicSlotGuard({storage:new Store()},{PUBLIC_SHAR_RECOVERY_ARMED:'false'});
  assert.equal(await (await disabled.fetch(request())).text(),'disabled');assert.equal(m.reads,0);
  assert.equal((await disabled.fetch(new Request('https://other.invalid/'))).status,404);
 }finally{globalThis.fetch=real;Date.now=clock}
});
test('release fallback dispatch has exact release phase and never re-polls through watchdog',async()=>{
 const real=globalThis.fetch,clock=Date.now;Date.now=()=>Date.parse('2026-12-30T23:45:00Z');
 const m=mocked({state:am}),storage=new Store();globalThis.fetch=m.fetch;
 try{
  const g=new PublicSlotGuard({storage},{PUBLIC_SHAR_RECOVERY_ARMED:'true',PUBLIC_SHAR_GH_DISPATCH_TOKEN:'synthetic'});
  assert.equal(await (await g.fetch(request())).text(),'accepted');
  assert.equal(m.posts[0].body.inputs.phase,'am-release');assert.equal(m.posts.length,1);
  assert.equal((await storage.get('checkpoint')).claims['am-release'].status,'accepted');
 }finally{globalThis.fetch=real;Date.now=clock}
});
