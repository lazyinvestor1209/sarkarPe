import test from 'node:test';
import assert from 'node:assert/strict';
import {lifecycle} from '../src/lib/notice-lifecycle.mjs';
import {istDate,istTime,noticeStatus} from '../src/data/action-timing.ts';
const base={publishedAt:'2026-12-29',checkedAt:'2026-12-30',timing:'window',windowCertain:true,windowStart:'2026-12-29',windowEnd:'2027-01-01',cutoff:'18:00'};
test('IST calendar new, deadlines, future publication and exact cutoff',()=>{
 assert.deepEqual(lifecycle(base,'2026-12-31','12:00'),['new','closing']);
 assert.deepEqual(lifecycle(base,'2027-01-01','17:59'),['closing']);
 assert.deepEqual(lifecycle(base,'2027-01-01','18:00'),[]);
 assert.deepEqual(lifecycle(base,'2027-01-02','00:00'),[]);
 assert.deepEqual(lifecycle({...base,publishedAt:'2027-01-02'},'2027-01-01','12:00'),[]);
 assert.deepEqual(lifecycle({...base,windowStart:'2027-01-01'},'2026-12-31','12:00'),['new']);
 assert.deepEqual(lifecycle({...base,windowStart:undefined},'2026-12-31','12:00'),['new','deadlineSoon']);
 assert.deepEqual(lifecycle({...base,windowCertain:false},'2026-12-31','12:00'),['new']);
 const boundary=new Date('2026-12-31T18:30:00Z');
 assert.equal(istDate(boundary),'2027-01-01');assert.equal(istTime(boundary),'00:00');
});
test('the published exam cycle survives a closed application, never implies an application is open',()=>{
 const p={...base,examStart:'2027-01-15',examEnd:'2027-01-16'};
 assert.deepEqual(lifecycle(p,'2027-01-02','00:00'),['examCycle']);
 const fresh={...p,checkedAt:'2027-01-07'};
 assert.deepEqual(lifecycle(fresh,'2027-01-08','00:00'),['examSoon']);
 assert.deepEqual(lifecycle({...fresh,checkedAt:'2027-01-15'},'2027-01-15','12:00'),['examToday']);
 assert.deepEqual(lifecycle({...fresh,checkedAt:'2027-01-16'},'2027-01-17','00:00'),[]);
 assert.deepEqual(lifecycle(p,'2027-01-08','00:00'),['stale']);
 assert.deepEqual(lifecycle({...base,timing:'closed',examStart:'2027-01-05',examEnd:'2027-01-05'},'2027-01-02','00:00'),['examSoon']);
});
test('released and archived results, invalid or tentative dates, and unknown terminal milestones',()=>{
 const n={publishedAt:'2026-12-30',checkedAt:'2026-12-30',timing:'released'};
 assert.deepEqual(lifecycle(n,'2027-01-01','00:00'),['new']);
 assert.deepEqual(lifecycle(n,'2027-01-02','00:00'),[]);
 assert.deepEqual(lifecycle({...n,archived:true},'2026-12-31','00:00'),[]);
 assert.deepEqual(lifecycle({...n,examStart:'2027-02-30',examEnd:'2027-02-30'},'2027-01-02','00:00'),[]);
 assert.deepEqual(lifecycle({...base,lastMilestone:'2027-01-04'},'2027-01-02','00:00'),[]);
});

test('opening noon IST does not imply exam date or open applications before noon; objection may follow exam',()=>{
 const n={publishedAt:'2026-12-30',checkedAt:'2027-01-07',startDate:'2027-01-07',startTime:'12:00',deadline:'2027-02-05',cutoffTime:'23:59',timing:'window'};
 assert.equal(noticeStatus(n,'2027-01-07','11:59'),'Upcoming window');assert.equal(noticeStatus(n,'2027-01-07','12:00'),'Within stated dates — verify time');
 const short={...base,windowStart:'2027-01-01',startTime:'12:00'};assert.deepEqual(lifecycle(short,'2027-01-01','11:59'),[]);assert.deepEqual(lifecycle(short,'2027-01-01','12:00'),['closing']);
 const objection={publishedAt:'2027-01-02',checkedAt:'2027-01-02',timing:'window',windowCertain:true,windowStart:'2027-01-02',windowEnd:'2027-01-04',cutoff:'23:55',examStart:'2026-12-28',examEnd:'2026-12-28'};
 assert.deepEqual(lifecycle(objection,'2027-01-03','12:00'),['new','closing']);assert.deepEqual(lifecycle(objection,'2027-01-04','23:55'),[]);
});
