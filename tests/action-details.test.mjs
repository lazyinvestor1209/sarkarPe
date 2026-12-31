import test from 'node:test';
import assert from 'node:assert/strict';
import {actionNotices} from '../src/data/action-notices.ts';
import {actionDetails,actionDetailEntries,actionDetailFor,actionDetailHref,validateActionDetails,actionDetailSourceStamp} from '../src/data/action-details.ts';
import {indexableRoute,PUBLIC_ROUTES,responseHeaderText} from '../src/lib/index-policy.mjs';
const byId=id=>actionNotices.find(n=>n.id===id);
test('only manually reviewed original details generate exact routes; details stay noindex',()=>{
 const entries=actionDetailEntries(actionNotices);assert.equal(entries.length,12);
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
  const entries=actionDetailEntries(actionNotices.map(x=>x.id===n.id?changed:x));assert.equal(entries.length,11);assert.ok(!entries.some(x=>x.notice.id===n.id));
 }
 const remaining=actionDetailEntries(actionNotices.filter(x=>x.id!==n.id));assert.equal(remaining.length,11);
});
test('verified particular details and separate phases remain exact',()=>{
 const upsc=actionDetailFor(byId('upsc-16-2026')),cuet=actionDetailFor(byId('cuet-pg-2027-application')),key=actionDetailFor(byId('ugc-net-2026-dec-provisional-key')),cbi=actionDetailFor(byId('upsc-cbi-dsp-ldce-2027'));
 assert.match(JSON.stringify(upsc.facts),/26121601426.*3 posts/);assert.match(JSON.stringify(upsc.facts),/26121602126.*14 posts/);
 assert.match(JSON.stringify(cuet.facts),/12–15 January 2027.*₹500/);assert.match(JSON.stringify(key.facts),/₹200 per challenged question/);assert.doesNotMatch(JSON.stringify(key.facts),/refund/i);
 assert.match(JSON.stringify(cbi.facts),/CBI headquarters by 20 January.*UPSC by 11 February/);assert.match(cbi.limitations,/not a general recruitment/);
});

test('all six curated job records have complete reviewed detail; education stamp is narrow and exact',()=>{
 const jobs=actionNotices.filter(n=>n.kind==='job');
 assert.equal(jobs.length,6);
 for(const n of jobs){const d=actionDetailFor(n);assert.ok(d,n.id);assert.match(d.facts.map(([k])=>k).join(' '),/Pay|pay/);assert.match(d.facts.map(([k])=>k).join(' '),/Selection|selection/);assert.ok(d.facts.length>=8);assert.ok(d.checklist.length>=4);}
 const n=byId('goa-gssc-05-2026-light-driver'),d=actionDetailFor(n);
 assert.match(JSON.stringify(d.facts),/52|Level 2/);assert.match(JSON.stringify(d.facts),/traffic rules and vehicle maintenance 20/);
 assert.equal(actionDetailFor({...n,checkedAt:'2027-01-01'}),d);
 assert.equal(actionDetailFor({...n,educationTags:['class10']}),undefined);
 for(const bad of [['iti','iti'],['bogus'],'iti',[],[{}]]){
  const fields=JSON.parse(d.reviewedSource);fields.find(x=>x[0]==='educationTags')[1]=bad;
  assert.throws(()=>validateActionDetails({[n.id]:{...d,reviewedSource:JSON.stringify(fields)}}));
 }
 const fields=JSON.parse(d.reviewedSource);fields.find(x=>x[0]==='summary')[1]=['changed'];
 assert.throws(()=>validateActionDetails({[n.id]:{...d,reviewedSource:JSON.stringify(fields)}}));
 assert.match(JSON.stringify(actionDetailFor(byId('goa-gssc-06-2026-food-safety-officer')).facts),/Level 5/);
 assert.match(JSON.stringify(actionDetailFor(byId('goa-gssc-06-2026-veterinary-assistant')).facts),/Level 4/);
 assert.match(JSON.stringify(actionDetailFor(byId('upsc-15-2026-assistant-legislative-counsel')).facts),/Level 11/);
 assert.match(byId('upsc-cbi-dsp-ldce-2027').supportingUrl,/Notif-CBI-DSP-LDCE-2027/);
});

