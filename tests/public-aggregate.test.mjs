import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {bootstrapAggregate,emptyUPPSCState,advanceAggregate,renderAggregate,validateAggregateState,aggregateSourceEnabled,bindAggregateReadback} from '../src/data/public-aggregate-validator.mjs';
import {emptyAutoArtifact,recordDigest} from '../src/data/auto-notice-validator.mjs';
import {readPublicAggregateData} from '../scripts/public-aggregate-data.mjs';
import {noticeDataStatus} from '../scripts/auto-data-context.mjs';
const registry=JSON.parse(readFileSync(new URL('../src/data/auto-source-registry.json',import.meta.url),'utf8'));
const enabled=()=>{
 const r=structuredClone(registry);r.publicAggregateVersion=1;Object.assign(r.sources.find(s=>s.id==='uppsc-recruitment'),{
 publicSafeReviewed:true,publicationApproved:true,retentionApproved:true,privacyReviewed:true,automationApproved:true,
 permissionReviewedAt:'2026-12-30T00:00:00Z',permissionExpiresAt:'2027-01-28T00:00:00Z'});return r;
};
const now=new Date('2026-12-30T23:35:00Z'),slot='2026-12-31:am';
const baseline={version:1,mode:'public-aggregate',digest:emptyAutoArtifact().digest,count:0,sourceCommit:'c'.repeat(40)};
const failedShar={version:1,sourceId:'sdsc-shar-recruitment',health:{status:'blocked_or_failed'},candidate:emptyAutoArtifact()};
const candidate=()=>JSON.parse(execFileSync('python',['-c','import json;from datetime import datetime,timezone;from ingestion.test_uppsc_public_probe import table;from ingestion.uppsc_public_probe import parse_board;from ingestion.uppsc_notice_candidate import project_snapshot;print(json.dumps(project_snapshot(parse_board(table()),datetime(2026,12,30,22,35,tzinfo=timezone.utc))))'],{encoding:'utf8'}));
const collected=()=>{const review=candidate();return {version:1,sourceId:'uppsc-recruitment',lastCollectionSlot:slot,status:'ok',attemptedAt:review.observedAt,review}};
test('reviewed aggregate registry is exact; explicit refusal and disabled fixture remain fail closed',()=>{
 assert.equal(aggregateSourceEnabled(registry),true);
 const disabled=structuredClone(registry);Object.assign(disabled.sources.find(x=>x.id==='uppsc-recruitment'),{publicSafeReviewed:false,publicationApproved:false,automationApproved:false,retentionApproved:false,privacyReviewed:false});
 assert.equal(aggregateSourceEnabled(disabled),false);
 assert.throws(()=>advanceAggregate({state:bootstrapAggregate(now),shar:failedShar,uppsc:collected(),registry:disabled,slot,now}));
});
test('one real-fact fixture release intent, source failure isolated, pending expiry fails closed, verified receipt durable',async()=>{
 const r=enabled(),uppsc=collected(),initial=bootstrapAggregate(now);
 const plan=advanceAggregate({state:initial,shar:failedShar,uppsc,registry:r,slot,now,actual:baseline,actualVerifiedBound:true});
 assert.equal(plan.action,'intent');assert.equal(plan.state.marker.attempts,1);
 const doc=renderAggregate(plan.state,failedShar,uppsc,r,now);
 assert.equal(doc.records.length,1);
 assert.equal(advanceAggregate({state:plan.state,shar:failedShar,uppsc,registry:r,slot,now}).action,'pending_unconfirmed');
 assert.throws(()=>renderAggregate(plan.state,failedShar,uppsc,r,new Date('2026-12-31T02:00:00Z')));
 const status=noticeDataStatus(doc,'public-aggregate','a'.repeat(40));
 assert.equal(advanceAggregate({state:plan.state,shar:failedShar,uppsc,registry:r,slot,now,actual:status,actualCommitBound:false}).action,'pending_unconfirmed');
 const verified=advanceAggregate({state:plan.state,shar:failedShar,uppsc,registry:r,slot,now,actual:status,actualCommitBound:true});
 assert.equal(verified.action,'verified');assert.equal(verified.state.pending,null);
 const later=new Date('2027-01-03T12:00:00Z'),failed={...uppsc,lastCollectionSlot:'2027-01-03:pm',attemptedAt:'2027-01-03T11:35:00Z',status:'blocked_or_failed'};
 const retained=renderAggregate(verified.state,failedShar,failed,r,later);
 assert.equal(retained.digest,doc.digest);
 const nothing=advanceAggregate({state:verified.state,shar:failedShar,uppsc:failed,registry:r,slot:'2027-01-03:pm',now:later,actual:status,actualVerifiedBound:true});
 assert.equal(nothing.action,'unchanged');assert.equal(renderAggregate(nothing.state,failedShar,failed,r,later).digest,doc.digest);
 const tampered=structuredClone(verified.state);tampered.receipt.digest='0'.repeat(64);
 assert.throws(()=>validateAggregateState(tampered,r,later));
 const revoked=enabled();revoked.sources.find(x=>x.id==='uppsc-recruitment').publicationApproved=false;
 assert.throws(()=>renderAggregate(verified.state,failedShar,failed,revoked,later));
 const root='/repos/lazyinvestor1209/sarkarPe',sha='b'.repeat(40),responses=new Map([[root,{id:1516419686,private:false,default_branch:'main',full_name:'lazyinvestor1209/sarkarPe'}],[root+'/git/ref/heads/shar-public-data',{ref:'refs/heads/shar-public-data',object:{type:'commit',sha}}],...Object.entries({'aggregate-release.json':verified.state,'public-shar-state.json':failedShar,'uppsc-state.json':failed}).map(([p,v])=>[root+'/contents/'+p+'?ref='+sha,v])]);
 const read=await readPublicAggregateData(async(path,token)=>{assert.equal(token,null);assert.ok(responses.has(path));return responses.get(path)},r,{now:later});
 assert.equal(read.doc.digest,doc.digest);assert.equal(read.sourceCommit,sha);
});
test('both unavailable, no new facts, zero intent',()=>{
 const result=advanceAggregate({state:bootstrapAggregate(now),shar:failedShar,uppsc:emptyUPPSCState(),registry:enabled(),slot,now,actual:baseline,actualVerifiedBound:true});
 assert.equal(result.action,'unchanged');assert.equal(result.state.marker.attempts,0);
});

