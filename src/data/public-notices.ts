// Structured, link-only public notices. Never use a candidate-level result or collect login details.
export type NoticeKind='result'|'job'|'admit-card'|'answer-key'|'scheme'|'policy';
export type NoticeStatus='verified'|'archived';
export type OfficialEntry={
 id:string; kind:NoticeKind; category:string; title:string; agency:string;
 summary:string; sourceUrl:string; recordType:'directory'|'notice';
 status:'directory'|NoticeStatus; publishedAt?:string; checkedAt?:string; linkMode?:'citation';
};
export const resultCategories=[
 {id:'cbse',label:'CBSE Class 10 & 12',detail:'Choose the correct class and examination session',symbol:'list'},
 {id:'state-boards',label:'State board results',detail:'Find the correct state board',symbol:'document'},
 {id:'neet',label:'NEET',detail:'Medical entrance results',symbol:'shield'},
 {id:'jee',label:'JEE',detail:'JEE Main and Advanced guidance',symbol:'list'},
 {id:'ssc',label:'SSC',detail:'Recruitment result notices',symbol:'briefcase'},
 {id:'railway',label:'Railway RRB',detail:'Region and exam-stage notices',symbol:'ticket'},
 {id:'upsc',label:'UPSC',detail:'Exam results and marksheets',symbol:'document'},
 {id:'aiims',label:'AIIMS',detail:'Recruitment and nursing exams',symbol:'shield'},
 {id:'other-nta',label:'Other NTA exams',detail:'Check the relevant examination',symbol:'list'},
] as const;
const entry=(id:string,category:string,title:string,agency:string,sourceUrl:string,summary:string,linkMode?:'citation'):OfficialEntry=>({id,kind:'result',category,title,agency,sourceUrl,summary,recordType:'directory',status:'directory',...(linkMode?{linkMode}:{})});
export const resultSources:OfficialEntry[]=[
 // IGOD expressly permits inbound hyperlinks, not reproduction of its content.
 entry('cbse-portal','cbse','Find the official CBSE board for Classes 10 and 12','NIC Government Online Directory','https://igod.gov.in/organization/5785/STABDY/list','This one board directory serves both classes. Find CBSE, then select the Class 10 or Class 12 result service for your examination year and session. Neither this directory nor SarkarPe displays your individual result.'),
 entry('rajasthan-board','state-boards','Rajasthan board directory','NIC Government Online Directory','https://igod.gov.in/sg/RJ/E011/organizations','Find the responsible education board in Rajasthan, then check its official student results service.'),
 entry('mp-board','state-boards','Madhya Pradesh board directory','NIC Government Online Directory','https://igod.gov.in/sg/MP/E011/organizations','Find the responsible education board in Madhya Pradesh, then check its official student results service.'),
 entry('karnataka-board','state-boards','Karnataka board directory','NIC Government Online Directory','https://igod.gov.in/sg/KA/E011/organizations','Find the responsible education board in Karnataka, then check its official student results service.'),
 entry('west-bengal-board','state-boards','West Bengal board directory','NIC Government Online Directory','https://igod.gov.in/sg/WB/E011/organizations','Find the responsible education board in West Bengal, then check its official student results service.'),
 entry('chhattisgarh-board','state-boards','Chhattisgarh board directory','NIC Government Online Directory','https://igod.gov.in/sg/CG/E011/organizations','Find the responsible education board in Chhattisgarh, then check its official student results service.'),
 entry('other-state-boards','state-boards','Other state education boards','NIC Government Online Directory','https://igod.gov.in/advanced_search','Search the government directory by state and organisation. It is not a student result lookup.'),
 // NTA central site expressly permits inbound link; its separate examination portals have their own policies.
 entry('neet-portal','neet','NEET official notice directory','National Testing Agency','https://nta.gov.in/notices/','Look for the relevant NEET examination and year in the central official notice portal.'),
 entry('jee-portal','jee','JEE Main official notice directory','National Testing Agency','https://nta.gov.in/notices/','Look for the applicable JEE Main session and year in the NTA notice portal. JEE Advanced has a separate organising authority; find its official website directly.'),
 entry('ssc-portal','ssc','SSC notice board','Staff Selection Commission','https://ssc.gov.in/home/notice-board','Find the examination, stage and result notice. Check any later corrigenda.'),
 entry('railway-portal','railway','Unified Railway Recruitment Boards website','Railway Recruitment Boards (RRB)','https://rrb.indianrailways.gov.in/','The regional board websites moved to a single official website in July 2026. Use your CEN number, board and examination stage to find the appropriate result or notice. This is a named source, not a direct candidate result.','citation'),
 entry('upsc-portal','upsc','UPSC results and marksheets','Union Public Service Commission','https://www.upsc.gov.in/results-marksheets/','Check the specific exam, recruitment stage and marksheet or final-result notice.'),
 entry('aiims-portal','aiims','Find AIIMS official institution','NIC Government Online Directory','https://igod.gov.in/organization/1246/AUTBDY/list','Locate AIIMS New Delhi in the official institution directory, then navigate to the responsible recruitment or NORCET notices. This is not a direct result lookup.'),
 entry('nta-portal','other-nta','NTA examination notices','National Testing Agency','https://nta.gov.in/notices/','Look for your examination and year in the central official notice portal; do not assume a result has been published.'),
];
// Dated records are admitted only after source verification and publication-rights review.
export const resultNotices:OfficialEntry[]=[
 // Independently verified on 30 December IST against the signed official
 // 27 December NTA notice. No final result, candidate records or response sheet reproduced.
 {id:'ugc-net-2026-dec-provisional-key',kind:'answer-key',category:'other-nta',title:'UGC-NET December 2026 provisional answer keys',agency:'National Testing Agency',sourceUrl:'https://nta.gov.in/cms/uploads/Display_of_provisional_answer_key_s_and_question_paper_with_recorded_responses_for_inviting_challenges_to_the_provisional_answer_key_s_of_UGC_NET_December_2026_Exam_27_12_2026_1_7c65286d4c.pdf#page=1',summary:'NTA announced the provisional keys and recorded responses for exams held 14–18 and 21 December. The stated challenge deadline was 29 December 2026 at 11:50 pm IST. That window has ended according to the notice; this is not a final result.',recordType:'notice',status:'verified',publishedAt:'2026-12-27',checkedAt:'2026-12-30'},
];
// Explicit approved public URL inventory. New notices and source adapters must
// add a separate reviewed exact URL after policy/evidence review; no suffix-only trust.
const REVIEWED_DIRECTORY_URLS=new Set([
 'https://igod.gov.in/organization/5785/STABDY/list',
 'https://igod.gov.in/sg/RJ/E011/organizations',
 'https://igod.gov.in/sg/MP/E011/organizations',
 'https://igod.gov.in/sg/KA/E011/organizations',
 'https://igod.gov.in/sg/WB/E011/organizations',
 'https://igod.gov.in/sg/CG/E011/organizations',
 'https://igod.gov.in/advanced_search',
 'https://nta.gov.in/notices/',
 'https://ssc.gov.in/home/notice-board',
 'https://www.upsc.gov.in/results-marksheets/',
 'https://igod.gov.in/organization/1246/AUTBDY/list',
]);
const REVIEWED_NOTICE_URLS=new Set(['https://nta.gov.in/cms/uploads/Display_of_provisional_answer_key_s_and_question_paper_with_recorded_responses_for_inviting_challenges_to_the_provisional_answer_key_s_of_UGC_NET_December_2026_Exam_27_12_2026_1_7c65286d4c.pdf#page=1']);
export function validateOfficialEntries(entries:readonly OfficialEntry[]){
 const ids=new Set<string>();
 for(const row of entries){
  if(!/^[a-z0-9-]+$/.test(row.id)||ids.has(row.id)||!row.title||!row.agency||!row.summary||!['result','job','admit-card','answer-key','scheme','policy'].includes(row.kind)||!['directory','notice'].includes(row.recordType))throw new Error('Invalid public entry');
  ids.add(row.id);
  const url=new URL(row.sourceUrl);
  const citation=row.id==='railway-portal'&&row.recordType==='directory'&&row.sourceUrl==='https://rrb.indianrailways.gov.in/'&&row.linkMode==='citation';
  if((row.linkMode!==undefined&&!citation)||(!citation&&!(row.recordType==='directory'?REVIEWED_DIRECTORY_URLS:REVIEWED_NOTICE_URLS).has(row.sourceUrl))||url.protocol!=='https:'||url.username||url.password||url.search||!/(?:^|\.)(gov\.in|nic\.in|ac\.in)$/.test(url.hostname)||!(url.hash===''||/^#page=\d+$/.test(url.hash)))throw new Error('Unverified source URL: '+row.id);
  if(row.recordType==='directory'){
   if(row.status!=='directory'||row.publishedAt||row.checkedAt)throw new Error('Directory is not a dated notice');
  }else{
   if(!['verified','archived'].includes(row.status)||!row.publishedAt||!row.checkedAt||![row.publishedAt,row.checkedAt].every(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d)||row.publishedAt>row.checkedAt)throw new Error('Invalid notice dates');
  }
 }
}
validateOfficialEntries([...resultSources,...resultNotices]);
