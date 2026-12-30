import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {recordDigest} from '../src/data/auto-notice-validator.mjs';
import {validatePublicSharArtifact,validatePublicSharState,validatePublicSharChange,selectPublicSharRecords,SHAR_PUBLIC_ID} from '../src/data/public-shar-validator.mjs';
import {canReadPrivateNoticeData,canReadPublicSharData} from '../scripts/auto-data-context.mjs';
import {readPublicSharData} from '../scripts/public-shar-data.mjs';
import {planRelease,allowedHook} from '../scripts/auto-release-planner.mjs';
const registry=JSON.parse(await fs.readFile(new URL('../src/data/auto-source-registry.json',import.meta.url),'utf8'));
const approved=structuredClone(registry);Object.assign(approved.sources.find(s=>s.id===SHAR_PUBLIC_ID),{publicSafeReviewed:true,automationApproved:true,publicationApproved:true,privacyReviewed:true,retentionApproved:true});
const seed=JSON.parse(await fs.readFile(new URL('../ingestion/bootstrap-shar-public-data/public-shar-state.json',import.meta.url),'utf8'));
const marker=JSON.parse(await fs.readFile(new URL('../ingestion/bootstrap-shar-public-data/release.json',import.meta.url),'utf8'));
const opts={now:new Date('2027-01-02T12:30:00Z'),today:'2027-01-02'};
test('disabled default seeds are public, empty and only exact fields',()=>{
 assert.equal(registry.sources.find(s=>s.id===SHAR_PUBLIC_ID).publicSafeReviewed,false);
 assert.deepEqual(validatePublicSharState(seed,registry,opts),seed);
 for(const bad of [{...seed,owner_queue:{}},{...seed,health:{status:'ok',etag:'opaque'}},{...seed,health:{status:'ok',last_observation:'arbitrary text'}},{...seed,health:{status:'ok',failures:33}}])assert.throws(()=>validatePublicSharState(bad,registry,opts));
});
test('actual Python public poll and independent Node check agree, no first closed publication',()=>{
 const py=spawnSync('python',['-c',`import json,datetime as dt
from ingestion import public_shar as p,auto_notices as a
from ingestion.test_public_shar import NOW,approved,html,transport
one,_=p.poll(p.empty(),approved(),NOW,transport(html()))
two,_=p.poll(one,approved(),NOW+dt.timedelta(days=2),transport(html(closed=True)))
baseline,_=p.poll(p.empty(),approved(),NOW+dt.timedelta(days=2),transport(html(closed=True)))
print(json.dumps([one,two,baseline]))`],{encoding:'utf8'});
 assert.equal(py.status,0,py.stderr);
 const [one,two,baseline]=JSON.parse(py.stdout);
 assert.equal(baseline.candidate.records.length,0);assert.equal(baseline.health.last_observation,'historical_closed_ignored');
 assert.doesNotThrow(()=>validatePublicSharState(one,approved,opts));assert.doesNotThrow(()=>validatePublicSharState(two,approved,opts));
 assert.throws(()=>validatePublicSharState(one,registry,opts));assert.doesNotThrow(()=>validatePublicSharChange(seed.candidate,one.candidate,approved,opts));
 assert.doesNotThrow(()=>validatePublicSharChange(one.candidate,two.candidate,approved,opts));assert.throws(()=>validatePublicSharChange(seed.candidate,two.candidate,approved,opts));
 assert.equal(selectPublicSharRecords(two.candidate,seed.candidate,'2027-01-02').length,0);
 assert.equal(selectPublicSharRecords(one.candidate,seed.candidate,'2027-01-02').length,0);
 assert.equal(selectPublicSharRecords(one.candidate,seed.candidate,'2026-12-30').length,1);
 assert.equal(selectPublicSharRecords(two.candidate,one.candidate,'2027-01-02').length,1);
 for(const edit of [r=>r.sourceId='pib',r=>r.notice.vacancy='invented',r=>r.detail.sections[0].locator='unreviewed',r=>r.notice.nextStep='candidate name: John Doe']){const doc=structuredClone(two.candidate);edit(doc.records[0]);doc.digest=recordDigest(doc.records);assert.throws(()=>validatePublicSharArtifact(doc,approved,opts))}
});
test('public reader only exact main production config, exact repo/ref and no credential',async()=>{
 const live={WORKERS_CI:'1',WORKERS_CI_BRANCH:'main',NOTICE_PUBLIC_SHAR_DATA_ENABLED:'true'};
 assert.equal(canReadPublicSharData(live),true);assert.equal(canReadPrivateNoticeData(live),false);
 for(const env of [{},{NOTICE_PUBLIC_SHAR_DATA_ENABLED:'true'},{...live,WORKERS_CI_BRANCH:'preview'},{...live,WORKERS_CI_BRANCH:'refs/heads/main'},{...live,WORKERS_CI:'0'}])assert.equal(canReadPublicSharData(env),false);
 const repo={id:1516419686,full_name:'lazyinvestor1209/sarkarPe',private:false,default_branch:'main'},sha='a'.repeat(40),ref={ref:'refs/heads/shar-public-data',object:{type:'commit',sha}},calls=[];
 const transport=async(path,token,raw=false)=>{calls.push([path,token,raw]);if(path.endsWith('sarkarPe'))return repo;if(path.includes('/git/ref/'))return ref;assert.equal(path,'/repos/lazyinvestor1209/sarkarPe/contents/automated-notices.json?ref='+sha);assert.equal(raw,true);return seed.candidate};
 const result=await readPublicSharData(transport,registry);assert.equal(result.sourceCommit,sha);assert.equal(calls.length,3);assert.ok(calls.every(c=>c[1]===null));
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