import {readGitHubPublicJson} from '../scripts/public-shar-http.mjs';
test('public HTTP reader accepts only two exact additional immutable paths',async()=>{
 const prefix='/repos/lazyinvestor1209/sarkarPe/contents/',ref='?ref='+'a'.repeat(40);let calls=0;
 const fetchImpl=async()=>{calls++;return new Response('{}',{status:200})};
 for(const path of ['aggregate-release.json','uppsc-state.json'])assert.deepEqual(await readGitHubPublicJson(prefix+path+ref,null,true,{fetchImpl}),{});
 for(const path of ['aggregate-release.json?ref=main','uppsc-state.json?ref=main','uppsc-other.json'+ref])await assert.rejects(readGitHubPublicJson(prefix+path,null,true,{fetchImpl}));
 assert.equal(calls,2);
});

test('two distinct changed source partitions request one aggregate intent, not two',()=>{
 const r=enabled(),uppsc=collected();
 const shar=JSON.parse(execFileSync('python',['-c',`import json,datetime as dt
from ingestion import public_shar as p,auto_notices as a
from ingestion.test_public_shar import approved,html,transport
state,_=p.poll(p.empty(),approved(),dt.datetime(2026,12,30,22,35,tzinfo=a.UTC),transport(html()))
state["health"]["last_collection_slot"]="2026-12-31:am"
print(json.dumps(state))`],{encoding:'utf8'}));
 const plan=advanceAggregate({state:bootstrapAggregate(now),shar,uppsc,registry:r,slot,now,actual:baseline,actualVerifiedBound:true});
 assert.equal(plan.action,'intent');assert.equal(plan.state.marker.attempts,1);
 assert.ok(plan.state.pending.sharObservation);assert.ok(plan.state.pending.uppscReview);
 assert.equal(renderAggregate(plan.state,shar,uppsc,r,now).records.length,2);
 const tampered=structuredClone(shar);const row=tampered.candidate.records[0];row.notice.checkedAt='2026-12-30';row.detail.reviewedAt='2026-12-30';tampered.candidate.digest=recordDigest(tampered.candidate.records);
 assert.equal(row.factDigest,shar.candidate.records[0].factDigest);assert.notEqual(recordDigest(row),recordDigest(shar.candidate.records[0]));
 assert.throws(()=>renderAggregate(plan.state,tampered,uppsc,r,now));
 assert.equal(advanceAggregate({state:plan.state,shar,uppsc,registry:r,slot,now}).action,'pending_unconfirmed');
});

