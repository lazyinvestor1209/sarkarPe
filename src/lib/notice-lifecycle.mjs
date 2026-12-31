// Presentation-only, pure IST lifecycle. Source verification and notice status remain authoritative.
// Dates must be canonical ISO calendar dates, not parsed text or browser timezone.
const dateOk=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const clockOk=v=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const days=(a,b)=>(Date.parse(a)-Date.parse(b))/86400000;
export const badgeLabels={
 new:['New','नई सूचना'],
 closing:['Closing soon — verify time','आखिरी तारीख पास है — समय जाँचें'],
 deadlineSoon:['Deadline soon — verify opening','आखिरी तारीख पास है — आवेदन की पुष्टि करें'],
 examSoon:['Exam soon','परीक्षा जल्द है'],
 examCycle:['Exam cycle active','परीक्षा की प्रक्रिया जारी'],
 examToday:['Scheduled exam days','परीक्षा के तय दिन'],
 stale:['Recheck official source','मूल सूचना दोबारा देखें']
};
export function lifecycle(input,today,time){
 const p=input||{},result=[];
 if(!dateOk(today)||!dateOk(p.publishedAt)||!dateOk(p.checkedAt)||p.publishedAt>p.checkedAt||p.publishedAt>today||p.checkedAt>today)return result;
 const windowEnd=dateOk(p.windowEnd)?p.windowEnd:null,windowStart=dateOk(p.windowStart)?p.windowStart:null;
 const examStart=dateOk(p.examStart)?p.examStart:null,examEnd=dateOk(p.examEnd)?p.examEnd:null,lastMilestone=dateOk(p.lastMilestone)?p.lastMilestone:null;
 const examKnown=examStart&&examEnd&&examStart<=examEnd;
 const pastWindow=windowEnd&&(today>windowEnd||today===windowEnd&&clockOk(p.cutoff)&&clockOk(time)&&time>=p.cutoff);
 const windowActive=p.timing==='window'&&windowEnd&&!pastWindow;
 const notYetOpen=windowStart&&(today<windowStart||today===windowStart&&clockOk(p.startTime)&&(!clockOk(time)||time<p.startTime));
 const examActive=examKnown&&today<=examEnd;
 const milestoneActive=lastMilestone&&today<=lastMilestone;
 const hasTerminal=Boolean(windowEnd||examKnown||lastMilestone||p.timing==='closed'||p.archived);
 const active=windowActive||examActive||milestoneActive;
 if(p.archived||hasTerminal&&!active)return result;
 // Freshness is internally checked, never published as a timestamp. Stale or
 // disputed schedules cannot create urgency or imply that a portal is open.
 if(days(today,p.checkedAt)>7)return active?['stale']:[];
 if(days(today,p.publishedAt)<3)result.push('new');
 if(windowActive&&p.windowCertain===true&&!notYetOpen&&days(windowEnd,today)<=3&&!(today===windowEnd&&!clockOk(time)&&clockOk(p.cutoff)))result.push(windowStart?'closing':'deadlineSoon');
 if(examActive){
  if(today>=examStart)result.push('examToday');
  else if(days(examStart,today)<=7)result.push('examSoon');
  else result.push('examCycle');
 }
 return result;
}
