import type {ActionNotice} from '../data/action-notices';
import {actionDetailFor} from '../data/action-details';
import {automaticDetailFor} from '../data/automated-notices';
// Only exact source-bound details may contribute additional dates/pay facts.
// These explicit mappings reflect the already independently reviewed article,
// and fail closed when its source identity or exact supporting fact changes.
const exams:Record<string,{label:string;fact:string;start:string;end:string}>={
 'acc-cee-2027-admit-card':{label:'Test date and session',fact:'Monday, 4 January 2027, noon–3 pm IST; computer-based test.',start:'2027-01-04',end:'2027-01-04'},
 'cmat-2027-correction':{label:'Exam date',fact:'11 February 2027, computer-based test.',start:'2027-02-11',end:'2027-02-11'},
 'swayam-2026-imb26-city':{label:'Exam dates',fact:'7, 8 and 9 January 2027',start:'2027-01-07',end:'2027-01-09'},
 'goa-gssc-2027-jan-cbt2':{label:'Exam date',fact:'Sunday, 3 January 2027; second-stage computer-based test (CBT-II).',start:'2027-01-03',end:'2027-01-03'}
};
const dateOk=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const applications=new Set(['job','exam-application','admission']);
export function presentation(n:ActionNotice){
 const d=actionDetailFor(n),a=automaticDetailFor(n);
 const fact=(name:string)=>d?.facts.find(([label])=>label===name)?.[1];
 const map=exams[n.id],mapped=map&&fact(map.label)===map.fact?map:undefined;
 // Future validated auto records already have typed window facts; never parse
 // natural-language date prose. Only exact known semantic fields provide dates.
 // Current validated auto schema does not admit examDate/startTime yet; these
 // optional projections cannot activate until a separate source schema/gate
 // expressly validates those fields. No client-supplied metadata is accepted.
 const examFromExplicit=a?.sections.find(s=>s.field==='examDate')?.value;
 const futureExam=dateOk(examFromExplicit)&&['exam-date','admit-card','city-slip','job','exam-application'].includes(n.kind)?examFromExplicit:undefined;
 const examStart=mapped?.start||futureExam,examEnd=mapped?.end||futureExam;
 const window=n.timing==='window'||n.timing==='closed';
 const windowEnd=window?n.deadline:undefined,windowStart=window?n.startDate:undefined;
 const rawStartTime=a?.sections.find(s=>s.field==='startTime')?.value;
 const startTime=windowStart&&typeof rawStartTime==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(rawStartTime)?rawStartTime:undefined;
 const uncertain=['goa-gssc-06-2026-food-safety-officer','goa-gssc-06-2026-veterinary-assistant'].includes(n.id);
 const lastMilestone=n.id==='cuet-pg-2027-application'&&fact('Correction (announced schedule)')==='16–18 January 2027, ending 11:50 pm IST'?'2027-01-18':undefined;
 const pay=fact('Pay levels (7th CPC)')||fact('Salary / pay level')||a?.sections.find(s=>s.field==='salary'&&typeof s.value==='string')?.value;
 const application=applications.has(n.kind)&&window;
 const dateLabel=application?(uncertain?'Stated application deadline (verify)':n.id==='cuet-pg-2027-application'?'Regular application deadline':'Application deadline'):n.kind==='correction'?'Correction deadline':n.windowLabel==='Exam scheduled'?'Exam date':n.windowLabel;
 const dateLabelHi=application?(uncertain?'बताई आवेदन की आखिरी तारीख (जाँचें)':n.id==='cuet-pg-2027-application'?'सामान्य आवेदन की आखिरी तारीख':'आवेदन की आखिरी तारीख'):n.kind==='correction'?'सुधार की आखिरी तारीख':n.windowLabel==='Exam scheduled'?'परीक्षा की तारीख':undefined;
 return {dateLabel,dateLabelHi,publishedAt:n.publishedAt,checkedAt:n.checkedAt,timing:n.timing,windowEnd,windowStart,startTime,startText:windowStart?(windowStart+(startTime?' · '+startTime+' IST':'')):undefined,cutoff:n.cutoffTime,windowCertain:Boolean(windowEnd&&!uncertain&&n.id!=='cuet-pg-2027-application'&&n.timing==='window'),examStart,examEnd,lastMilestone,pay:typeof pay==='string'?pay:undefined,application,examText:mapped?.fact||futureExam,archived:false};
}
export function officialLabel(url:string,primary:boolean){
 const pdf=/\.pdf$/i.test(new URL(url).pathname);
 return primary?(pdf?'Open official source · Original PDF':'Open official source · Official website'):(pdf?'Supporting official reference · Official PDF':'Supporting official reference · Official website');
}