test('prior public manifest binding, wrong mode or missing commit never creates or retries intent',()=>{
 const r=enabled(),uppsc=collected(),initial=bootstrapAggregate(now),args={state:initial,shar:failedShar,uppsc,registry:r,slot,now};
 for(const bad of [null,{...baseline,mode:'public-shar'},{...baseline,mode:'disabled'},{...baseline,sourceCommit:undefined},{...baseline,version:2},{...baseline,sourceCommit:'x'.repeat(40)}]){
  assert.equal(advanceAggregate({...args,actual:bad,actualVerifiedBound:true}).action,'verified_readback_unavailable');
 }
 assert.equal(advanceAggregate({...args,actual:baseline}).action,'verified_readback_unavailable');
 assert.equal(advanceAggregate({...args,actual:{...baseline,mode:'public-shar'},legacyBootstrapBound:true}).action,'intent');
 const first=advanceAggregate({...args,actual:baseline,actualVerifiedBound:true});
 const pm=new Date('2026-12-31T11:40:00Z'),pmSlot='2026-12-31:pm';
 const review={...uppsc.review,observedAt:'2026-12-31T11:35:00Z'};
 const newState={...uppsc,lastCollectionSlot:pmSlot,attemptedAt:review.observedAt,review};
 const retry={...args,state:first.state,uppsc:newState,slot:pmSlot,now:pm};
 for(const bad of [null,{...baseline,mode:'public-shar'},{...baseline,sourceCommit:undefined},{...baseline,version:2}]){
  assert.equal(advanceAggregate({...retry,actual:bad,actualVerifiedBound:true,legacyBootstrapBound:true}).action,'pending_unconfirmed');
 }
 assert.equal(advanceAggregate({...retry,actual:baseline}).action,'pending_unconfirmed');
 assert.equal(advanceAggregate({...retry,actual:baseline,actualVerifiedBound:true}).action,'intent');
});
test('pending UPPSC whole-record changed checked date cannot retry',()=>{
 const r=enabled(),uppsc=collected(),first=advanceAggregate({state:bootstrapAggregate(now),shar:failedShar,uppsc,registry:r,slot,now,actual:baseline,actualVerifiedBound:true});
 const tomorrow=new Date('2026-12-31T23:35:00Z'),nextSlot='2027-01-01:am';
 const d=JSON.parse(execFileSync('python',['-c','import json;from datetime import datetime,timezone;from ingestion.test_uppsc_public_probe import table;from ingestion.uppsc_public_probe import parse_board;from ingestion.uppsc_notice_candidate import project_snapshot;print(json.dumps(project_snapshot(parse_board(table()),datetime(2026,12,31,22,35,tzinfo=timezone.utc))))'],{encoding:'utf8'}));
 const next={...uppsc,lastCollectionSlot:nextSlot,attemptedAt:d.observedAt,review:d};
 assert.equal(advanceAggregate({state:first.state,shar:failedShar,uppsc:next,registry:r,slot:nextSlot,now:tomorrow,actual:baseline,actualVerifiedBound:true}).action,'pending_source_changed');
 const changed=JSON.parse(JSON.stringify(first.state)),row=changed.pending.partitions.uppsc.records[0],factDigest=row.factDigest;
 row.notice.checkedAt='2026-12-30';row.detail.reviewedAt='2026-12-30';
 changed.pending.partitions.uppsc.digest=recordDigest(changed.pending.partitions.uppsc.records);changed.marker.digest=changed.pending.partitions.uppsc.digest;
 assert.equal(row.factDigest,factDigest);assert.notEqual(recordDigest(row),recordDigest(first.state.pending.partitions.uppsc.records[0]));
 assert.throws(()=>validateAggregateState(changed,r,tomorrow),/Unbound UPPSC pending observation/);
});

