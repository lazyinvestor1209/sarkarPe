import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {bootstrapAggregate,emptyUPPSCState,advanceAggregate,renderAggregate,validateAggregateState,aggregateSourceEnabled} from '../src/data/public-aggregate-validator.mjs';
import {emptyAutoArtifact} from '../src/data/auto-notice-validator.mjs';
import {readPublicAggregateData} from '../scripts/public-aggregate-data.mjs';
import {noticeDataStatus} from '../scripts/auto-data-context.mjs';
const registry=JSON.parse(readFileSync(new URL('../src/data/auto-source-registry.json',import.meta.url),'utf8'));
const enabled=()=>{
 const r=structuredClone(registry);r.publicAggregateVersion=1;Object.assign(r.sources.find(s=>s.id==='uppsc-recruitment'),{
 publicSafeReviewed:true,publicationApproved:true,retentionApproved:true,privacyReviewed:true,automationApproved:true,
 permissionReviewedAt:'2026-12-30T00:00:00Z',permissionExpiresAt:'2027-01-28T00:00:00Z'});return r;
};
const now=new Date('2026-12-30T23:35:00Z'),slot='2026-12-31:am';
const failedShar={version:1,sourceId:'sdsc-shar-recruitment',health:{status:'blocked_or_failed'},candidate:emptyAutoArtifact()};
const candidate=()=>JSON.parse(execFileSync('python',['-c','import json;from datetime import datetime,timezone;from ingestion.test_uppsc_public_probe import table;from ingestion.uppsc_public_probe import parse_board;from ingestion.uppsc_notice_candidate import project_snapshot;print(json.dumps(project_snapshot(parse_board(table()),datetime(2026,12,30,22,35,tzinfo=timezone.utc))))'],{encoding:'utf8'}));
const collected=()=>{const review=candidate();return {version:1,sourceId:'uppsc-recruitment',lastCollectionSlot:slot,status:'ok',attemptedAt:review.observedAt,review}};
test('unarmed repository refuses aggregate, no source flags raised',()=>{
 assert.equal(aggregateSourceEnabled(registry),false);
 assert.throws(()=>advanceAggregate({state:bootstrapAggregate(now),shar:failedShar,uppsc:collected(),registry,slot,now}));
});
test('one real-fact fixture release intent, source failure isolated, pending expiry fails closed, verified receipt durable',async()=>{
 const r=enabled(),uppsc=collected(),initial=bootstrapAggregate(now);
 const plan=advanceAggregate({state:initial,shar:failedShar,uppsc,registry:r,slot,now});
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
 const nothing=advanceAggregate({state:verified.state,shar:failedShar,uppsc:failed,registry:r,slot:'2027-01-03:pm',now:later,actual:status,actualCommitBound:true});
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
 const result=advanceAggregate({state:bootstrapAggregate(now),shar:failedShar,uppsc:emptyUPPSCState(),registry:enabled(),slot,now});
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
 const plan=advanceAggregate({state:bootstrapAggregate(now),shar,uppsc,registry:r,slot,now});
 assert.equal(plan.action,'intent');assert.equal(plan.state.marker.attempts,1);
 assert.ok(plan.state.pending.sharObservation);assert.ok(plan.state.pending.uppscReview);
 assert.equal(renderAggregate(plan.state,shar,uppsc,r,now).records.length,2);
 assert.equal(advanceAggregate({state:plan.state,shar,uppsc,registry:r,slot,now}).action,'pending_unconfirmed');
});
