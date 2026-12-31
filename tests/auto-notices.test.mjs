import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {validateAutoArtifact,validatePrivateAutoArtifact,validateReplacement,validateNewPublication,recordDigest,emptyAutoArtifact} from '../src/data/auto-notice-validator.mjs';
const registry=JSON.parse(await fs.readFile(new URL('../src/data/auto-source-registry.json',import.meta.url),'utf8'));
const asIso=d=>d.toISOString().replace(/\.\d{3}Z$/,'Z');
const t0=new Date(),host='fixture.invalid.gov.in';
const reviewed={id:'synthetic-official',mode:'structured-json-v1',appearance:'synthetic',publicationApproved:true,automationApproved:true,privacyReviewed:true,retentionApproved:true,dataClassification:'aggregate-public-notice-v1',host,noticePathPrefix:'/notices/',feed:'https://'+host+'/feed',robots:'https://'+host+'/robots.txt',policy:'https://'+host+'/policy',permissionEvidence:'https://'+host+'/permission',schemaEvidence:'https://'+host+'/schema',permissionReviewedAt:asIso(new Date(+t0-86400000)),permissionExpiresAt:asIso(new Date(+t0+86400000)),allowedFieldsByKind:{job:['title','agency','eligibility','qualification','vacancy','salary','age','fee','syllabus','howToApply','startDate','deadline','deadlineText','cutoffTime','region','educationTags']}};
const approvedFixtureRegistry={version:1,sources:[reviewed]};
test('default artifact is empty and only two exact public source contracts are approved',()=>{
 const approved=registry.sources.filter(x=>x.automationApproved||x.publicationApproved);
 assert.deepEqual(approved.map(x=>x.id),['sdsc-shar-recruitment','uppsc-recruitment']);assert.ok(approved.every(x=>x.publicOnly===true));assert.equal(registry.publicAggregateVersion,1);
 assert.deepEqual(validateAutoArtifact(emptyAutoArtifact(),registry),emptyAutoArtifact());
 assert.match(emptyAutoArtifact().digest,/^[a-f0-9]{64}$/);
});
test('Python entry point and static validator agree; fixture data cannot be consumed on production',async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'sarkarpe-auto-fixture-'));
 try{
  const state=path.join(temp,'state.json'),out=path.join(temp,'out.json');
  const run=spawnSync('python',['-m','ingestion.auto_notices','--fixture','ingestion/fixtures/structured-notice-synthetic.json','--state',state,'--output',out],{encoding:'utf8'});
  assert.equal(run.status,0,run.stderr);
  const fixture=JSON.parse(await fs.readFile(out,'utf8'));
  assert.equal(fixture.mode,'fixture');assert.equal(fixture.records.length,1);
  assert.throws(()=>validateAutoArtifact(fixture,registry));
  assert.throws(()=>validateAutoArtifact({...fixture,mode:'live'},registry));
  const simulated={...fixture,mode:'live'};
  assert.doesNotThrow(()=>validateAutoArtifact(simulated,approvedFixtureRegistry,{stage:'publish'}));
  for(const override of [{privacyReviewed:false},{retentionApproved:false},{publicationApproved:false},{schemaEvidence:'https://evil.invalid/a'},{allowedFieldsByKind:{result:['title','agency','eligibility']}}])assert.throws(()=>validateAutoArtifact(simulated,{version:1,sources:[{...reviewed,...override}]}));
  const expired={version:1,sources:[{...reviewed,automationApproved:false,permissionReviewedAt:asIso(new Date(+t0-2*86400000)),permissionExpiresAt:asIso(new Date(+t0-86400000))}]};
  assert.doesNotThrow(()=>validateAutoArtifact(simulated,expired));
  assert.throws(()=>validateNewPublication(emptyAutoArtifact(),simulated,expired));
  assert.doesNotThrow(()=>validateNewPublication(simulated,simulated,expired));
  const copy=()=>structuredClone(simulated);
  for(const mutate of [
    d=>{d.records[0].notice.vacancy='999 fictional positions'},
    d=>{d.records[0].detail.sections.find(x=>x.field==='salary').value='Invented salary'},
    d=>{d.records[0].notice.summary='Invented unsupported claim'},
    d=>{d.records[0].notice.sourceUrl='https://evil.invalid/notices/test'},
    d=>{d.records[0].notice.deadlineText='Different date'},
    d=>{d.records[0].notice.nextStep='Candidate roll number: 1234567890'},
    d=>{d.records[0].notice.eligibility='Candidate Jane Example, PAN ABCDE1234F selected'},
    d=>{d.records[0].detail.sections[0].locator='Passport A1234567'},
    d=>{d.records[0].notice.nextStep='registration number: CND-42'},
    d=>{d.records[0].notice.sourceUrl='https://fixture.invalid.gov.in/notices/123456789012.pdf'},
    d=>{d.records[0].notice.kind='scorecard'},
    d=>{d.records[0].factDigest='a'.repeat(64)}
  ]){const data=copy();mutate(data);data.digest=recordDigest(data.records);assert.throws(()=>validateAutoArtifact(data,approvedFixtureRegistry))}
  assert.throws(()=>validateReplacement(simulated,emptyAutoArtifact()));
  const next=copy();next.records[0].notice.checkedAt=new Date(Date.parse(next.records[0].notice.checkedAt)+86400000).toISOString().slice(0,10);
  assert.doesNotThrow(()=>validateReplacement(simulated,next));
  next.records[0].notice.title='Changed';assert.throws(()=>validateReplacement(simulated,next));
  const wrong=copy();wrong.records[0].revision=3;wrong.records[0].supersedes='a'.repeat(64);assert.throws(()=>validateReplacement(simulated,wrong));
 }finally{await fs.rm(temp,{recursive:true,force:true})}
});

