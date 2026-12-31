import type {ActionNotice} from '../data/action-notices';
import {presentation} from './notice-presentation';
type PreviewFact={label:string;hi:string;value:string;field?:keyof ActionNotice;hiValue?:string};
// Only already-verified fields; retain original deadline prose including uncertainty.
export function noticePreview(n:ActionNotice){
 const view=presentation(n),facts:PreviewFact[]=[];
 const add=(label:string,hi:string,value:string|undefined,field?:keyof ActionNotice)=>{if(value)facts.push({label,hi,value,field});};
 if(n.kind==='job'){
  // Short count labels are exact projections of the already-reviewed vacancy
  // statement, not general-purpose number extraction or a claim of final seats.
  const compact:Record<string,readonly [string,string,string]> = {
   'upsc-16-2026':['17 posts: 3 Junior Scientific Officer (Psychology) and 14 Veterinary Officer.','17 posts','17 पद'],
   'upsc-cbi-dsp-ldce-2027':['14 tentative vacancies stated in the 16 December examination notice; departmental rules apply.','14 tentative vacancies','14 संभावित रिक्तियाँ'],
   'upsc-15-2026-assistant-legislative-counsel':['8 advertised vacancies, including specified category reservations.','8 advertised vacancies','8 बताई रिक्तियाँ'],
   'goa-gssc-05-2026-light-driver':['52 driver posts in the advertisement; vacancies are tentative.','52 tentative driver posts','52 संभावित चालक पद'],
   'goa-gssc-06-2026-food-safety-officer':['5 advertised posts; vacancies are tentative.','5 tentative posts','5 संभावित पद'],
   'goa-gssc-06-2026-veterinary-assistant':['27 advertised posts; vacancies are tentative.','27 tentative posts','27 संभावित पद']
  };
  const known=compact[n.id];
  if(known&&n.vacancy===known[0])facts.push({label:'Vacancy',hi:'रिक्तियाँ',value:known[1],hiValue:known[2]});
  else add('Vacancy','रिक्तियाँ',n.vacancy,'vacancy');
 }
 add(view.application?'Application start':n.kind==='correction'?'Correction starts':'Window starts',view.application?'आवेदन शुरू':n.kind==='correction'?'सुधार शुरू':'अवधि शुरू',view.startText);
 add(view.dateLabel,view.dateLabelHi||n.windowLabel,n.deadlineText,'deadlineText');
 if(n.kind!=='job'&&n.windowLabel!=='Exam scheduled')add('Exam date','परीक्षा की तारीख',view.examText);
 // Crucial scope or document distinctions must survive even when a summary moves inside.
 let note:{en:string;hi:string}|undefined;
 if(n.scope==='departmental'&&n.eligibility.includes('not general applicants'))note={en:'Departmental candidates only, not general applicants.',hi:'केवल विभागीय उम्मीदवार, सभी के लिए भर्ती नहीं।'};
 if(n.kind==='city-slip'&&n.nextStep.includes('a city slip is not an admit card'))note={en:'A city slip is not an admit card.',hi:'परीक्षा शहर पर्ची प्रवेश पत्र नहीं है।'};
 if(n.kind==='answer-key'&&n.summary.includes('this is not a final result'))note={en:'This is not a final result.',hi:'यह अंतिम परिणाम नहीं है।'};
 return {facts:facts.slice(0,3),note};
}
