import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {validateAutoArtifact,validateReplacement,recordDigest,emptyAutoArtifact} from '../src/data/auto-notice-validator.mjs';
const registry=JSON.parse(await fs.readFile(new URL('../src/data/auto-source-registry.json',import.meta.url),'utf8'));
const approvedFixtureRegistry={version:1,sources:[{id:'synthetic-official',mode:'structured-json-v1',publicationApproved:true,host:'fixture.invalid',noticePathPrefix:'/notices/'}]};
test('default artifact is empty and no production source is enabled',()=>{
 assert.equal(registry.sources.filter(x=>x.automationApproved||x.publicationApproved).length,0);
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
  assert.doesNotThrow(()=>validateAutoArtifact(simulated,approvedFixtureRegistry));
  const copy=()=>structuredClone(simulated);
  for(const mutate of [
    d=>{d.records[0].notice.vacancy='999 fictional positions'},
    d=>{d.records[0].detail.sections.find(x=>x.field==='salary').value='Invented salary'},
    d=>{d.records[0].notice.summary='Invented unsupported claim'},
    d=>{d.records[0].notice.sourceUrl='https://evil.invalid/notices/test'},
    d=>{d.records[0].notice.deadlineText='Different date'},
    d=>{d.records[0].notice.nextStep='Candidate roll number: 1234567890'},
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
