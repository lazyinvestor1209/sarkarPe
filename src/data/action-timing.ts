import type {ActionNotice} from './action-notices.ts';
const dateOk=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
// Date in IST, not visitor time zone. A source check is not a real-time availability signal.
export function istDate(now=new Date()){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(now)}
export function istTime(now=new Date()){return new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now)}
export function noticeStatus(n:ActionNotice & {startTime?:string},today:string,time?:string){
 if(!dateOk(today)||today<n.checkedAt)return 'Verify source';
 if(n.timing==='closed'||n.deadline&&(today>n.deadline||today===n.deadline&&n.cutoffTime&&time&&time>=n.cutoffTime))return 'Past stated window';
 if(Date.parse(today)-Date.parse(n.checkedAt)>7*86400000)return 'Recheck source';
 if(n.timing==='announced')return 'Dates not verified';
 if(n.timing==='released')return 'Release announced';
 if(n.timing==='window'&&!n.startDate)return 'Deadline stated — verify opening';
 if(n.startDate&&(today<n.startDate||today===n.startDate&&n.startTime&&/^([01]\d|2[0-3]):[0-5]\d$/.test(n.startTime)&&(!time||time<n.startTime)))return 'Upcoming window';
 return 'Within stated dates — verify time';
}
// A count of reviewed stated deadlines, NOT number of vacancies or live portal availability.
export function isClosingSoon(n:ActionNotice,today:string,time?:string){
 const s=noticeStatus(n,today,time);
 return n.timing==='window'&&!!n.deadline&&['Within stated dates — verify time','Upcoming window','Deadline stated — verify opening'].includes(s)&&Date.parse(n.deadline)-Date.parse(today)>=0&&Date.parse(n.deadline)-Date.parse(today)<=7*86400000;
}
