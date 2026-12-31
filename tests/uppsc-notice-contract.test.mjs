import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {verifyUPPSCReview} from '../src/data/uppsc-notice-contract.mjs';
import {recordDigest,validateAutoArtifact} from '../src/data/auto-notice-validator.mjs';
const realFixture=()=>JSON.parse(execFileSync('python',['-c','import json;from ingestion.test_uppsc_notice_candidate import fixture;print(json.dumps(fixture()))'],{encoding:'utf8'}));
const rehash=doc=>{doc.candidate.digest=recordDigest(doc.candidate.records);return doc};
test('Python projection independently verified as review-only; live validator rejects candidate mode',()=>{
 const doc=realFixture();
 assert.equal(verifyUPPSCReview(doc),doc);
 assert.equal(doc.candidate.records[0].notice.id,'auto-15ddbc0be8f4ccc912cd45f4');
 assert.equal(doc.observations[0].sourceFingerprint,'157bb5177a8272c32535d0ab8ee21ef963cc0d1b733cbd12b84288164ff264e9');
 assert.equal(recordDigest(doc.candidate.records),doc.candidate.digest);
 assert.throws(()=>validateAutoArtifact(doc.candidate,{version:1,sources:[]}));
});
test('external or false deep locator, unsupported facts, and source fingerprint mismatch fail even with artifact rehash',()=>{
 for(const mutate of [
  d=>{d.candidate.records[0].notice.sourceUrl='https://uppsc.up.nic.in/OuterPages/View_Advertisement.aspx?ID=406&flag=E'},
  d=>{d.candidate.records[0].notice.salary='100000'},
  d=>{d.candidate.records[0].notice.eligibility='All are eligible'},
  d=>{d.candidate.records[0].detail.sections[0].locator='Wrong row'},
  d=>{d.observations[0].sourceFingerprint='0'.repeat(64)},
  d=>{d.candidate.records[0].notice.deadline='2027-01-08'},
  d=>{d.candidate.records[0].notice.nextStep='Apply via unofficial link'},
  d=>{d.candidate.mode='live'},
  d=>{d.observedAt='2027-01-03T03:58:15Z'},
  d=>{d.candidate.records[0].notice.checkedAt='2026-12-30'},
  d=>{d.candidate.records[0].recordPrivateCandidate='synthetic-only'}
 ]){
  const doc=realFixture();mutate(doc);assert.throws(()=>verifyUPPSCReview(rehash(doc)));
 }
});

import {emptyAutoArtifact} from '../src/data/auto-notice-validator.mjs';
import {stageUPPSCRelease,readPublicUPPSCData,combineReviewedPublicNotices} from '../scripts/public-uppsc-release.mjs';
import {readFileSync} from 'node:fs';
const approvedFixtureRegistry=()=>{
 const registry=JSON.parse(readFileSync(new URL('../src/data/auto-source-registry.json',import.meta.url),'utf8'));
 const source=registry.sources.find(x=>x.id==='uppsc-recruitment');
 Object.assign(source,{publicSafeReviewed:true,publicationApproved:true,automationApproved:true,retentionApproved:true,privacyReviewed:true,permissionReviewedAt:'2026-12-30T00:00:00Z',permissionExpiresAt:'2027-01-28T00:00:00Z'});
 return registry;
};
test('typed initial release, pinned read, empty repeat and aggregate fail closed',async()=>{
 const doc=JSON.parse(execFileSync('python',['-c','import json;from datetime import datetime,timezone;from ingestion.test_uppsc_public_probe import table;from ingestion.uppsc_public_probe import parse_board;from ingestion.uppsc_notice_candidate import project_snapshot;print(json.dumps(project_snapshot(parse_board(table()),datetime(2026,12,30,22,35,tzinfo=timezone.utc))))'],{encoding:'utf8'}));
 const now=new Date('2026-12-30T23:35:00Z'),slot='2026-12-31:am',registry=approvedFixtureRegistry();
 const staged=stageUPPSCRelease(doc,emptyAutoArtifact(),registry,now,slot);
 assert.equal(staged.changed,true);assert.equal(staged.doc.records.length,1);
 assert.equal(stageUPPSCRelease(doc,staged.doc,registry,now,slot).changed,false);
 const sha='1'.repeat(40),root='/repos/lazyinvestor1209/sarkarPe';
 const replies=new Map([[root,{id:1516419686,private:false,default_branch:'main',full_name:'lazyinvestor1209/sarkarPe'}],[root+'/git/ref/heads/uppsc-public-data',{ref:'refs/heads/uppsc-public-data',object:{type:'commit',sha}}],...Object.entries({'automated-notices.json':staged.doc,'review.json':doc,'release.json':staged.marker}).map(([p,v])=>[root+'/contents/'+p+'?ref='+sha,v])]);
 const read=await readPublicUPPSCData(async(path,token)=>{assert.equal(token,null);assert.ok(replies.has(path));return replies.get(path)},registry,{now});
 assert.equal(read.sourceCommit,sha);assert.equal(combineReviewedPublicNotices(emptyAutoArtifact(),read.doc,registry,[],now).digest,staged.doc.digest);
 assert.throws(()=>combineReviewedPublicNotices(emptyAutoArtifact(),read.doc,registry,['uttar pradesh public service commission|a-6/e-1/2026|job'],now));
 assert.throws(()=>stageUPPSCRelease(doc,emptyAutoArtifact(),registry,new Date('2026-12-31T01:00:00Z'),slot));
 const disabled=JSON.parse(readFileSync(new URL('../src/data/auto-source-registry.json',import.meta.url),'utf8'));
 Object.assign(disabled.sources.find(x=>x.id==='uppsc-recruitment'),{publicSafeReviewed:false,publicationApproved:false,automationApproved:false,retentionApproved:false,privacyReviewed:false});
 assert.throws(()=>stageUPPSCRelease(doc,emptyAutoArtifact(),disabled,now,slot));
});
