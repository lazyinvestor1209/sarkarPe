import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {recordDigest,validatePrivateAutoArtifact} from '../src/data/auto-notice-validator.mjs';
import {validatePublicSharArtifact,validatePublicSharState,validatePublicSharChange,selectPublicSharRecords,validatePublicSharMarker,pendingPublicSharMatches,SHAR_PUBLIC_ID} from '../src/data/public-shar-validator.mjs';
import {canReadPrivateNoticeData,canReadPublicSharData,noticeDataStatus} from '../scripts/auto-data-context.mjs';
import {readPublicSharData} from '../scripts/public-shar-data.mjs';
import {readGitHubPublicJson,formatPublicSharFailure,PublicSharReadError} from '../scripts/public-shar-http.mjs';
import {planRelease,allowedHook} from '../scripts/auto-release-planner.mjs';
const registry=JSON.parse(await fs.readFile(new URL('../src/data/auto-source-registry.json',import.meta.url),'utf8'));
const approved=structuredClone(registry);Object.assign(approved.sources.find(s=>s.id===SHAR_PUBLIC_ID),{publicSafeReviewed:true,automationApproved:true,publicationApproved:true,privacyReviewed:true,retentionApproved:true});
const revoked=structuredClone(registry);Object.assign(revoked.sources.find(s=>s.id===SHAR_PUBLIC_ID),{publicSafeReviewed:false,automationApproved:false,publicationApproved:false,privacyReviewed:false,retentionApproved:false});
const seed=JSON.parse(await fs.readFile(new URL('../ingestion/bootstrap-shar-public-data/public-shar-state.json',import.meta.url),'utf8'));
const marker=JSON.parse(await fs.readFile(new URL('../ingestion/bootstrap-shar-public-data/release.json',import.meta.url),'utf8'));
const opts={now:new Date('2027-01-02T12:30:00Z'),today:'2027-01-02'};
test('approved source alone does not arm empty public seed or runtime',()=>{
 const source=registry.sources.find(s=>s.id===SHAR_PUBLIC_ID);
 for(const key of ['publicOnly','publicSafeReviewed','automationApproved','publicationApproved','privacyReviewed','retentionApproved'])assert.equal(source[key],true);
 assert.equal(canReadPublicSharData({}),false);
 const env={...process.env};delete env.NOTICE_PUBLIC_SHAR_POLL_ARMED;delete env.NOTICE_PUBLIC_SHAR_RELEASE_ARMED;
 const run=spawnSync('python',['-m','ingestion.public_shar','--state','nonexistent-state','--output','nonexistent-output','--decision','nonexistent-decision'],{env,encoding:'utf8'});assert.notEqual(run.status,0);assert.match(run.stderr,/Public SHAR poll blocked/);
 const release=spawnSync('node',['scripts/public-shar-release.mjs','prepare','nonexistent-state','nonexistent-data','nonexistent-marker'],{env,encoding:'utf8'});assert.notEqual(release.status,0);assert.match(release.stderr,/Public SHAR data or release blocked/);
 assert.deepEqual(validatePublicSharState(seed,registry,opts),seed);
 for(const bad of [{...seed,owner_queue:{}},{...seed,health:{status:'ok',etag:'opaque'}},{...seed,health:{status:'ok',last_observation:'arbitrary text'}},{...seed,health:{status:'ok',failures:33}}])assert.throws(()=>validatePublicSharState(bad,registry,opts));
});
test('actual Python public poll and independent Node check agree, no first closed publication',async()=>{
 const py=spawnSync('python',['-c',`import json,datetime as dt
from ingestion import public_shar as p,auto_notices as a
from ingestion.test_public_shar import NOW,approved,html,transport
one,_=p.poll(p.empty(),approved(),NOW,transport(html()))
two,_=p.poll(one,approved(),NOW+dt.timedelta(days=2),transport(html(closed=True)))
baseline,_=p.poll(p.empty(),approved(),NOW+dt.timedelta(days=2),transport(html(closed=True)))
b,_=p.poll(one,approved(),NOW+dt.timedelta(minutes=60),transport(html(closed=True,serial='10',end='30-12-2026')))
c,_=p.poll(b,approved(),NOW+dt.timedelta(minutes=120),transport(html(serial='11')))
print(json.dumps([one,two,baseline,b,c]))`],{encoding:'utf8'});
 assert.equal(py.status,0,py.stderr);
 const [one,two,baseline,b,c]=JSON.parse(py.stdout);
 assert.equal(baseline.candidate.records.length,0);assert.equal(baseline.health.last_observation,'historical_closed_ignored');
 assert.doesNotThrow(()=>validatePublicSharState(one,approved,opts));assert.doesNotThrow(()=>validatePublicSharState(two,approved,opts));
 assert.throws(()=>validatePublicSharState(one,revoked,opts));assert.throws(()=>validatePrivateAutoArtifact(one.candidate,registry,opts));assert.doesNotThrow(()=>validatePublicSharChange(seed.candidate,one.candidate,approved,opts));
 assert.doesNotThrow(()=>validatePublicSharChange(one.candidate,two.candidate,approved,opts));assert.throws(()=>validatePublicSharChange(seed.candidate,two.candidate,approved,opts));
 assert.equal(selectPublicSharRecords(two.candidate,seed.candidate,'2027-01-02',two.health).length,0);
 assert.equal(selectPublicSharRecords(one.candidate,seed.candidate,'2027-01-02',one.health).length,0);
 assert.equal(selectPublicSharRecords(one.candidate,seed.candidate,'2026-12-30',one.health).length,1);
 assert.equal(selectPublicSharRecords(two.candidate,one.candidate,'2027-01-02',two.health).length,1);
 assert.doesNotThrow(()=>validatePublicSharState(b,approved,opts));assert.doesNotThrow(()=>validatePublicSharState(c,approved,opts));
 assert.equal(selectPublicSharRecords(b.candidate,seed.candidate,'2026-12-30',b.health).length,0);
 const newer=selectPublicSharRecords(c.candidate,seed.candidate,'2026-12-30',c.health);
 assert.equal(newer.length,1);assert.equal(newer[0].notice.id,c.health.last_observed_id);
 const old=one.candidate.records[0];
 const withKnown=selectPublicSharRecords(c.candidate,one.candidate,'2026-12-30',c.health);
 assert.equal(withKnown.length,2);assert.deepEqual(withKnown.find(r=>r.notice.id===old.notice.id),old);
 const pending={...marker,digest:one.candidate.digest,status:'intent',attempts:1,dailyAttempts:1,lastAttemptAt:'2026-12-30T12:31:00Z',pendingObservation:{id:old.notice.id,factDigest:old.factDigest}};
 assert.doesNotThrow(()=>validatePublicSharMarker(pending,one.candidate));
 assert.equal(pendingPublicSharMatches(pending,one,one.candidate,new Date('2026-12-30T12:40:00Z')),true);
 assert.equal(pendingPublicSharMatches(pending,b,one.candidate,new Date('2026-12-30T13:31:00Z')),false);
 assert.equal(pendingPublicSharMatches(pending,c,one.candidate,new Date('2026-12-30T14:31:00Z')),false);
 assert.equal(pendingPublicSharMatches(pending,one,one.candidate,new Date('2026-12-30T13:31:00Z')),false);
 const scheduled={...one,health:{...one.health,last_collection_slot:'2026-12-30:pm'}};
 const namedMarker={...pending,lastReleaseSlot:'2026-12-30:pm'};
 assert.doesNotThrow(()=>validatePublicSharState(scheduled,approved,opts));
 assert.doesNotThrow(()=>validatePublicSharMarker(namedMarker,one.candidate));
 assert.throws(()=>validatePublicSharState({...scheduled,health:{...scheduled.health,last_collection_slot:'2026-12-30:am'}},approved,opts));
 assert.throws(()=>validatePublicSharMarker({...namedMarker,lastReleaseSlot:'2026-02-30:pm'},one.candidate));
 assert.equal(pendingPublicSharMatches(namedMarker,scheduled,one.candidate,new Date('2026-12-30T13:31:00Z')),true);
 assert.equal(pendingPublicSharMatches(namedMarker,scheduled,one.candidate,new Date('2026-12-30T14:31:00Z')),false);
 // Execute the actual release planner against disposable files and a fixed
 // clock/readback. No network, no deployment hook, no live branch writes.
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'shar-slot-release-'));
 try{
  const stateFile=path.join(tmp,'state.json'),dataFile=path.join(tmp,'data.json'),markerFile=path.join(tmp,'release.json');
  const newerState={...c,health:{...c.health,last_collection_slot:'2026-12-30:pm'}};
  const verifiedMarker={...pending,status:'verified',pendingObservation:null};
  const write=async(state,artifact,mark)=>{await fs.writeFile(stateFile,JSON.stringify(state));await fs.writeFile(dataFile,JSON.stringify(artifact));await fs.writeFile(markerFile,JSON.stringify(mark))};
  const read=async file=>JSON.parse(await fs.readFile(file,'utf8'));
  const invoke=(at,status,body,slot='2026-12-30:pm')=>{
   const injection=`const RealDate=Date,fixed=${JSON.stringify(at)};globalThis.Date=class extends RealDate{constructor(...args){super(...(args.length?args:[fixed]))}static now(){return RealDate.parse(fixed)}};globalThis.fetch=async(url)=>{if(url!=="https://sarkarpe.com/notice-data-status.json")throw Error("unexpected network");return new Response(${JSON.stringify(JSON.stringify(body))},{status:${status}})};`;
   const env={...process.env,NOTICE_PUBLIC_SHAR_POLL_ARMED:'true',NOTICE_PUBLIC_SHAR_RELEASE_ARMED:'true',NOTICE_PUBLIC_SHAR_RELEASE_SLOT:slot,NOTICE_DEPLOY_HOOK_URL:'https://api.cloudflare.com/client/v4/workers/builds/deploy_hooks/syntheticfixtureonly0000000000000'};
   return spawnSync('node',['--import=data:text/javascript,'+encodeURIComponent(injection),'scripts/public-shar-release.mjs','prepare',stateFile,dataFile,markerFile],{env,encoding:'utf8'});
  };
  await write(newerState,one.candidate,verifiedMarker);
  const before=[await fs.readFile(dataFile,'utf8'),await fs.readFile(markerFile,'utf8')];
  let run=invoke('2026-12-30T14:40:00Z',503,{});
  assert.equal(run.status,0,run.stderr);assert.equal(run.stdout.trim(),'prior_readback_unavailable');
  assert.deepEqual([await fs.readFile(dataFile,'utf8'),await fs.readFile(markerFile,'utf8')],before);
  // No slot terminal marker or hook intent: a verified readback later in the
  // same named slot may stage the exact new observation.
  run=invoke('2026-12-30T14:55:00Z',200,{version:1,digest:one.candidate.digest,count:one.candidate.records.length});
  assert.equal(run.status,0,run.stderr);assert.equal(run.stdout.trim(),'intent');
  const staged=await read(dataFile),intent=await read(markerFile);
  assert.equal(staged.records.length,2);assert.equal(intent.lastReleaseSlot,'2026-12-30:pm');assert.equal(intent.status,'intent');
  assert.equal(intent.pendingObservation.id,c.health.last_observed_id);
  const intentBytes=await fs.readFile(markerFile,'utf8');
  run=invoke('2026-12-30T15:10:00Z',503,{});
  assert.equal(run.status,0,run.stderr);assert.equal(run.stdout.trim(),'slot_already_checked');assert.equal(await fs.readFile(markerFile,'utf8'),intentBytes);
  // Known mismatch remains fail-closed and never stages a new artifact.
  await write(newerState,one.candidate,verifiedMarker);
  run=invoke('2026-12-30T14:40:00Z',200,{version:1,digest:'f'.repeat(64),count:one.candidate.records.length});
  assert.equal(run.status,0,run.stderr);assert.equal(run.stdout.trim(),'prior_readback_unconfirmed');
  assert.deepEqual(await read(dataFile),one.candidate);assert.equal((await read(markerFile)).lastReleaseSlot,'2026-12-30:pm');
  // An empty, closed historical observation records a no-op release check,
  // with neither a new artifact nor build intent.
  const emptyState={...baseline,health:{...baseline.health,last_collection_slot:'2027-01-01:pm'}};
  await write(emptyState,seed.candidate,marker);
  run=invoke('2027-01-01T13:00:00Z',503,{},'2027-01-01:pm');
  assert.equal(run.status,0,run.stderr);assert.equal(run.stdout.trim(),'empty');
  assert.deepEqual(await read(dataFile),seed.candidate);assert.equal((await read(markerFile)).lastReleaseSlot,'2027-01-01:pm');
 }finally{await fs.rm(tmp,{recursive:true,force:true})}


 const wrong=structuredClone(one);wrong.health.last_observed_digest='a'.repeat(64);
 assert.throws(()=>validatePublicSharState(wrong,approved,opts));
 const fixtureNow={now:new Date('2026-12-30T12:40:00Z'),today:'2026-12-30'};
 const sha='b'.repeat(40),repo={id:1516419686,full_name:'lazyinvestor1209/sarkarPe',private:false,default_branch:'main'},ref={ref:'refs/heads/shar-public-data',object:{type:'commit',sha}};
 const read=(state,mark)=>async(path,token,raw=false)=>{
  assert.equal(token,null);
  if(path.endsWith('sarkarPe'))return repo;
  if(path.includes('/git/ref/'))return ref;
  assert.ok(path.endsWith('?ref='+sha));assert.equal(raw,true);
  if(path.includes('/automated-notices.json?'))return one.candidate;
  if(path.includes('/public-shar-state.json?'))return state;
  if(path.includes('/release.json?'))return mark;
  throw Error('unexpected read');
 };
 await assert.doesNotReject(()=>readPublicSharData(read(one,pending),approved,fixtureNow));
 await assert.rejects(()=>readPublicSharData(read(b,pending),approved,{now:new Date('2026-12-30T13:31:00Z'),today:'2026-12-30'}));
 await assert.rejects(()=>readPublicSharData(read(c,pending),approved,{now:new Date('2026-12-30T14:31:00Z'),today:'2026-12-30'}));
 await assert.doesNotReject(()=>readPublicSharData(read(b,{...pending,status:'verified',pendingObservation:null}),approved,{now:new Date('2026-12-30T13:31:00Z'),today:'2026-12-30'}));


 for(const edit of [r=>r.sourceId='pib',r=>r.notice.vacancy='invented',r=>r.detail.sections[0].locator='unreviewed',r=>r.notice.nextStep='candidate name: John Doe']){const doc=structuredClone(two.candidate);edit(doc.records[0]);doc.digest=recordDigest(doc.records);assert.throws(()=>validatePublicSharArtifact(doc,approved,opts))}
});
test('public reader only exact main production config, exact repo/ref and no credential',async()=>{
 const live={WORKERS_CI:'1',WORKERS_CI_BRANCH:'main',NOTICE_PUBLIC_SHAR_DATA_ENABLED:'true'};
 assert.equal(canReadPublicSharData(live),true);assert.equal(canReadPrivateNoticeData(live),false);
 for(const env of [{},{NOTICE_PUBLIC_SHAR_DATA_ENABLED:'true'},{...live,WORKERS_CI_BRANCH:'preview'},{...live,WORKERS_CI_BRANCH:'refs/heads/main'},{...live,WORKERS_CI:'0'}])assert.equal(canReadPublicSharData(env),false);
 const repo={id:1516419686,full_name:'lazyinvestor1209/sarkarPe',private:false,default_branch:'main'},sha='a'.repeat(40),ref={ref:'refs/heads/shar-public-data',object:{type:'commit',sha}},calls=[];
 const transport=async(path,token,raw=false)=>{calls.push([path,token,raw]);if(path.endsWith('sarkarPe'))return repo;if(path.includes('/git/ref/'))return ref;assert.equal(path,'/repos/lazyinvestor1209/sarkarPe/contents/automated-notices.json?ref='+sha);assert.equal(raw,true);return seed.candidate};
 const result=await readPublicSharData(transport,registry);assert.equal(result.sourceCommit,sha);assert.equal(calls.length,3);assert.ok(calls.every(c=>c[1]===null));
 const publicStatus=noticeDataStatus(result.doc,'public-shar',result.sourceCommit);
 const disabled=noticeDataStatus(seed.candidate);
 assert.deepEqual(publicStatus,{version:1,digest:seed.candidate.digest,count:0,mode:'public-shar',sourceCommit:sha});
 assert.deepEqual(disabled,{version:1,digest:seed.candidate.digest,count:0,mode:'disabled'});
 assert.deepEqual(noticeDataStatus(seed.candidate,'private',sha),{version:1,digest:seed.candidate.digest,count:0,mode:'private'});
 assert.throws(()=>noticeDataStatus(seed.candidate,'public-shar',null));
 assert.throws(()=>noticeDataStatus(seed.candidate,'disabled',sha));
 await assert.rejects(()=>readPublicSharData(async()=>({...repo,private:true}),registry),err=>formatPublicSharFailure(err)==='step=metadata kind=identity');
 await assert.rejects(()=>readPublicSharData(async(path)=>path.endsWith('sarkarPe')?repo:{...ref,ref:'refs/heads/notice-ingestion-state'},registry),err=>formatPublicSharFailure(err)==='step=ref kind=identity');
 await assert.rejects(()=>readPublicSharData(async(path)=>path.endsWith('sarkarPe')?repo:path.includes('/git/ref/')?ref:{...seed.candidate,digest:'bad'},registry),err=>formatPublicSharFailure(err)==='step=artifact kind=validation');
});
test('existing capped release planner and hook allowlist retained for public state',()=>{
 const day='2027-01-02',now=new Date(day+'T12:30:00Z'),next={...seed.candidate,digest:'b'.repeat(64),records:[{}]};
 assert.equal(planRelease(seed.candidate,seed.candidate,marker,now,null).status,'empty');
 const first=planRelease(next,seed.candidate,marker,now,null);assert.equal(first.status,'intent');assert.equal(first.marker.attempts,1);
 assert.equal(planRelease(next,next,first.marker,new Date(+now+60000),null).status,'waiting');
 assert.equal(planRelease(next,next,{...first.marker,dailyAttempts:4},new Date(+now+2*3600000),null).status,'waiting');
 assert.equal(allowedHook('https://example.com'),false);assert.equal(allowedHook('https://api.cloudflare.com/client/v4/workers/builds/deploy_hooks/anonymous-fixture-abcdefghijklmnop'),true);
});

