import test from 'node:test';
import assert from 'node:assert/strict';
import {actionNotices} from '../src/data/action-notices.ts';
import {actionDetails,actionDetailEntries,actionDetailFor,actionDetailHref,validateActionDetails,actionDetailSourceStamp} from '../src/data/action-details.ts';
import {indexableRoute,PUBLIC_ROUTES,responseHeaderText} from '../src/lib/index-policy.mjs';
const byId=id=>actionNotices.find(n=>n.id===id);
test('only manually reviewed original details generate exact routes; details stay noindex',()=>{
 const entries=actionDetailEntries(actionNotices);assert.equal(entries.length,7);
 assert.doesNotThrow(()=>validateActionDetails(actionDetails));
 const live={SITE_INDEXABLE:'true',WORKERS_CI:'1',WORKERS_CI_BRANCH:'main'};
 for(const {notice,detail} of entries){assert.equal(actionDetailFor(notice),detail);const route=actionDetailHref(notice);assert.equal(route,'/updates/'+notice.id+'/');assert.ok(!PUBLIC_ROUTES.includes(route));assert.equal(indexableRoute(route,live),false);assert.doesNotMatch(responseHeaderText('/*\n  X-Test: yes\n',live),new RegExp('/updates/'+notice.id+'/')); }
 const [first]=entries,id=first.notice.id;
 assert.equal(actionDetailHref({...first.notice,id:'missing'}),undefined);assert.equal(actionDetailFor({...first.notice,id:'__proto__'}),undefined);
 for(const bad of [{...first.detail,facts:[]},{...first.detail,context:'short'},{...first.detail,checklist:['upload your passport to https://example.com/','duplicate','duplicate']},{...first.detail,detailReviewedAt:'2026-02-30'}])assert.throws(()=>validateActionDetails({[id]:bad}));
 assert.throws(()=>validateActionDetails({missing:first.detail}));
});
test('routine source rechecks do not invalidate details; substantive edits suppress exact stale routes and links',()=>{
 const n=byId('upsc-16-2026'),original=actionDetailFor(n),reviewed=original.detailReviewedAt;
 const refreshed={...n,checkedAt:'2027-01-01'};
 assert.equal(actionDetailSourceStamp(refreshed),actionDetailSourceStamp(n));assert.equal(actionDetailFor(refreshed),original);assert.equal(original.detailReviewedAt,reviewed);
 assert.equal(actionDetailFor({...n,checkedAt:'2026-12-29'}),undefined);
 for(const delta of [{deadline:'2027-02-05'},{cutoffTime:'18:30'},{sourceUrl:'https://www.upsc.gov.in/'},{eligibility:'Changed'},{fee:'Changed'},{summary:'Changed'},{title:'Changed'},{windowLabel:'Changed'},{vacancy:'Changed'}]){
  const changed={...refreshed,...delta};assert.notEqual(actionDetailSourceStamp(changed),actionDetailSourceStamp(n));assert.equal(actionDetailFor(changed),undefined);assert.equal(actionDetailHref(changed),undefined);
  const entries=actionDetailEntries(actionNotices.map(x=>x.id===n.id?changed:x));assert.equal(entries.length,6);assert.ok(!entries.some(x=>x.notice.id===n.id));
 }
 const remaining=actionDetailEntries(actionNotices.filter(x=>x.id!==n.id));assert.equal(remaining.length,6);
});
test('verified particular details and separate phases remain exact',()=>{
 const upsc=actionDetailFor(byId('upsc-16-2026')),cuet=actionDetailFor(byId('cuet-pg-2027-application')),key=actionDetailFor(byId('ugc-net-2026-dec-provisional-key')),cbi=actionDetailFor(byId('upsc-cbi-dsp-ldce-2027'));
 assert.match(JSON.stringify(upsc.facts),/26121601426.*3 posts/);assert.match(JSON.stringify(upsc.facts),/26121602126.*14 posts/);
 assert.match(JSON.stringify(cuet.facts),/12–15 January 2027.*₹500/);assert.match(JSON.stringify(key.facts),/₹200 per challenged question/);assert.doesNotMatch(JSON.stringify(key.facts),/refund/i);
 assert.match(JSON.stringify(cbi.facts),/CBI headquarters by 20 January.*UPSC by 11 February/);assert.match(cbi.limitations,/not a general recruitment/);
});