test('immutable prior aggregate manifest must bind the exact receipt or prior verified partition',()=>{
 const r=enabled(),uppsc=collected(),initial=bootstrapAggregate(now);
 assert.deepEqual(bindAggregateReadback(initial,initial,baseline,r,now),{actualCommitBound:false,actualVerifiedBound:true});
 const pending=advanceAggregate({state:initial,shar:failedShar,uppsc,registry:r,slot,now,actual:baseline,actualVerifiedBound:true}).state;
 const doc=renderAggregate(pending,failedShar,uppsc,r,now);
 const status=noticeDataStatus(doc,'public-aggregate','a'.repeat(40));
 assert.deepEqual(bindAggregateReadback(pending,pending,status,r,now),{actualCommitBound:true,actualVerifiedBound:false});
 assert.deepEqual(bindAggregateReadback(pending,initial,status,r,now),{actualCommitBound:false,actualVerifiedBound:false});
 const corrupted=structuredClone(pending);corrupted.pending.uppscReview.candidate.records[0].notice.checkedAt='2027-01-01';
 assert.throws(()=>bindAggregateReadback(pending,corrupted,status,r,now));
 for(const bad of [{...status,mode:'public-shar'},{...status,sourceCommit:undefined},{...status,version:2}]){
  assert.deepEqual(bindAggregateReadback(pending,pending,bad,r,now),{actualCommitBound:false,actualVerifiedBound:false});
 }
});

test('empty first legacy readback stays eligible for next real changed source, no hook churn or same-slot retry',()=>{
 const r=enabled(),legacy={...baseline,mode:'public-shar'},initial=bootstrapAggregate(now);
 const args={state:initial,shar:failedShar,uppsc:emptyUPPSCState(),registry:r,slot,now,actual:legacy,legacyBootstrapBound:true};
 const empty=advanceAggregate(args);
 assert.equal(empty.action,'unchanged');assert.equal(empty.state.lastReleaseSlot,null);assert.equal(empty.state.marker.attempts,0);
 assert.deepEqual(advanceAggregate({...args,state:empty.state}),empty);
 const pm=new Date('2026-12-31T11:40:00Z'),pmSlot='2026-12-31:pm';
 const review={...candidate(),observedAt:'2026-12-31T11:35:00Z'};
 const newSource={version:1,sourceId:'uppsc-recruitment',lastCollectionSlot:pmSlot,status:'ok',attemptedAt:review.observedAt,review};
 const next=advanceAggregate({...args,state:empty.state,uppsc:newSource,now:pm,slot:pmSlot});
 assert.equal(next.action,'intent');assert.equal(next.state.lastReleaseSlot,pmSlot);assert.equal(next.state.marker.attempts,1);
 const duplicate=advanceAggregate({...args,state:next.state,uppsc:newSource,now:pm,slot:pmSlot});
 assert.equal(duplicate.action,'pending_unconfirmed');assert.equal(duplicate.state.marker.attempts,1);
});
