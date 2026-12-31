import type {ActionNotice} from '../data/action-notices';
import {presentation} from './notice-presentation';
type PreviewFact={label:string;hi:string;value:string;field?:keyof ActionNotice};
// Only already-verified fields; retain original deadline prose including uncertainty.
export function noticePreview(n:ActionNotice){
 const view=presentation(n),facts:PreviewFact[]=[];
 const add=(label:string,hi:string,value:string|undefined,field?:keyof ActionNotice)=>{if(value)facts.push({label,hi,value,field});};
 if(n.kind==='job')add('Vacancy','रिक्तियाँ',n.vacancy,'vacancy');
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
