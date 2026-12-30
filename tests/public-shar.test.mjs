import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {recordDigest,validatePrivateAutoArtifact} from '../src/data/auto-notice-validator.mjs';
import {validatePublicSharArtifact,validatePublicSharState,validatePublicSharChange,selectPublicSharRecords,validatePublicSharMarker,pendingPublicSharMatches,SHAR_PUBLIC_ID} from '../src/data/public-shar-validator.mjs';
import {canReadPrivateNoticeData,canReadPublicSharData,noticeDataStatus} from '../scripts/auto-data-context.mjs';
import {readPublicSharData} from '../scripts/public-shar-data.mjs';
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
 const run=spawnSync('python',['-m','ingestion.public_shar','--state','nonexistent-state','--output','nonexistent-output'],{env,encoding:'utf8'});assert.notEqual(run.status,0);assert.match(run.stderr,/Public SHAR poll blocked/);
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
 await assert.rejects(()=>readPublicSharData(async()=>({...repo,private:true}),registry));
 await assert.rejects(()=>readPublicSharData(async(path)=>path.endsWith('sarkarPe')?repo:{...ref,ref:'refs/heads/notice-ingestion-state'},registry));
});
test('existing capped release planner and hook allowlist retained for public state',()=>{
 const day='2027-01-02',now=new Date(day+'T12:30:00Z'),next={...seed.candidate,digest:'b'.repeat(64),records:[{}]};
 assert.equal(planRelease(seed.candidate,seed.candidate,marker,now,null).status,'empty');
 const first=planRelease(next,seed.candidate,marker,now,null);assert.equal(first.status,'intent');assert.equal(first.marker.attempts,1);
 assert.equal(planRelease(next,next,first.marker,new Date(+now+60000),null).status,'waiting');
 assert.equal(planRelease(next,next,{...first.marker,dailyAttempts:4},new Date(+now+2*3600000),null).status,'waiting');
 assert.equal(allowedHook('https://example.com'),false);assert.equal(allowedHook('https://api.cloudflare.com/client/v4/workers/builds/deploy_hooks/anonymous-fixture-abcdefghijklmnop'),true);
});
