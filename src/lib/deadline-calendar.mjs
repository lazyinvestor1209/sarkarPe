// Explicit civil date and UTC offset; never infer a jurisdiction's legal rule.
const offsets=Array.from({length:105},(_,i)=>i*15-720);
export const TIMEZONE_OFFSETS=Object.freeze(offsets);
export const STORAGE_KEY='sarkarpe-local-deadlines-v1';
export const MAX_SAVED=30;
const pad=n=>String(n).padStart(2,'0');
const labelOffset=minutes=>`UTC${minutes<0?'-':'+'}${pad(Math.floor(Math.abs(minutes)/60))}:${pad(Math.abs(minutes)%60)}`;
export const displayOffset=minutes=>minutes===330?'India Standard Time (UTC+05:30)':minutes===0?'UTC (UTC+00:00)':labelOffset(minutes);
function validDate(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))throw Error('Enter a complete deadline date.');
 const [y,m,d]=value.split('-').map(Number),date=new Date(Date.UTC(y,m-1,d));
 if(y<1900||y>2100||date.getUTCFullYear()!==y||date.getUTCMonth()!==m-1||date.getUTCDate()!==d)throw Error('Choose a valid date from 1900 to 2100.');
 return date;
}
function validTitle(value){
 if(typeof value!=='string'||!value.trim()||Array.from(value.trim()).length>100||/[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]/u.test(value))throw Error('Enter a short single-line event name (1–100 characters).');
 return value.trim();
}
export function validateDeadline({title,date,time='',offset=330}){
 title=validTitle(title);validDate(date);
 if(typeof time!=='string'||(time!==''&&!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)))throw Error('Enter a valid time or leave it blank for an all-day date.');
 if(!Number.isInteger(offset)||!TIMEZONE_OFFSETS.includes(offset))throw Error('Choose a valid UTC offset.');
 return {title,date,time,offset:time===''?0:offset};
}
export function utcInstant(event){
 const row=validateDeadline(event);if(row.time==='')return null;
 const date=validDate(row.date),[h,m]=row.time.split(':').map(Number);
 date.setUTCMinutes(h*60+m-row.offset);return date;
}
export function sameDeadline(a,b){
 return a.title===b.title&&a.date===b.date&&a.time===b.time&&a.offset===b.offset;
}
const dtstamp=date=>date.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
const dateStamp=date=>date.toISOString().slice(0,10).replace(/-/g,'');
export function escapeIcsText(value){return value.replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,')}
export function foldIcsLine(line){
 // RFC 5545: at most 75 octets including the continuation's leading space,
 // excluding CRLF. Never split a UTF-8 code point.
 if(/[\r\n]/.test(line))throw Error('Invalid calendar property.');
 const encoder=new TextEncoder(),parts=[];let current='',bytes=0;
 for(const char of line){const n=encoder.encode(char).length;if(bytes+n>75){parts.push(current);current=' ';bytes=1}current+=char;bytes+=n}
 parts.push(current);return parts.join('\r\n');
}
export function createCalendar(event,{uid,now=new Date()}={}){
 const row=validateDeadline(event);
 if(typeof uid!=='string'||!/^[a-zA-Z0-9-]{8,80}$/.test(uid))throw Error('Invalid calendar event identifier.');
 if(!(now instanceof Date)||!Number.isFinite(now.getTime()))throw Error('Invalid export timestamp.');
 const start=utcInstant(row);const fields=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//SarkarPe//Local Deadline Planner//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+uid+'@sarkarpe.com','DTSTAMP:'+dtstamp(now),'SUMMARY:'+escapeIcsText('Deadline: '+row.title),'DESCRIPTION:'+escapeIcsText('User-entered date. Verify the current official notice. This event is not an official deadline or reminder service.')];
 if(start){fields.push('DTSTART:'+dtstamp(start))}
 else {const d=validDate(row.date);const end=new Date(d.getTime()+86400000);fields.push('DTSTART;VALUE=DATE:'+dateStamp(d),'DTEND;VALUE=DATE:'+dateStamp(end))}
 fields.push('END:VEVENT','END:VCALENDAR');
 return fields.map(foldIcsLine).join('\r\n')+'\r\n';
}
export function validateSaved(raw){
 if(raw===null)return [];
 if(typeof raw!=='string'||raw.length>64_000)throw Error('Saved deadline data exceeds the local limit.');
 let rows;try{rows=JSON.parse(raw)}catch{throw Error('Saved deadline data is invalid.')}
 if(!Array.isArray(rows)||rows.length>MAX_SAVED)throw Error('Saved deadline data is invalid.');
 const ids=new Set();return rows.map(row=>{
  if(!row||typeof row.id!=='string'||!/^[a-zA-Z0-9-]{8,80}$/.test(row.id)||ids.has(row.id)||typeof row.time!=='string'||!Number.isInteger(row.offset))throw Error('Saved deadline data is invalid.');
  ids.add(row.id);return {...validateDeadline(row),id:row.id};
 });
}