import {planRelease,allowedHook} from '../scripts/auto-release-planner.mjs';
test('durable hook intent, readback, retry and daily caps',()=>{
 const prev=emptyAutoArtifact(),next={...prev,digest:'a'.repeat(64),records:[{}]},day='2026-12-30';
 const marker={version:1,digest:prev.digest,attempts:0,dailyAttempts:0,day,status:'ready',lastAttemptAt:null};
 let p=planRelease(next,prev,marker,new Date(day+'T00:00:00Z'),null);
 assert.equal(p.status,'intent');assert.equal(p.marker.attempts,1);
 assert.equal(planRelease(next,next,p.marker,new Date(day+'T00:05:00Z'),null).status,'waiting');
 p=planRelease(next,next,p.marker,new Date(day+'T02:00:00Z'),null);assert.equal(p.marker.attempts,2);
 p=planRelease(next,next,p.marker,new Date(day+'T04:00:00Z'),null);assert.equal(p.marker.attempts,3);
 assert.equal(planRelease(next,next,p.marker,new Date(day+'T06:00:00Z'),null).status,'waiting');
 assert.equal(planRelease(next,next,p.marker,new Date(day+'T06:00:00Z'),{version:1,digest:next.digest,count:1}).status,'verified');
 const capped={...p.marker,dailyAttempts:4};
 assert.equal(planRelease({...next,digest:'b'.repeat(64)},next,capped,new Date(day+'T08:00:00Z'),null).status,'waiting');
 assert.equal(planRelease({...next,digest:'b'.repeat(64)},next,capped,new Date('2026-12-31T00:00:00Z'),null).status,'intent');
 assert.equal(allowedHook('https://evil.invalid/'),false);
 assert.equal(allowedHook('https://api.cloudflare.com/client/v4/workers/builds/deploy_hooks/synthetic-00000000000000000?token=x'),false);
});

