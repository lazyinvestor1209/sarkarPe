import test from 'node:test';
import assert from 'node:assert/strict';
import {calendarAge,parseCivilDate,compareCompletedYears,localDateString} from '../src/lib/calendar-age.mjs';
const today='2026-12-30';
test('calendar age respects birthdays and leap/clamped month end without local timezone shifts',()=>{
 assert.deepEqual(calendarAge('2002-07-15','2026-01-01',today),{years:23,months:5,days:17,totalDays:8571});
 assert.deepEqual(calendarAge('2004-02-29','2025-02-28',today),{years:21,months:0,days:0,totalDays:7670});
 assert.deepEqual(calendarAge('2024-01-31','2024-03-01',today),{years:0,months:1,days:1,totalDays:30});
 assert.deepEqual(calendarAge('2000-12-31','2000-12-31',today),{years:0,months:0,days:0,totalDays:0});
 assert.deepEqual(calendarAge('2000-12-31','2001-12-30',today),{years:0,months:11,days:30,totalDays:364});
 assert.equal(calendarAge('2026-12-30','2100-01-01',today).years,73);
 assert.equal(localDateString(new Date(2026,11,30,23,59)),'2026-12-30');
});
test('strict malformed and reversed date validation; range comparison is inclusive completed years only',()=>{
 for(const value of ['','2025-02-29','1900-02-29','2100-02-29','2024-02-30','2025-13-01','1899-12-31','2101-01-01','2025-1-01','2025-01-01Z'])assert.throws(()=>parseCivilDate(value));
 for(const [birth,cutoff] of [['2026-12-31','2027-01-01'],['2000-01-01','1999-01-01'],['2000-01-01','']])assert.throws(()=>calendarAge(birth,cutoff,today));
 assert.equal(compareCompletedYears(25,'18','25').within,true);
 assert.equal(compareCompletedYears(26,'18','25').within,false);
 assert.equal(compareCompletedYears(17,'18','').within,false);
 assert.equal(compareCompletedYears(81,'','81').within,true);
 assert.equal(compareCompletedYears(30),null);
 for(const [min,max] of [['26','25'],['-1',''],['','201'],['1.5',''],['1e2','']])assert.throws(()=>compareCompletedYears(18,min,max));
});
