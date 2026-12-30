import test from 'node:test';
import assert from 'node:assert/strict';
import {TIMEZONE_OFFSETS,validateDeadline,utcInstant,createCalendar,escapeIcsText,foldIcsLine,validateSaved,sameDeadline,MAX_SAVED} from '../src/lib/deadline-calendar.mjs';
const event={title:'Application fee, documents; check \\ receipt',date:'2027-01-15',time:'17:00',offset:330};
const exportOpts={uid:'synthetic-fixture-uid',now:new Date('2026-12-29T19:00:00Z')};
test('exact offsets, calendar UTC boundaries, date-only exclusive end',()=>{
 assert.equal(TIMEZONE_OFFSETS[0],-720);assert.equal(TIMEZONE_OFFSETS.at(-1),840);assert.equal(TIMEZONE_OFFSETS.length,105);
 assert.equal(utcInstant(event).toISOString(),'2027-01-15T11:30:00.000Z');
 assert.equal(utcInstant({...event,time:'00:10',offset:330}).toISOString(),'2027-01-14T18:40:00.000Z');
 assert.equal(utcInstant({...event,time:'23:30',offset:-720}).toISOString(),'2027-01-16T11:30:00.000Z');
 const output=createCalendar(event,exportOpts);
 assert.match(output,/DTSTART:20270115T113000Z\r\n/);assert.match(output,/DTSTAMP:20261229T190000Z\r\n/);assert.match(output,/UID:synthetic-fixture-uid@sarkarpe.com/);
 assert.match(output,/BEGIN:VCALENDAR\r\nVERSION:2.0/);
 const allDay=createCalendar({...event,date:'2028-02-29',time:''},exportOpts);
 assert.match(allDay,/DTSTART;VALUE=DATE:20280229\r\nDTEND;VALUE=DATE:20280301\r\n/);
 assert.equal(utcInstant({...event,time:''}),null);
 assert.ok(output.endsWith('END:VCALENDAR\r\n'));
});
test('invalid dates, malformed offsets, control line injection and UTF-8 fold',()=>{
 for(const date of ['','2027-02-29','2028-02-30','2027-00-01','2027-13-01','1899-12-31','2101-01-01'])assert.throws(()=>validateDeadline({...event,date}));
 for(const time of ['24:00','12:60','9:00','12:00:30'])assert.throws(()=>validateDeadline({...event,time}));
 for(const offset of [331,841,-721,NaN,'330'])assert.throws(()=>validateDeadline({...event,offset}));
 for(const title of ['', 'a'.repeat(101),'abc\r\nATTACH:https://evil.invalid/', 'x\u2028y','a\u0000b'])assert.throws(()=>validateDeadline({...event,title}));
 assert.throws(()=>createCalendar(event,{...exportOpts,uid:'x\r\nVALARM'}));
 assert.equal(escapeIcsText('a,b;c\\z\r\nq'),'a\\,b\\;c\\\\z\\nq');
 const unicode='SUMMARY:'+('नाम और परीक्षा '.repeat(7)+'📅');
 const folded=foldIcsLine(unicode);
 assert.ok(folded.split('\r\n').every(line=>new TextEncoder().encode(line).length<=75));
 assert.equal(folded.replace(/\r\n /g,''),unicode);
 assert.throws(()=>foldIcsLine('X\r\nY'));
});
test('local saved data bounded and validated; no duplicate identity or hidden fields',()=>{
 const row={...event,id:'synthetic-id',privateField:'not stored'};
 const decoded=validateSaved(JSON.stringify([row]));
 assert.equal(decoded.length,1);assert.ok(sameDeadline(decoded[0],event));assert.equal(Object.hasOwn(decoded[0],'privateField'),false);
 assert.deepEqual(validateSaved(null),[]);
 for(const raw of ['bad','{}',JSON.stringify([row,row]),JSON.stringify([{...row,id:'bad'}]),JSON.stringify([{...row,date:'wrong'}]),' '.repeat(64001),JSON.stringify(Array.from({length:MAX_SAVED+1},(_,i)=>({...row,id:'synthetic-id-'+i})))])assert.throws(()=>validateSaved(raw));
});