import {canReadPrivateNoticeData} from '../scripts/auto-data-context.mjs';
test('private reader never reads on previews, local or unrecognized builds',()=>{
 const live={NOTICE_DATA_ENABLED:'true',WORKERS_CI:'1',WORKERS_CI_BRANCH:'main'};
 assert.equal(canReadPrivateNoticeData(live),true);
 for(const env of [{},{NOTICE_DATA_ENABLED:'true'},{...live,WORKERS_CI_BRANCH:'feature/test'},{...live,WORKERS_CI_BRANCH:'refs/heads/main'},{...live,WORKERS_CI:'0'},{...live,NOTICE_DATA_ENABLED:'false'}])assert.equal(canReadPrivateNoticeData(env),false);
});

test('exact SHAR parser facts cross the independent static validator; fixture never publishes',async()=>{
 const script=`import json,datetime as dt
from ingestion import auto_notices as a
from ingestion.test_shar_html import NOW,spec,html,transport
st=a.blank_state("fixture")
a.poll_source(st,spec(),NOW,transport(html()),interval=30,public_only=True)
first=a.export_state(st)
a.poll_source(st,spec(),NOW+dt.timedelta(days=2),transport(html(closed=True)),interval=30,public_only=True)
print(json.dumps([first,a.export_state(st)]))`;
 const run=spawnSync('python',['-c',script],{encoding:'utf8'});
 assert.equal(run.status,0,run.stderr);
 const [before,after]=JSON.parse(run.stdout);
 assert.equal(before.records.length,1);assert.equal(after.records.length,1);
 const base=registry.sources.find(s=>s.id==='sdsc-shar-recruitment');
 const testRegistry={version:1,sources:[{...base,automationApproved:true,publicationApproved:true,privacyReviewed:true,retentionApproved:true}]};
 assert.throws(()=>validateAutoArtifact(before,testRegistry));
 const options={now:new Date('2027-01-02T12:30:00Z'),today:'2027-01-02'};
 const old={...before,mode:'live'},next={...after,mode:'live'};
 assert.doesNotThrow(()=>validateAutoArtifact(old,testRegistry,options));assert.doesNotThrow(()=>validateAutoArtifact(next,testRegistry,options));
 assert.doesNotThrow(()=>validateAutoArtifact(old,registry,options));
  assert.throws(()=>validatePrivateAutoArtifact(old,registry,options));
  assert.throws(()=>validatePrivateAutoArtifact(next,registry,options));
  const temp=await fs.mkdtemp(path.join(os.tmpdir(),'sarkarpe-private-shar-guard-'));
  try{
   const candidate=path.join(temp,'candidate.json'),published=path.join(temp,'published.json'),marker=path.join(temp,'release.json');
   await fs.writeFile(candidate,JSON.stringify(old));const empty=JSON.stringify(emptyAutoArtifact());await fs.writeFile(published,empty);
   // Simulate private release gate, but the exact public-only record must be rejected before any readback or output write.
   const denied=spawnSync('node',['scripts/prepare-auto-publication.mjs',candidate,published,marker],{encoding:'utf8',env:{...process.env,NOTICE_AUTO_RELEASE_ARMED:'true'}});
   assert.notEqual(denied.status,0);assert.match(denied.stderr,/Public-only source forbidden/);assert.equal(await fs.readFile(published,'utf8'),empty);
  }finally{await fs.rm(temp,{recursive:true,force:true})}
 assert.equal(next.records[0].notice.timing,'closed');assert.doesNotThrow(()=>validateReplacement(old,next));
 for(const change of [
  r=>{r.notice.sourceUrl='https://apps.shar.gov.in/Recruitment/css/images/Advt08_2026.pdf'},
  r=>{r.notice.vacancy='19 invented vacancies'},
  r=>{r.detail.sections[0].locator='unverified field'},
 ]){const invalid=structuredClone(next);change(invalid.records[0]);invalid.digest=recordDigest(invalid.records);assert.throws(()=>validateAutoArtifact(invalid,testRegistry,options))}
});