test('public HTTP reader bounds retries and logs only fixed diagnostics, not upstream secrets or URLs',async()=>{
 const base='/repos/lazyinvestor1209/sarkarPe',artifact=base+'/contents/automated-notices.json?ref='+'a'.repeat(40);
 const healthy=()=>new Response(JSON.stringify(seed.candidate),{status:200});
 const err=(status,headers={})=>new Response('raw-body-with-secret https://example.test/secret',{status,headers});
 const simulate=responses=>{
  let calls=0;const waits=[];
  return {get calls(){return calls},waits,options:{sleep:async ms=>{waits.push(ms)},fetchImpl:async(url,opts)=>{
   assert.ok(url.startsWith('https://api.github.com'+base));assert.equal(opts.redirect,'error');assert.equal(opts.headers.Authorization,undefined);assert.ok(opts.signal instanceof AbortSignal);
   const value=responses[calls++];if(value instanceof Error)throw value;return value;
  }}};
 };
 for(const status of [403,429]){
  const transient=simulate([err(status,{'retry-after':'1'}),healthy()]);
  assert.deepEqual(await readGitHubPublicJson(artifact,null,true,transient.options),seed.candidate);
  assert.equal(transient.calls,2);assert.deepEqual(transient.waits,[1000]);
  const limited=simulate([err(status,{'retry-after':'300','x-ratelimit-remaining':'0','x-ratelimit-reset':'1798620000'})]);
  await assert.rejects(()=>readGitHubPublicJson(artifact,null,true,limited.options),e=>formatPublicSharFailure(e)==='step=artifact kind=http http='+status+' rate-limited=true retry-after-seconds=300 rate-reset-epoch=1798620000');
  assert.equal(limited.calls,1);assert.deepEqual(limited.waits,[]);
 }
 const forbidden=simulate([err(403)]);await assert.rejects(()=>readGitHubPublicJson(base,null,false,forbidden.options),e=>formatPublicSharFailure(e)==='step=metadata kind=http http=403');assert.equal(forbidden.calls,1);
 const absent=simulate([err(404)]);await assert.rejects(()=>readGitHubPublicJson(base+'/git/ref/heads/shar-public-data',null,false,absent.options),e=>formatPublicSharFailure(e)==='step=ref kind=http http=404');assert.equal(absent.calls,1);
 const noWait=simulate([err(429)]);await assert.rejects(()=>readGitHubPublicJson(artifact,null,true,noWait.options),e=>formatPublicSharFailure(e)==='step=artifact kind=http http=429 rate-limited=true');assert.equal(noWait.calls,1);
 const server=simulate([err(503),healthy()]);assert.deepEqual(await readGitHubPublicJson(artifact,null,true,server.options),seed.candidate);assert.equal(server.calls,2);
 const deferred=simulate([err(503,{'retry-after':'120'})]);await assert.rejects(()=>readGitHubPublicJson(artifact,null,true,deferred.options),e=>formatPublicSharFailure(e)==='step=artifact kind=http http=503 retry-after-seconds=120');assert.equal(deferred.calls,1);
 for(const invalidWait of ['Wed, 01 Jan 2027 12:30:00 GMT','86401']){const explicit=simulate([err(503,{'retry-after':invalidWait})]);await assert.rejects(()=>readGitHubPublicJson(artifact,null,true,explicit.options),e=>formatPublicSharFailure(e)==='step=artifact kind=http http=503');assert.equal(explicit.calls,1);assert.deepEqual(explicit.waits,[]);}
 const timeout=()=>new DOMException('raw timeout URL secret','TimeoutError');
 const recovery=simulate([timeout(),healthy()]);assert.deepEqual(await readGitHubPublicJson(artifact,null,true,recovery.options),seed.candidate);assert.equal(recovery.calls,2);
 const blocked=simulate([timeout(),timeout()]);await assert.rejects(()=>readGitHubPublicJson(artifact,null,true,blocked.options),e=>formatPublicSharFailure(e)==='step=artifact kind=timeout');assert.equal(blocked.calls,2);
 const malformed=simulate([new Response('not JSON secret')]);await assert.rejects(()=>readGitHubPublicJson(artifact,null,true,malformed.options),e=>formatPublicSharFailure(e)==='step=artifact kind=json');assert.equal(malformed.calls,1);
 const large=simulate([new Response('secret',{headers:{'content-length':'2000001'}})]);await assert.rejects(()=>readGitHubPublicJson(artifact,null,true,large.options),e=>formatPublicSharFailure(e)==='step=artifact kind=size');assert.equal(large.calls,1);
 const healthyOnly=simulate([healthy()]);assert.deepEqual(await readGitHubPublicJson(artifact,null,true,healthyOnly.options),seed.candidate);assert.equal(healthyOnly.calls,1);
 const denied=simulate([]);await assert.rejects(()=>readGitHubPublicJson(artifact,'synthetic-secret',true,denied.options),e=>formatPublicSharFailure(e)==='step=context kind=path');await assert.rejects(()=>readGitHubPublicJson(base+'/contents/owner-private.json?ref='+'a'.repeat(40),null,true,denied.options),e=>formatPublicSharFailure(e)==='step=context kind=path');assert.equal(denied.calls,0);
 assert.equal(formatPublicSharFailure(new Error('secret raw error https://example.test')),'step=output kind=unexpected');
});
