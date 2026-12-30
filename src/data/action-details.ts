// Original, manually reviewed source-specific detail overlays. The action register
// owns the official URLs, dates, issuer, scope, summary and current status.
export type NoticeDetail={heading:string;facts:readonly (readonly [label:string,value:string])[];context:string;checklist:readonly string[];limitations:string;reference:string;reviewedSource:string;detailReviewedAt:string};
export const actionDetails:Readonly<Record<string,NoticeDetail>>={
  "acc-cee-2027-admit-card": {
    "heading": "Prepare for the scheduled exam",
    "facts": [
      [
        "Exam cycle",
        "ACC CEE January 2027"
      ],
      [
        "Release listing",
        "28 December 2026"
      ],
      [
        "Scheduled exam",
        "4 January 2027; check the reporting time on the individual card"
      ],
      [
        "Candidate group",
        "Registered candidates for the specified ACC (10+2) and graduate entries"
      ]
    ],
    "context": "This release concerns an existing examination application, not a fresh recruitment opportunity. A document issued for one defence entrance examination does not establish access to another. The admit card is the candidate-specific document to check for assigned venue, reporting instructions and identification requirements; the public announcement alone cannot confirm an individual candidate’s admission.",
    "checklist": [
      "Open the official notice for the January 2027 ACC examination and follow the download route identified by the issuing authority.",
      "Compare the cycle and category with your own registration confirmation before signing in. Keep your login details on the issuer’s website.",
      "Read the printed reporting time, centre and all permitted-document instructions before making travel plans. Keep the final admission document privately.",
      "If a download fails or a printed detail is inconsistent, use the contact instructions in the original notice rather than giving candidate credentials to an intermediary."
    ],
    "limitations": "Exact venue, shift, identity documents and individual eligibility are candidate-specific. Do not infer them from the scheduled date.",
    "reference": "NTA ACC CEE admit-card release listing dated 28 December 2026.",
    "reviewedSource": "[[\"agency\",\"National Testing Agency\"],[\"deadline\",\"2027-01-04\"],[\"deadlineText\",\"4 January 2027 (exam date; not an application deadline)\"],[\"eligibility\",\"Registered candidates for the named ACC CEE examination only.\"],[\"id\",\"acc-cee-2027-admit-card\"],[\"kind\",\"admit-card\"],[\"nextStep\",\"Locate the 28 December ACC admit card notice, use its official download instructions and check the printed centre and reporting time.\"],[\"publishedAt\",\"2026-12-28\"],[\"scope\",\"exam\"],[\"sourceUrl\",\"https://examination.nta.gov.in/exams/acc-cee/\"],[\"summary\",\"NTA announced admit cards for the Army Cadet College entrance examination for January 2027, with the examination scheduled on 4 January.\"],[\"supportingUrl\",\"https://www.nta.gov.in/\"],[\"timing\",\"released\"],[\"title\",\"ACC CEE January 2027 admit card release\"],[\"windowLabel\",\"Exam scheduled\"]]",
    "detailReviewedAt": "2026-12-30"
  },
  "cmat-2027-correction": {
    "heading": "Correction of an existing CMAT application",
    "facts": [
      [
        "Revised correction dates",
        "29–31 December 2026"
      ],
      [
        "Stated close",
        "31 December, 11:50 pm IST, in the 20 December extension notice"
      ],
      [
        "Stage",
        "Edit permitted parts of an existing application; not new registration"
      ],
      [
        "Scope",
        "Existing CMAT 2027 applicants only"
      ]
    ],
    "context": "The correction period is distinct from initial registration. The 20 December extension established revised dates; the later correction notice provides the rules for the available fields. Some parts of the form may remain locked and not every change will have the same supporting-document or payment requirements. Do not assume that selecting a correction automatically completes the process.",
    "checklist": [
      "Read the current correction instructions rather than relying on an earlier timetable with superseded dates.",
      "Compare your original confirmation with the permitted edits before making any changes.",
      "Check examination preferences and category-related information only as allowed by the official correction form. Ask the issuing authority about any locked error.",
      "Review your updated form and retain the submission confirmation. Check any required additional payment and its deadline on the official website."
    ],
    "limitations": "The permitted fields, supporting proofs and change-specific fees are not summarised here. The latest official correction instructions control those particulars.",
    "reference": "NTA CMAT extension notice of 20 December 2026 and correction notice listing dated 28 December.",
    "reviewedSource": "[[\"agency\",\"National Testing Agency\"],[\"cutoffTime\",\"23:50\"],[\"deadline\",\"2026-12-31\"],[\"deadlineText\",\"31 December 2026, 11:50 pm IST\"],[\"eligibility\",\"Existing CMAT 2027 applicants; permitted changes are defined in the notice.\"],[\"id\",\"cmat-2027-correction\"],[\"kind\",\"correction\"],[\"nextStep\",\"Read the 28 December correction notice and check the fields that may be edited. Review the final submitted form.\"],[\"publishedAt\",\"2026-12-28\"],[\"scope\",\"exam\"],[\"sourceUrl\",\"https://nta.gov.in/cms/uploads/Extension_of_last_date_for_submission_of_Online_Applications_for_Common_Management_Admission_Test_CMAT_2027_reg_1a24e3a6b3.pdf#page=1\"],[\"startDate\",\"2026-12-29\"],[\"summary\",\"The 20 December extension set the 29–31 December correction dates. The NTA central notice list records the 28 December correction notice for CMAT 2027.\"],[\"supportingUrl\",\"https://www.nta.gov.in/\"],[\"timing\",\"window\"],[\"title\",\"CMAT 2027 application correction window\"],[\"windowLabel\",\"Correction period\"]]",
    "detailReviewedAt": "2026-12-30"
  },
  "swayam-2026-imb26-city": {
    "heading": "City information and admit cards are different",
    "facts": [
      [
        "Applicable course",
        "IMB26_MG250 only"
      ],
      [
        "Examination cycle",
        "SWAYAM July 2026 semester"
      ],
      [
        "Scheduled exam days",
        "7, 8 and 9 January 2027 in the 5 December notice"
      ],
      [
        "City-intimation listing",
        "27 December 2026"
      ]
    ],
    "context": "The city-intimation slip helps candidates plan travel but does not replace the individual admission document. A city can have several exam venues and the card is needed to establish the specific reporting instructions. The dates in this announcement are limited to the named course; another course may have a completely different timetable.",
    "checklist": [
      "Match the course code on your registration against IMB26_MG250 before using this schedule.",
      "Follow the issuer’s official city-intimation instructions to confirm the allocated city.",
      "Plan travel with flexibility until you have the separate admit card and any revised schedule. Do not assume a city allotment identifies the precise centre.",
      "Return to the official candidate service for the admission document and inspect the printed instructions before test day."
    ],
    "limitations": "No candidate-specific city or centre is displayed here, and the notice does not establish dates for other SWAYAM courses.",
    "reference": "NTA IMB26_MG250 examination-date notice, 5 December 2026; city-intimation notice listing dated 27 December.",
    "reviewedSource": "[[\"agency\",\"National Testing Agency\"],[\"deadline\",\"2027-01-09\"],[\"deadlineText\",\"7–9 January 2027 (exam days)\"],[\"eligibility\",\"Registered candidates for course IMB26_MG250, not all SWAYAM courses.\"],[\"id\",\"swayam-2026-imb26-city\"],[\"kind\",\"city-slip\"],[\"nextStep\",\"Find the 27 December city notice. Confirm the applicable city and separately download the admit card when released; a city slip is not an admit card.\"],[\"publishedAt\",\"2026-12-27\"],[\"scope\",\"exam\"],[\"sourceUrl\",\"https://www.nta.gov.in/\"],[\"summary\",\"The city-intimation notice covers the named course code. The examination for this course is scheduled on 7–9 January 2027.\"],[\"supportingUrl\",\"https://www.nta.gov.in/cms/uploads/Public_Notice_SWAYAM_Exam_Date_IMB_26_MG_250_05122026_c1e82a97a4.pdf#page=1\"],[\"timing\",\"released\"],[\"title\",\"SWAYAM July 2026 exam city slip: IMB26_MG250\"],[\"windowLabel\",\"Exam scheduled\"]]",
    "detailReviewedAt": "2026-12-30"
  },
  "ugc-net-2026-dec-provisional-key": {
    "heading": "Understand provisional keys before checking the result",
    "facts": [
      [
        "Provisional key released",
        "27 December 2026"
      ],
      [
        "Challenge window stated",
        "27–29 December 2026, closing 11:50 pm IST"
      ],
      [
        "Fee in that past window",
        "₹200 per challenged question in the stated closed window; see the original notice for fee conditions."
      ],
      [
        "Result stage",
        "Final key and final scorecard are separate subsequent releases"
      ]
    ],
    "context": "The provisional key is part of a review process, not a candidate’s final result. Subject experts evaluate challenges; an accepted correction can affect the final evaluation for all relevant candidates. An estimate based on provisional responses therefore cannot establish final marks, qualification or cutoff. The next authoritative action is to check the subsequent final key and result announcements.",
    "checklist": [
      "Match the examination cycle and subject against the notice and keep any response record you already downloaded.",
      "The stated challenge period has passed; do not submit or pay through SarkarPe. Check the issuing authority for any genuine amendment.",
      "Check the official final key and result release before treating your own score calculation as final.",
      "Do not share application numbers, responses, login details or personal score documents in public forums."
    ],
    "limitations": "No final answer key, cutoff, qualification or score is predicted. Any official amendment or refund is governed by the issuing authority.",
    "reference": "NTA provisional UGC-NET answer-key notice dated 27 December 2026, pages 1–2.",
    "reviewedSource": "[[\"agency\",\"National Testing Agency\"],[\"cutoffTime\",\"23:50\"],[\"deadline\",\"2026-12-29\"],[\"deadlineText\",\"29 December 2026, 11:50 pm IST\"],[\"eligibility\",\"Registered UGC-NET December 2026 candidates.\"],[\"id\",\"ugc-net-2026-dec-provisional-key\"],[\"kind\",\"answer-key\"],[\"nextStep\",\"Check subsequent official notices for the final key or result. Do not submit personal responses on SarkarPe.\"],[\"publishedAt\",\"2026-12-27\"],[\"scope\",\"exam\"],[\"sourceUrl\",\"https://nta.gov.in/cms/uploads/Display_of_provisional_answer_key_s_and_question_paper_with_recorded_responses_for_inviting_challenges_to_the_provisional_answer_key_s_of_UGC_NET_December_2026_Exam_27_12_2026_1_7c65286d4c.pdf#page=1\"],[\"summary\",\"NTA issued provisional answer keys for the December examination. The notice’s challenge period ended on 29 December; this is not a final result.\"],[\"timing\",\"closed\"],[\"title\",\"UGC-NET December 2026 provisional answer keys\"],[\"windowLabel\",\"Challenge deadline\"]]",
    "detailReviewedAt": "2026-12-30"
  },
  "upsc-16-2026": {
    "heading": "Vacancy and qualification details by post",
    "facts": [
      [
        "Advertisement",
        "16/2026, published 26 December 2026"
      ],
      [
        "Stated application period",
        "14 January–3 February 2027; closes at 6 pm IST"
      ],
      [
        "Junior Scientific Officer (Psychology)",
        "Vacancy 26121601426: 3 posts, Railway Board. Age 30 for UR, subject to applicable relaxation."
      ],
      [
        "JSO essential qualifications",
        "Master’s in Psychology or equivalent and two years of the relevant practical experience specified in the advertisement."
      ],
      [
        "Veterinary Officer",
        "Vacancy 26121602126: 14 posts, Delhi Development Department. Age 35 for UR/EWS, 40 for SC, with applicable relaxation."
      ],
      [
        "Veterinary Officer essential qualifications",
        "Recognised veterinary qualification under the specified statutory schedules and Veterinary Council registration."
      ],
      [
        "Application fee",
        "₹25, except women, SC/ST and eligible PwBD applicants; check official exemption conditions."
      ]
    ],
    "context": "The two jobs have different qualification and experience conditions. Meeting a general age threshold does not establish eligibility for either job. The Commission assesses eligibility against the stated closing date, and each vacancy has more detailed reservation, relaxation, equivalence and disability-suitability provisions. Use the role’s precise vacancy number, not just its title.",
    "checklist": [
      "Identify the vacancy number and read the essential conditions for that specific role before preparing an application.",
      "Compare your qualification, experience and relevant category documentation with the official clauses and eligibility date.",
      "Complete the account and common form steps through the Commission’s own portal, and use the notified period for the vacancy-specific form.",
      "Confirm the submission reference, required fee or exemption and retain the official confirmation privately. Check corrigenda before relying on any saved advertisement."
    ],
    "limitations": "This summary does not reproduce the reservation matrix, relaxation provisions or every qualification exception. Read the full advertisement before deciding eligibility.",
    "reference": "UPSC Advertisement 16/2026, pages 1–5 (posts), 7–8 (application and deadline), 16–17 (fee).",
    "reviewedSource": "[[\"agency\",\"Union Public Service Commission\"],[\"cutoffTime\",\"18:00\"],[\"deadline\",\"2027-02-03\"],[\"deadlineText\",\"3 February 2027, 6 pm IST\"],[\"eligibility\",\"Post-specific qualifications, age, experience and reservation requirements; read the vacancy number in the advertisement.\"],[\"id\",\"upsc-16-2026\"],[\"kind\",\"job\"],[\"nextStep\",\"Select the relevant post, read its essential criteria and apply through the Commission’s portal during the stated application window. Check corrigenda first.\"],[\"publishedAt\",\"2026-12-26\"],[\"scope\",\"central\"],[\"sourceUrl\",\"https://www.upsc.gov.in/uploads/2026/12/AdvtNo-16-2026-Engl-241226.pdf#page=1\"],[\"startDate\",\"2027-01-14\"],[\"summary\",\"The Commission published direct recruitment posts on 26 December. The application window is scheduled to begin on 14 January, including Junior Scientific Officer (Psychology) in Railway Board.\"],[\"timing\",\"window\"],[\"title\",\"UPSC recruitment advertisement 16/2026\"],[\"windowLabel\",\"Application period\"]]",
    "detailReviewedAt": "2026-12-30"
  },
  "cuet-pg-2027-application": {
    "heading": "Application dates and tentative exam timeline",
    "facts": [
      [
        "Regular submission and fee",
        "21 December 2026–11 January 2027, ending 11:50 pm IST"
      ],
      [
        "Late submission",
        "12–15 January 2027, ending 11:50 pm IST; ₹500 late fee under notice conditions"
      ],
      [
        "Correction",
        "16–18 January 2027, ending 11:50 pm IST"
      ],
      [
        "Tentative city and admit-card dates",
        "10 February and 23 February 2027, respectively"
      ],
      [
        "Tentative exam start",
        "2 March 2027 onward; exact paper date and shift on the admit card"
      ],
      [
        "Programme eligibility",
        "Depends on the chosen participating university, course and test paper"
      ]
    ],
    "context": "A CUET PG test application is separate from satisfying an institution’s admission requirements. Taking the test does not automatically create a university application or guarantee admission. Use the information bulletin to identify the required test paper, and confirm the intended institution’s current programme criteria before payment. The published schedule labels future dates tentative.",
    "checklist": [
      "Choose your target postgraduate programme and university first, then check its eligibility and the required test-paper code.",
      "Confirm the ordinary fee and permitted test-paper combinations in the bulletin. The extra late fee is not the usual application charge.",
      "Use the official profile and application instructions, submit only one application and retain its confirmation privately.",
      "Review your paper selections, fee receipt and any correction opportunity. Check the city and admission notices before making exam-day arrangements."
    ],
    "limitations": "This summary does not establish personal admission eligibility or general category fee amounts. Check the current bulletin and chosen institution.",
    "reference": "NTA CUET PG application notice dated 21 December 2026, pages 1–2.",
    "reviewedSource": "[[\"agency\",\"National Testing Agency\"],[\"cutoffTime\",\"23:50\"],[\"deadline\",\"2027-01-11\"],[\"deadlineText\",\"11 January 2027, 11:50 pm IST (regular)\"],[\"eligibility\",\"Applicants seeking postgraduate admission; participating institutions set programme-specific admission criteria.\"],[\"id\",\"cuet-pg-2027-application\"],[\"kind\",\"exam-application\"],[\"nextStep\",\"Read the information bulletin, choose the correct test paper and verify your intended university’s eligibility. Submit on the official NTA portal; confirm any revised dates.\"],[\"publishedAt\",\"2026-12-21\"],[\"scope\",\"exam\"],[\"sourceUrl\",\"https://www.nta.gov.in/cms/uploads/Public_Notice_CUET_PG_2027_b46bf3ff7a.pdf#page=1\"],[\"startDate\",\"2026-12-21\"],[\"summary\",\"NTA announced postgraduate entrance applications from 21 December. The regular application and fee deadline is 11 January, with a separate late-fee window proposed for 12–15 January.\"],[\"timing\",\"window\"],[\"title\",\"CUET PG 2027 applications\"],[\"windowLabel\",\"Regular application period\"]]",
    "detailReviewedAt": "2026-12-30"
  },
  "upsc-cbi-dsp-ldce-2027": {
    "heading": "Departmental eligibility and separate submission deadlines",
    "facts": [
      [
        "Notice",
        "CBI DSP Limited Departmental Competitive Examination 2027"
      ],
      [
        "Stated online close",
        "5 January 2027, 6 pm IST"
      ],
      [
        "Tentative vacancies",
        "14: UR 12, SC 1, ST 1; departmental rules apply"
      ],
      [
        "Hard-copy routing",
        "Receipt at CBI headquarters by 20 January, onward receipt at UPSC by 11 February 2027"
      ],
      [
        "Scheduled exam",
        "27–28 February 2027 in New Delhi"
      ],
      [
        "Scope",
        "Only specified CBI departmental candidates; not an open public application"
      ]
    ],
    "context": "The limited departmental examination is for the eligible employees covered by its rules. The online submission and departmental hard-copy routing are two different requirements. An online confirmation by itself does not establish eligibility or confirm that departmental forwarding has been completed. Check the official rules for qualifying service, required certification, standards and other eligibility conditions.",
    "checklist": [
      "Read the CBI DSP 2027 examination notice and accompanying departmental rules rather than a generic recruitment listing.",
      "Confirm your cadre and service eligibility with the prescribed official instructions before filling the examination-specific form.",
      "Submit the official online application in time, then follow the notice’s departmental certification and hard-copy routing instructions and dates.",
      "Retain the submission confirmation privately and check subsequent admission instructions. The issuing authority determines final eligibility."
    ],
    "limitations": "Exact service-length, age and detailed eligibility conditions require the full departmental rules. This is not a general recruitment application.",
    "reference": "UPSC CBI DSP LDCE examination notice of 16 December 2026, pages 3–4.",
    "reviewedSource": "[[\"agency\",\"Union Public Service Commission\"],[\"cutoffTime\",\"18:00\"],[\"deadline\",\"2027-01-05\"],[\"deadlineText\",\"5 January 2027, 6 pm IST\"],[\"eligibility\",\"Only the departmental CBI candidates specified by the rules, not general applicants.\"],[\"id\",\"upsc-cbi-dsp-ldce-2027\"],[\"kind\",\"job\"],[\"nextStep\",\"Eligible departmental candidates should check the 16 December notice and route the required application through the prescribed official channel.\"],[\"publishedAt\",\"2026-12-16\"],[\"scope\",\"departmental\"],[\"sourceUrl\",\"https://www.upsc.gov.in/active-examinations/cbi-dsp-ldce-3/\"],[\"startDate\",\"2026-12-16\"],[\"summary\",\"The limited departmental competitive examination concerns CBI Deputy Superintendent of Police vacancies. It is not a general public recruitment opening.\"],[\"timing\",\"window\"],[\"title\",\"CBI DSP departmental examination 2027\"],[\"vacancy\",\"14 tentative vacancies stated in the 16 December examination notice; departmental rules apply.\"],[\"windowLabel\",\"Online application period\"]]",
    "detailReviewedAt": "2026-12-30"
  }
};
// Every substantive field is bound to the reviewed detail. A normal unchanged
// source recheck may advance checkedAt independently of the detail review.
type SourceIdentity={id:string;publishedAt:string;checkedAt:string};
const dateOk=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
export function actionDetailSourceStamp(n:SourceIdentity){
 return JSON.stringify(Object.entries(n).filter(([key,v])=>key!=='checkedAt'&&v!==undefined).sort(([a],[b])=>a.localeCompare(b,'en')));
}
function validStamp(stamp:string,id:string){
 if(typeof stamp!=='string'||stamp.length>8000)return false;
 try{
  const fields=JSON.parse(stamp);
  return Array.isArray(fields)&&fields.every(x=>Array.isArray(x)&&x.length===2&&typeof x[0]==='string'&&typeof x[1]==='string')&&new Set(fields.map(x=>x[0])).size===fields.length&&fields.some(x=>x[0]==='id'&&x[1]===id)&&!fields.some(x=>x[0]==='checkedAt');
 }catch{return false;}
}
export function validateActionDetails(details:Readonly<Record<string,NoticeDetail>>){
 const checked=new Set<string>();
 const textOk=(v:unknown,min=1)=>typeof v==='string'&&v.trim().length>=min&&v.length<=2000&&!/https?:\/\/|<\/?[a-z]/i.test(v);
 for(const [id,d] of Object.entries(details)){
  if(!/^[a-z0-9-]+$/.test(id)||!d||!validStamp(d.reviewedSource,id)||!dateOk(d.detailReviewedAt)||!textOk(d.heading)||!textOk(d.context,50)||!textOk(d.limitations,20)||!textOk(d.reference,15)||!Array.isArray(d.facts)||d.facts.length<3||!Array.isArray(d.checklist)||d.checklist.length<3)throw Error('Unverified or incomplete notice detail: '+id);
  const labels=new Set<string>();
  for(const fact of d.facts){if(!Array.isArray(fact)||fact.length!==2||!textOk(fact[0])||!textOk(fact[1])||labels.has(fact[0]))throw Error('Invalid notice fact: '+id);labels.add(fact[0]);}
  for(const step of d.checklist)if(!textOk(step,25))throw Error('Invalid checklist step: '+id);
  if(new Set(d.checklist).size!==d.checklist.length)throw Error('Repeated notice checklist: '+id);
  if([d.context,d.limitations,...d.facts.flat(),...d.checklist].join(' ').trim().split(/\s+/).length<150)throw Error('Thin notice detail: '+id);
  const signature=d.context+'\n'+d.checklist.join('\n');if(checked.has(signature))throw Error('Duplicate notice detail: '+id);checked.add(signature);
 }
}
export function actionDetailFor(n:SourceIdentity,details:Readonly<Record<string,NoticeDetail>>=actionDetails){
 const d=Object.hasOwn(details,n.id)?details[n.id]:undefined;
 // A missing or edited source record has no detail route or link until its
 // independently reviewed overlay is updated. Other current notices still build.
 return d&&dateOk(n.checkedAt)&&dateOk(n.publishedAt)&&Date.parse(n.checkedAt)>=Date.parse(d.detailReviewedAt)&&Date.parse(d.detailReviewedAt)>=Date.parse(n.publishedAt)&&d.reviewedSource===actionDetailSourceStamp(n)?d:undefined;
}
export function actionDetailHref(n:SourceIdentity,details:Readonly<Record<string,NoticeDetail>>=actionDetails){return actionDetailFor(n,details)?'/updates/'+n.id+'/':undefined;}
export function actionDetailEntries<T extends SourceIdentity>(notices:readonly T[],details:Readonly<Record<string,NoticeDetail>>=actionDetails){
 validateActionDetails(details);return notices.flatMap(notice=>{const detail=actionDetailFor(notice,details);return detail?[{notice,detail}]:[]});
}