test('CMAT signed correction notice contains actual permitted and locked fields, exception and fee rules',()=>{
 const n=byId('cmat-2027-correction'),detail=actionDetailFor(n),facts=new Map(detail.facts);
 assert.equal(n.sourceUrl,'https://nta.ac.in/Download/Notice/Notice_20261228183106.pdf#page=1');
 assert.equal(n.supportingUrl,'https://www.nta.gov.in/exams/cmat/');
 assert.match(facts.get('Locked fields'),/phone and email.*addresses.*emergency.*photo/);
 assert.match(facts.get('Choose only one name field'),/not more than one/);
 assert.match(facts.get('Other permitted changes'),/Class 10 and 12.*bachelor.*birth date.*signature/);
 assert.match(facts.get('Disability subcategory'),/UDID verification/);
 assert.match(facts.get('Exam location choices'),/All four.*addresses themselves remain locked/);
 assert.match(facts.get('Hatti community provision'),/Trans-Giri.*ST certificate/);
 assert.match(facts.get('Fee and payment'),/additional|extra amount.*UPI.*No refund/);
 assert.match(facts.get('Final submission'),/One correction submission only/);
 assert.match(facts.get('Correction dates and time'),/31 December/);
 assert.match(facts.get('Previous dates'),/26–28 December/);
 assert.match(facts.get('Exam date'),/11 February 2027/);
 assert.match(actionDetailFor(byId('acc-cee-2027-admit-card')).facts[0][1],/noon–3 pm/);
 assert.match(byId('swayam-2026-imb26-city').sourceUrl,/Notice_20261227220512/);
 const cuet=new Map(actionDetailFor(byId('cuet-pg-2027-application')).facts);
 assert.match(cuet.get('Ordinary fee: up to two papers'),/₹1,400.*₹7,000/);
 assert.match(cuet.get('Paper selection'),/four test papers/);
 assert.match(cuet.get('One application per candidate'),/one form only.*strict action.*disqualification.*good-faith/);
 assert.match(cuet.get('Late submission and fee (announced schedule)'),/15 January 2027.*11:50 pm/);
 assert.match(cuet.get('Correction (announced schedule)'),/18 January 2027.*11:50 pm/);
});


test('GSSC CBT-II details distinguish existing post totals and future exam from new applications',()=>{
 const notice=byId('goa-gssc-2027-jan-cbt2'),detail=actionDetailFor(notice);
 assert.ok(detail);assert.equal(notice.kind,'exam-date');assert.equal(notice.deadline,'2027-01-03');assert.equal(notice.timing,'released');
 assert.match(JSON.stringify(detail.facts),/Assistant Chemist: 3/);assert.match(JSON.stringify(detail.facts),/Range Forest Officer: 13/);
 assert.match(JSON.stringify(detail.facts),/Desktop Publishing Operator 3; Lower Division Clerk\/Recovery Clerk 203; Data Entry Operator 2; Junior Assistant 13/);
 assert.match(JSON.stringify(detail.facts),/237 originally advertised positions/);
 assert.match(JSON.stringify(detail.facts),/after 24 December 2026/);
 assert.match(detail.limitations,/not announce a new application window/);assert.match(detail.limitations,/not that every candidate has already received one/);
 assert.equal(actionDetailHref(notice),'/updates/goa-gssc-2027-jan-cbt2/');
 const upsc=byId('upsc-16-2026');assert.match(upsc.vacancy,/17 posts: 3.*14/);assert.match(upsc.qualification,/Psychology master’s/);assert.match(upsc.age,/UR 30.*35.*40/);assert.match(upsc.fee,/₹25/);
 const cbi=actionDetailFor(byId('upsc-cbi-dsp-ldce-2027'));assert.match(JSON.stringify(cbi.facts),/one update to the registration profile/);assert.match(JSON.stringify(cbi.facts),/011-24041001/);
});

import {relatedNoticeLinks} from '../src/lib/related-notices.ts';
test('related links are deterministic actual detail routes, same kind and issuer first with no self or duplicates',()=>{
 const entries=actionDetailEntries(actionNotices).map(x=>x.notice);const current=byId('acc-cee-2027-admit-card');
 const actual=relatedNoticeLinks(current,[...entries,current,entries[1]]);
 assert.equal(actual.length,5);assert.equal(new Set(actual.map(x=>x.id)).size,5);assert.ok(!actual.some(x=>x.id===current.id));
 assert.deepEqual(actual,relatedNoticeLinks(current,[...entries].reverse()));
 for(const item of actual){assert.equal(item.href,actionDetailHref(byId(item.id)));assert.equal(item.title,byId(item.id).title);assert.equal(item.publishedAt,byId(item.id).publishedAt);}
 const rank=n=>(n.kind===current.kind?2:0)+(n.agency===current.agency?1:0);
 for(let i=1;i<actual.length;i++){const a=byId(actual[i-1].id),b=byId(actual[i].id);assert.ok(rank(a)>rank(b)||rank(a)===rank(b)&&a.publishedAt>=b.publishedAt);}
 assert.deepEqual(relatedNoticeLinks(current,[current]),[]);
});
