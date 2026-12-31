import {manualDetails} from './manual-notices.ts';
// Original, manually reviewed source-specific detail overlays. The action register
// owns the official URLs, dates, issuer, scope, summary and current status.
export type NoticeDetail={heading:string;facts:readonly (readonly [label:string,value:string])[];context:string;checklist:readonly string[];limitations:string;reference:string;reviewedSource:string;detailReviewedAt:string};
const curatedActionDetails:Readonly<Record<string,NoticeDetail>>={
  "acc-cee-2027-admit-card": {
    "heading": "Admit card release and test day details",
    "facts": [
      [
        "Test date and session",
        "Monday, 4 January 2027, noon–3 pm IST; computer-based test."
      ],
      [
        "Release",
        "28 December 2026"
      ],
      [
        "Entries",
        "ACC (10+2)-136, SCO Ser 61/Med (NT), PC (SL), and ACC Graduate 136 as named in the signed 28 December notice."
      ],
      [
        "Download",
        "The notice identifies exams.nta.nic.in/acccee/ and requires the application number and password. Access the official exam page below."
      ],
      [
        "Admit card conditions",
        "Online issue only; no postal delivery. Card is provisional and does not establish final eligibility."
      ],
      [
        "Helpdesk",
        "011-40759000 (8 am–10 pm), 1800 180 4747 (all hours), or acccee@nta.ac.in."
      ]
    ],
    "context": "Use the card for your own assigned centre and reporting instructions, not just the published three-hour test session. The public notice specifies the admission document is provisional, and eligibility will be assessed at later selection stages. Do not make handwritten changes to the card or damage it.",
    "checklist": [
      "Choose the January 2027 ACC admit-card link from the official exam page and sign in there using your registered application number and password.",
      "Download the card and verify its identifying particulars, assigned venue, reporting time and instructions; keep a clean printed copy.",
      "If any details are wrong or download fails, contact the NTA helpdesk rather than altering the document or sharing credentials with a third party.",
      "Bring the card and the documents it instructs you to carry. Preserve the original copy after the examination."
    ],
    "limitations": "The signed notice gives the overall exam session, not your personal reporting time, seat, venue or proof requirements. These are on the individual card.",
    "reference": "Source: National Testing Agency, Government of India. Signed ACC CEE admit-card notice, 28 December 2026, p1.",
    "reviewedSource": "[[\"agency\",\"National Testing Agency\"],[\"deadline\",\"2027-01-04\"],[\"deadlineText\",\"4 January 2027 (exam date; not an application deadline)\"],[\"eligibility\",\"Registered candidates for the named ACC CEE examination only.\"],[\"id\",\"acc-cee-2027-admit-card\"],[\"kind\",\"admit-card\"],[\"nextStep\",\"Use the ACC candidate service with your application number and password; preserve the downloaded card without altering any entry.\"],[\"publishedAt\",\"2026-12-28\"],[\"scope\",\"exam\"],[\"sourceUrl\",\"https://nta.ac.in/Download/Notice/Notice_20261228203515.pdf#page=1\"],[\"summary\",\"The 28 December NTA notice confirms admit cards for the January 2027 Army Cadet College entrance examination. The computer-based test is scheduled for 4 January, noon to 3 pm.\"],[\"supportingUrl\",\"https://www.nta.gov.in/exams/acc-cee/\"],[\"timing\",\"released\"],[\"title\",\"ACC CEE January 2027 admit card release\"],[\"windowLabel\",\"Exam scheduled\"]]",
    "detailReviewedAt": "2026-12-30"
  },
  "cmat-2027-correction": {
    "heading": "CMAT 2027 correction rules: what can and cannot change",
    "facts": [
      [
        "Correction dates and time",
        "29–31 December 2026; submit by 11:50 pm IST on 31 December."
      ],
      [
        "Previous dates",
        "The initial 26–28 December window was replaced by the revised dates in the 20 December extension."
      ],
      [
        "Locked fields",
        "Registered phone and email, both residential addresses, emergency contact information and the candidate photo cannot be edited."
      ],
      [
        "Choose only one name field",
        "The applicant may fix their own name, their father's name or their mother's name, but not more than one of these three."
      ],
      [
        "Other permitted changes",
        "Class 10 and 12 (or equivalent) education records; bachelor’s degree details; birth date; gender; category; signature."
      ],
      [
        "Disability subcategory",
        "PwBD or subcategory details may be changed only if UDID verification has not already occurred."
      ],
      [
        "Exam location choices",
        "All four city preferences can be revised, using the existing permanent and present addresses. The addresses themselves remain locked."
      ],
      [
        "Hatti community provision",
        "Previously General-category applicants from the Hatti community in the Trans-Giri area of Sirmaur, Himachal Pradesh, may switch to ST if eligible and presenting a valid ST certificate from the competent authority."
      ],
      [
        "Fee and payment",
        "If the correction increases the applicable fee, the extra amount must be paid by card, net banking or UPI. The correction is effective only after required payment. No refund for a change that reduces the fee."
      ],
      [
        "Final submission",
        "One correction submission only; the form locks after submission. NTA states it will not accept further edits after the deadline."
      ],
      [
        "Exam date",
        "11 February 2027, computer-based test."
      ],
      [
        "Candidate service",
        "The notice names cmat.nta.nic.in. Open the CMAT page on the NTA central site using the official links below, then follow its correction link."
      ],
      [
        "NTA helpdesk",
        "011-40759000 or 011-69227700; cmat@nta.ac.in."
      ]
    ],
    "context": "The ₹500 late-application surcharge mentioned in the 20 December extension relates to late registration, not a universal correction charge. Annexure 1 describes a separate fee difference when a permitted edit affects the amount owed. The special Hatti provision implements the Himachal Pradesh High Court order dated 28 November 2026 in CWP 8301/2023 and related cases, and does not remove the certificate and eligibility conditions.",
    "checklist": [
      "Sign in to the existing CMAT application on the official candidate service, not a new registration form.",
      "Prepare correct details and required proof for a permitted edit. Choose at most one of the three name fields if correcting a name; keep locked fields unchanged.",
      "Review all intended changes together, including city preferences and valid category documents if applicable. Pay the additional fee if the candidate service requires it.",
      "Submit once before 31 December at 11:50 pm IST. Save the updated confirmation and payment receipt privately; the form will be frozen."
    ],
    "limitations": "NTA decides whether a candidate’s documents and eligibility satisfy its rules. The specific additional fee depends on the change; no fixed correction charge is stated. SarkarPe does not collect candidate credentials or documents.",
    "reference": "Source: National Testing Agency, Government of India. Signed public notice dated 28 December 2026, p1 and Annexure 1 on p2; revised schedule of 20 December 2026.",
    "reviewedSource": "[[\"agency\",\"National Testing Agency\"],[\"cutoffTime\",\"23:50\"],[\"deadline\",\"2026-12-31\"],[\"deadlineText\",\"31 December 2026, 11:50 pm IST\"],[\"eligibility\",\"Registered CMAT 2027 candidates; only the fields in Annexure 1 may be corrected.\"],[\"id\",\"cmat-2027-correction\"],[\"kind\",\"correction\"],[\"nextStep\",\"Sign in to your existing account on the official CMAT candidate portal. Check the categories of permitted and locked fields below, pay any required difference and submit once.\"],[\"publishedAt\",\"2026-12-28\"],[\"scope\",\"exam\"],[\"sourceUrl\",\"https://nta.ac.in/Download/Notice/Notice_20261228183106.pdf#page=1\"],[\"startDate\",\"2026-12-29\"],[\"summary\",\"NTA’s 28 December notice sets a one-time CMAT correction window for 29–31 December, including permitted changes to educational details, category and examination city choices. The examination is scheduled for 11 February 2027.\"],[\"supportingUrl\",\"https://www.nta.gov.in/exams/cmat/\"],[\"timing\",\"window\"],[\"title\",\"CMAT 2027 application correction window\"],[\"windowLabel\",\"Correction period\"]]",
    "detailReviewedAt": "2026-12-30"
  },
  "swayam-2026-imb26-city": {
    "heading": "SWAYAM city slip: course IMB26_MG250",
    "facts": [
      [
        "Course",
        "IMB26_MG250 only, July 2026 semester"
      ],
      [
        "Exam dates",
        "7, 8 and 9 January 2027"
      ],
      [
        "Release",
        "27 December 2026; advance city slip"
      ],
      [
        "Download",
        "The notice names exams.nta.nic.in/swayam/; use your application number and password."
      ],
      [
        "Admit card",
        "Separate issue; this document is only the advance allocation of the city for travel planning."
      ],
      [
        "Helpdesk",
        "NTA 011-40759000 or swayam@nta.ac.in."
      ]
    ],
    "context": "A city slip identifies the allocated examination city so registered candidates can plan travel. It does not establish the centre address, reporting time or permission to sit the test. This notice is specifically for the named course code: other SWAYAM courses may have different schedules.",
    "checklist": [
      "Check that IMB26_MG250 matches your registration before using the January dates.",
      "Follow the official notice to the candidate service and sign in privately with the application number and password to obtain your city slip.",
      "Use the allocated city to plan travel, but wait for the separate admit card before selecting the final centre or reporting time.",
      "Contact the stated NTA helpdesk if the slip is missing, rather than sending credentials through another website."
    ],
    "limitations": "Nothing here establishes your personal city allocation or final admit-card release date. Other courses are not covered by this notice.",
    "reference": "Source: National Testing Agency, Government of India. Signed SWAYAM city notice, 27 December 2026, p1; earlier date notice of 5 December.",
    "reviewedSource": "[[\"agency\",\"National Testing Agency\"],[\"deadline\",\"2027-01-09\"],[\"deadlineText\",\"7–9 January 2027 (exam days)\"],[\"eligibility\",\"Registered candidates for course IMB26_MG250, not all SWAYAM courses.\"],[\"id\",\"swayam-2026-imb26-city\"],[\"kind\",\"city-slip\"],[\"nextStep\",\"Sign in to the SWAYAM candidate service using your application number and password to download the allocated city slip. The admit card will be issued separately; a city slip is not an admit card.\"],[\"publishedAt\",\"2026-12-27\"],[\"scope\",\"exam\"],[\"sourceUrl\",\"https://nta.ac.in/Download/Notice/Notice_20261227220512.pdf#page=1\"],[\"summary\",\"NTA’s 27 December notice says the advance city slip is available for course IMB26_MG250 only. The course examinations are scheduled for 7–9 January 2027; the separate admit card is not included.\"],[\"supportingUrl\",\"https://www.nta.gov.in/cms/uploads/Public_Notice_SWAYAM_Exam_Date_IMB_26_MG_250_05122026_c1e82a97a4.pdf#page=1\"],[\"timing\",\"released\"],[\"title\",\"SWAYAM July 2026 exam city slip: IMB26_MG250\"],[\"windowLabel\",\"Exam scheduled\"]]",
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
        "Master’s in Psychology or equivalent plus two years of relevant practical experience. The notice includes psychology, aptitude/personality testing, occupational counselling and candidate selection work in the specified institutions."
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
      ],
      [
        "Pay levels (7th CPC)",
        "Junior Scientific Officer: Level 8. Veterinary Officer: Level 10 plus non-practising allowance (NPA)."
      ],
      [
        "Selection",
        "UPSC may shortlist on qualifications and experience or use a Recruitment Test followed by interview. A fixed test date or post syllabus is not specified in this advertisement."
      ],
      [
        "Eligibility date",
        "Check each condition by the 3 February application closing date."
      ],
      [
        "Reservation breakdown",
        "JSO: 3 UR posts (one horizontal PwBD reservation for eligible deaf or hard-of-hearing applicants). Veterinary Officer: 9 UR, 2 EWS and 3 SC posts."
      ],
      [
        "Work location and probation",
        "JSO: New Delhi headquarters with possible posting elsewhere in India; two years’ probation. Veterinary Officer: Delhi, one year’s probation; private veterinary practice is not allowed."
      ],
      [
        "Application numbers",
        "A shared Universal Registration Number (URN) is used for UPSC recruitment. Each vacancy application has its own application number; keep both privately."
      ],
      [
        "Printout and documents",
        "Keep the submitted form and relevant qualification, experience and registration records for any interview. Do not mail a printout of this direct recruitment application to UPSC."
      ]
    ],
    "context": "These are two different jobs. A Psychology postgraduate should check the JSO experience condition; a Veterinary Officer applicant needs a recognized veterinary qualification and registration. Age relaxations and disability suitability depend on the specific vacancy and category. All eligibility requirements are assessed on 3 February 2027, the application closing date.",
    "checklist": [
      "Choose the correct vacancy number: 26121601426 for Junior Scientific Officer or 26121602126 for Veterinary Officer.",
      "Prepare the degree, qualifying experience or veterinary registration proof required for that job. Check any reservation or age relaxation evidence you need.",
      "Create or use your UPSC account, complete the common registration and application sections, then fill the job-specific form within the announced dates.",
      "Pay ₹25 if required; women, SC/ST and eligible PwBD applicants are exempt. Keep the submission number and printout. Bring it and required documents if called for interview, rather than mailing it now."
    ],
    "limitations": "The notice does not give a fixed recruitment-test date, role-specific test syllabus or take-home salary. UPSC may use shortlisting or a recruitment test and interview. Exact category and qualification conditions control eligibility.",
    "reference": "UPSC Advertisement 16/2026, pp.1–6 (posts, pay, eligibility, probation), pp.7–10 (registration, dates and selection), pp.14–17 (documents, fee).",
    "reviewedSource": "[[\"age\",\"JSO: UR 30 years. Veterinary Officer: UR/EWS 35, SC 40 years. Official age relaxations apply.\"],[\"agency\",\"Union Public Service Commission\"],[\"cutoffTime\",\"18:00\"],[\"deadline\",\"2027-02-03\"],[\"deadlineText\",\"3 February 2027, 6 pm IST\"],[\"eligibility\",\"Junior Scientific Officer needs a Psychology master’s (or equivalent) and two years of specified relevant experience. Veterinary Officer needs a recognized veterinary qualification and council registration.\"],[\"fee\",\"₹25; women, SC/ST and eligible PwBD applicants exempt.\"],[\"id\",\"upsc-16-2026\"],[\"kind\",\"job\"],[\"nextStep\",\"Select the relevant post, read its essential criteria and apply through the Commission’s portal during the stated application window. Check corrigenda first.\"],[\"publishedAt\",\"2026-12-26\"],[\"qualification\",\"JSO: Psychology master’s or equivalent + two years of qualifying experience. Veterinary Officer: recognized veterinary qualification + council registration.\"],[\"scope\",\"central\"],[\"sourceUrl\",\"https://www.upsc.gov.in/uploads/2026/12/AdvtNo-16-2026-Engl-241226.pdf#page=1\"],[\"startDate\",\"2027-01-14\"],[\"summary\",\"The Commission published direct recruitment posts on 26 December. The application window is scheduled to begin on 14 January, including Junior Scientific Officer (Psychology) in Railway Board.\"],[\"timing\",\"window\"],[\"title\",\"UPSC recruitment advertisement 16/2026\"],[\"vacancy\",\"17 posts: 3 Junior Scientific Officer (Psychology) and 14 Veterinary Officer.\"],[\"windowLabel\",\"Application period\"]]",
    "detailReviewedAt": "2026-12-30"
  },
  "cuet-pg-2027-application": {
    "heading": "Application dates, eligibility, fees and tentative exam timeline",
    "facts": [
      [
        "Regular submission and fee (announced schedule)",
        "21 December 2026–11 January 2027, ending 11:50 pm IST"
      ],
      [
        "Late submission and fee (announced schedule)",
        "12–15 January 2027, ending 11:50 pm IST; ₹500 late fee under notice conditions"
      ],
      [
        "Correction (announced schedule)",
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
      ],
      [
        "Eligibility basics",
        "Bachelor’s degree/equivalent passed or in the final year; individual university programme criteria apply."
      ],
      [
        "Paper selection",
        "Up to four test papers, matched to the programme and institution’s paper codes."
      ],
      [
        "Exam duration",
        "90 minutes per paper according to the 2027 bulletin."
      ],
      [
        "Ordinary fee: up to two papers",
        "General ₹1,400; Gen-EWS/OBC-NCL ₹1,200; SC/ST/third gender ₹1,100; PwD/PwBD ₹1,000; outside India ₹7,000."
      ],
      [
        "Each additional paper",
        "General ₹700; Gen-EWS/OBC-NCL/SC/ST/third gender/PwD/PwBD ₹600; outside India ₹3,500. Applicable bank processing charges and GST are extra."
      ],
      [
        "Application route",
        "My NTA profile → CUET PG 2027 → Apply. A separate university admission application is not replaced by the NTA exam form."
      ],
      [
        "One application per candidate",
        "Submit one form only. NTA warns of strict action for multiple forms and disqualification for noncompliance with application instructions. Its FAQ explains the limited good-faith duplicate exception: NTA retains the successfully paid form; appearing under multiple application numbers is treated as unfair means."
      ]
    ],
    "context": "The examination is one route to postgraduate admission at participating institutions; not every programme uses the same paper or qualification. The bulletin lists applicable base and per-paper fees, and a ₹500 additional late fee. NTA labels the published future schedule tentative; later notices may revise these dates.",
    "checklist": [
      "Identify your intended university, degree programme and required test-paper codes. Select no more than four papers.",
      "Sign in to your My NTA profile on the official NTA service and select CUET PG 2027. Complete one application only, follow the instructions and check every field before final submission.",
      "Pay the applicable category and test-paper fee using the available online payment gateway; submit and complete payment by 11 January at 11:50 pm IST, or by 15 January at 11:50 pm IST if using the stated late-fee window. Save the generated confirmation page privately.",
      "If needed, use the stated 16–18 January correction window before 11:50 pm IST on 18 January. Check future city and admission notices for the paper-specific exam date and shift."
    ],
    "limitations": "University-specific subject criteria and the exact paper date, centre and shift are not determined by the general schedule. The current bulletin and university’s admission requirements govern those details.",
    "reference": "Source: National Testing Agency, Government of India. 21 December 2026 public notice, pp1–2; CUET PG 2027 information bulletin, physical p5 (fees and dates), application procedure pp70–71; 2027 NTA FAQ p3; NTA CUET PG exam page.",
    "reviewedSource": "[[\"agency\",\"National Testing Agency\"],[\"cutoffTime\",\"23:50\"],[\"deadline\",\"2027-01-11\"],[\"deadlineText\",\"11 January 2027, 11:50 pm IST (regular)\"],[\"eligibility\",\"Applicants seeking postgraduate admission; participating institutions set programme-specific admission criteria.\"],[\"id\",\"cuet-pg-2027-application\"],[\"kind\",\"exam-application\"],[\"nextStep\",\"Select your institution and required test paper, sign in to My NTA and choose CUET PG 2027. Pay the applicable category fee and save the confirmation page.\"],[\"publishedAt\",\"2026-12-21\"],[\"scope\",\"exam\"],[\"sourceUrl\",\"https://www.nta.gov.in/cms/uploads/Public_Notice_CUET_PG_2027_b46bf3ff7a.pdf#page=1\"],[\"startDate\",\"2026-12-21\"],[\"summary\",\"NTA announced postgraduate entrance applications from 21 December. The regular application and fee deadline is 11 January, with a separate late-fee window proposed for 12–15 January.\"],[\"supportingUrl\",\"https://nta.gov.in/cms/uploads/Information_Bulletion_of_CUET_PG_2027_e9d18801d9.pdf#page=5\"],[\"timing\",\"window\"],[\"title\",\"CUET PG 2027 applications\"],[\"windowLabel\",\"Regular application period\"]]",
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
      ],
      [
        "Pay, fee and age",
        "Not specified in the reviewed notice summary. Confirm the applicable service rules and official application instructions."
      ],
      [
        "Selection and syllabus",
        "The notice refers eligible departmental candidates to the Department of Personnel and Training examination rules in the Gazette of India dated 16 December 2026 for the scheme, syllabus, qualifying service and physical standards."
      ],
      [
        "Photo ID and records",
        "Keep one official photo ID and documents supporting your age and qualification. The notice asks you to enter the ID details during registration and carry that same ID to the exam."
      ],
      [
        "Photo and signature",
        "The common application requires an uploaded photo and a live photo. Follow the portal instructions for three clear signatures, one below the other, in black ink on white paper."
      ],
      [
        "Editing registration",
        "UPSC allows one update to the registration profile; changes do not alter an application already submitted."
      ],
      [
        "Admit card",
        "Eligible candidates are to receive an online admit card on the last working day of the week before the exam. No postal card; issuance does not prove final eligibility."
      ],
      [
        "Help during the application",
        "UPSC helpline 011-24041001 or 011-40303444, 9 am–8 pm on working days during the application window; email upscsoap@nic.in."
      ]
    ],
    "context": "This exam is only for eligible CBI department employees, not general applicants. There are two separate deadlines: submit online by 5 January and have the certified paper copy received by CBI headquarters by 20 January. CBI then forwards it to UPSC by 11 February. An online confirmation does not mean your department has forwarded the certified copy.",
    "checklist": [
      "Check that your current CBI service category qualifies under the departmental rules dated 16 December 2026.",
      "Keep the required identity, age and qualification proof ready. Complete the common form, live photo and exam-specific application on the official portal.",
      "Submit by 6 pm on 5 January. Have the appropriate authority certify and route the printed copy so it reaches CBI headquarters by 20 January, for forwarding to UPSC by 11 February.",
      "Keep the confirmation privately. Check the official portal for the electronic admit card before the 27–28 February examination in New Delhi; bring the official ID and documents listed on the card."
    ],
    "limitations": "The detailed service-length and age eligibility, fee, pay, syllabus and physical standards must be checked in the applicable departmental rules. The public notice is not a general recruitment invitation.",
    "reference": "UPSC CBI DSP LDCE notice dated 16 December 2026, pp.1–5 (registration, scope, vacancies, dates, card, helpdesk); cited departmental Gazette rules.",
    "reviewedSource": "[[\"agency\",\"Union Public Service Commission\"],[\"cutoffTime\",\"18:00\"],[\"deadline\",\"2027-01-05\"],[\"deadlineText\",\"5 January 2027, 6 pm IST\"],[\"eligibility\",\"Only the departmental CBI candidates specified by the rules, not general applicants.\"],[\"id\",\"upsc-cbi-dsp-ldce-2027\"],[\"kind\",\"job\"],[\"nextStep\",\"Eligible departmental candidates should check the 16 December notice and route the required application through the prescribed official channel.\"],[\"publishedAt\",\"2026-12-16\"],[\"scope\",\"departmental\"],[\"sourceUrl\",\"https://www.upsc.gov.in/active-examinations/cbi-dsp-ldce-3/\"],[\"startDate\",\"2026-12-16\"],[\"summary\",\"The limited departmental competitive examination concerns CBI Deputy Superintendent of Police vacancies. It is not a general public recruitment opening.\"],[\"supportingUrl\",\"https://www.upsc.gov.in/uploads/2026/11/Notif-CBI-DSP-LDCE-2027-Engl-161226.pdf#page=1\"],[\"timing\",\"window\"],[\"title\",\"CBI DSP departmental examination 2027\"],[\"vacancy\",\"14 tentative vacancies stated in the 16 December examination notice; departmental rules apply.\"],[\"windowLabel\",\"Online application period\"]]",
    "detailReviewedAt": "2026-12-30"
  },
  "upsc-15-2026-assistant-legislative-counsel": {
    "heading": "Assistant Legislative Counsel: eligibility, pay and application",
    "facts": [
      [
        "Vacancy number",
        "26121501212 · Grade IV Indian Legal Service, Legislative Department, Ministry of Law and Justice."
      ],
      [
        "Vacancies",
        "8 (UR 4, EWS 1, OBC 2, SC 1); one of the eight is reserved for the specified PwBD category."
      ],
      [
        "Salary / pay level",
        "Level 11 of the 7th CPC pay matrix; take-home pay is not specified."
      ],
      [
        "Age",
        "Upper limits: UR/EWS 40, OBC 43, SC 45 years. Applicable disability and other relaxations are governed by the official rules."
      ],
      [
        "Qualification",
        "Recognised Law degree or equivalent, plus one of the listed service, experience or legal-practitioner routes."
      ],
      [
        "Eligibility alternatives",
        "At least seven years in State Judicial Service, a qualifying superior State legal post or Central Government legal affairs; or a Master's in Law with at least five years' law teaching/research; or a qualified legal practitioner aged at least 30 under the specified definition. See notes governing how service and practice periods count."
      ],
      [
        "Application fee",
        "₹25; women, SC/ST and eligible PwBD candidates exempt."
      ],
      [
        "Application window",
        "12 December 2026 to 1 January 2027, closing 6 pm IST."
      ],
      [
        "Selection",
        "UPSC may shortlist based on qualifications and experience or a Recruitment Test. Selection may be interview alone or test followed by interview, as decided by UPSC."
      ],
      [
        "Syllabus",
        "A fixed post-specific test syllabus or exam date is not specified in this advertisement. Follow subsequent UPSC test notices."
      ]
    ],
    "context": "This is a specialist legal recruitment, not an entry-level general graduate vacancy. The eight posts are re-advertised under the new vacancy number. A previous application for the corresponding cancelled 12/2026 item cannot be treated as a submitted application for the new vacancy. Legislative drafting experience is a desirable qualification; it is not a substitute for the essential qualification and qualifying route.",
    "checklist": [
      "Read the new vacancy notice and distinguish your exact legal-service or legal-practice route before submitting an application.",
      "Check your age, qualifications and experience as at the closing date and the reservation/suitability conditions applicable to your category.",
      "Prepare equivalent qualifications and evidence of periods of practice or legal service as the notice requires, rather than relying simply on job titles.",
      "Use only the application portal linked by UPSC; select the new vacancy number, review fee or exemption, submit within the stated window and retain the confirmation privately."
    ],
    "limitations": "The official notice contains full definitions of legal practitioner and superior post, the experience-combination rules, reservation/suitability tables, relaxation and discretionary shortlisting provisions. Read those before determining personal eligibility. No take-home salary or specific test date is promised.",
    "reference": "UPSC Advertisement 15/2026, pp.1–3 vacancy, reservation, qualifications and pay; pp.7–8 selection; pp.14–15 deadline and fee; cancellation/re-advertisement note.",
    "reviewedSource": "[[\"age\",\"Upper age limits: UR/EWS 40, OBC 43, SC 45 years; other applicable concessions and route-specific requirements are in the notice.\"],[\"agency\",\"Union Public Service Commission\"],[\"cutoffTime\",\"18:00\"],[\"deadline\",\"2027-01-01\"],[\"deadlineText\",\"1 January 2027, 6 pm IST\"],[\"educationTags\",[\"graduate\",\"postgraduate\"]],[\"eligibility\",\"Applicants meeting the legal qualification and one of the experience or practitioner conditions in the full advertisement.\"],[\"fee\",\"₹25, with women, SC/ST and eligible PwBD applicants exempt.\"],[\"id\",\"upsc-15-2026-assistant-legislative-counsel\"],[\"kind\",\"job\"],[\"nextStep\",\"Select vacancy 26121501212 in the UPSC portal, use the new advertisement and confirm eligibility. Do not reuse an earlier cancelled application.\"],[\"publishedAt\",\"2026-12-11\"],[\"qualification\",\"Law degree or equivalent plus one of the specified legal career, experience or practitioner routes. Consult the full alternatives.\"],[\"scope\",\"central\"],[\"sourceUrl\",\"https://www.upsc.gov.in/uploads/2026/12/AdvtNo-15-2026-Engl-111226.pdf#page=1\"],[\"startDate\",\"2026-12-12\"],[\"summary\",\"UPSC re-advertised the eight Assistant Legislative Counsel posts, vacancy number 26121501212. The corresponding advertisement 12/2026 recruitment was cancelled; earlier applicants need to apply afresh.\"],[\"supportingUrl\",\"https://www.upsc.gov.in/advertisements/\"],[\"timing\",\"window\"],[\"title\",\"Assistant Legislative Counsel recruitment • UPSC 15/2026\"],[\"vacancy\",\"8 advertised vacancies, including specified category reservations.\"],[\"windowLabel\",\"Online application period\"]]",
    "detailReviewedAt": "2026-12-30"
  },
  "goa-gssc-05-2026-light-driver": {
    "heading": "Light Vehicle Driver: qualifications and exam stages",
    "facts": [
      [
        "Advertisement",
        "GSSC 05/2026 item 1, dated 14 December 2026."
      ],
      [
        "Vacancies",
        "52 across named departments; UR 29, ST 4, SC 0, OBC 15, EWS 4. Ex-servicemen reservations identified within relevant departmental rows; vacancies may change."
      ],
      [
        "Salary / pay level",
        "Level 2; the notice gives the pay level, not an individual take-home salary."
      ],
      [
        "Qualification",
        "Recognised SSC/Class 10, or recognised ITI/equivalent in relevant trade only where the technical-work condition permits; valid light vehicle driving licence and knowledge of Konkani. Marathi is desirable."
      ],
      [
        "Residence and documents",
        "Valid 15-year residence certificate issued by the competent Goa authority, Goa Employment Exchange registration or valid card, birth certificate and applicable category/qualification evidence under the official instructions."
      ],
      [
        "Age",
        "Maximum 45 years before applicable relaxation; category-specific concessions and overall limits are in the notice."
      ],
      [
        "Deadline verification",
        "Check the Commission portal for revised dates and closing time; the detailed notice does not specify an exact hour."
      ],
      [
        "Application fee",
        "₹200 UR; ₹50 SC/ST; ₹100 OBC/EWS; PwD exempt; online payment only."
      ],
      [
        "Application deadline",
        "4 January 2027 in the detailed notice."
      ],
      [
        "CBT I",
        "60 marks, 75 minutes: English/comprehension 20, numerical ability 10, reasoning 20, Konkani 10."
      ],
      [
        "CBT II",
        "60 marks, 75 minutes: English/comprehension 20, numerical ability 10, reasoning 10, traffic rules and vehicle maintenance 20."
      ],
      [
        "Selection",
        "Two-tier CBT, then qualifying computer proficiency test for item 1 under the 23 December supplementary clause 5.9. Final merit uses CBT II among candidates who qualify as required; check shortlisting rules."
      ]
    ],
    "context": "The 52 posts are distributed across several departments, including eight Driver posts at the Resident Commissioner's Goa Sadan in New Delhi; the specific posting condition is in the detailed advertisement. Do not assume every vacancy guarantees a Goa posting. The 23 December supplementary notice revises the examination shortlisting and proficiency-test provisions, so read both the original and the update.",
    "checklist": [
      "Read item 1 and the departmental reservation rows, including the posting condition for Goa Sadan if applicable.",
      "Check the validity of the driving licence, education route, Konkani ability and the residence/employment registration documents.",
      "Use the Commission's online application instructions, prepare the recent passport-size photograph in the exact prescribed format and pay only the official category fee if applicable.",
      "Review the original and the 23 December supplementary notice before preparing for CBT I, CBT II and the qualifying computer test; follow the official exam-date notice."
    ],
    "limitations": "Exact posting allotment, final vacancy count, relaxation, test timetable and portal closing hour must be confirmed from the Commission. The ITI alternative is conditional; it is not an unconditional substitute for SSC.",
    "reference": "GSSC detailed 05/2026 pp.1–2, 31–34, 41–42; supplementary 23 December pp.1–2 (clauses 5.8–5.9).",
    "reviewedSource": "[[\"age\",\"Maximum 45 years, with applicable official relaxations.\"],[\"agency\",\"Goa Staff Selection Commission\"],[\"deadline\",\"2027-01-04\"],[\"deadlineText\",\"4 January 2027; exact closing time not stated in the detailed notice\"],[\"educationTags\",[\"class10\",\"iti\"]],[\"eligibility\",\"Candidates meeting the driving licence, Konkani and advertised residence/Employment Exchange and qualification requirements.\"],[\"fee\",\"Pay levels 1–3: ₹200 UR; ₹50 SC/ST; ₹100 OBC/EWS; PwD exempt.\"],[\"id\",\"goa-gssc-05-2026-light-driver\"],[\"kind\",\"job\"],[\"nextStep\",\"Read item 1 and the 23 December supplementary notice; confirm residence documents, licence, category and the portal's exact closing time. Submit only through GSSC.\"],[\"publishedAt\",\"2026-12-14\"],[\"qualification\",\"SSC/Class 10 or the recognized ITI/equivalent route where permitted, light vehicle licence and Konkani knowledge.\"],[\"region\",\"Goa\"],[\"scope\",\"state\"],[\"sourceUrl\",\"https://gssc.goa.gov.in/docs/recruitment/candidates/advertisements/advt-no-5-year-2026-dated-14-12-2026.pdf#page=1\"],[\"summary\",\"The detailed Group C advertisement includes Light Vehicle Driver posts across Goa departments. A supplementary notice on 23 December changes selection-test rules and leaves other conditions unchanged.\"],[\"supportingUrl\",\"https://gssc.goa.gov.in/docs/recruitment/candidates/advertisements/supplementary-to-advt-no-5-year-2026-dated-23-12-2026.pdf#page=1\"],[\"timing\",\"window\"],[\"title\",\"Goa Light Vehicle Driver recruitment • GSSC 05/2026\"],[\"vacancy\",\"52 driver posts in the advertisement; vacancies are tentative.\"],[\"windowLabel\",\"Application deadline\"]]",
    "detailReviewedAt": "2026-12-30"
  },
  "goa-gssc-06-2026-food-safety-officer": {
    "heading": "Food Safety Officer: qualifications and exam preparation",
    "facts": [
      [
        "Advertisement",
        "GSSC 06/2026 item 1, dated 15 December 2026."
      ],
      [
        "Vacancies",
        "5: UR 2, ST 1, OBC 2; tentative."
      ],
      [
        "Salary / pay level",
        "Level 5; the notice does not give actual take-home salary."
      ],
      [
        "Essential qualification",
        "Recognised degree in Food Technology, Dairy Technology, Biotechnology, Oil Technology, Agricultural Science, Veterinary Science, Biochemistry, Microbiology, or Medicine; or master's in Chemistry; or another equivalent/recognised qualification notified by the Central Government. Knowledge of Konkani required; Marathi desirable."
      ],
      [
        "Post-selection training",
        "Selected candidates must successfully complete the training specified by the Food Authority at an approved institute."
      ],
      [
        "Residence and documents",
        "Valid 15-year residence certificate issued by the competent Goa authority, Goa Employment Exchange registration or valid card, birth certificate and applicable category/qualification evidence under the official instructions."
      ],
      [
        "Age",
        "Maximum 45 years before applicable relaxation; category-specific concessions and overall limits are in the notice."
      ],
      [
        "Deadline verification",
        "Check the Commission portal for revised dates and closing time; the detailed notice does not specify an exact hour."
      ],
      [
        "Application fee",
        "₹400 UR, ₹100 SC/ST, ₹200 OBC/EWS; PwD exempt. Online only."
      ],
      [
        "Stated deadline",
        "5 January 2027 in the detailed notice; the brief shows a different year. Verify the current official portal/corrigendum before acting."
      ],
      [
        "CBT I",
        "60 marks, 75 minutes: English/comprehension 20, number ability 10, reasoning 20, Konkani 10."
      ],
      [
        "CBT II",
        "80 marks, 100 minutes: English/comprehension 20, number ability 10, reasoning 10, food law and standards, technology, microbiology, chemistry/nutrition, analysis/testing, processing/packaging 40."
      ],
      [
        "Selection",
        "CBT I is for screening; CBT II drives merit. The notice specifies a category/subcategory shortlisting ratio of 15 times the number of posts for CBT II. Read the Konkani passing rule and final merit instructions."
      ]
    ],
    "context": "The role requires a food/science-related or medical qualification from the permitted list and knowledge of Konkani. A generic graduate degree is not sufficient on its own. The detailed notice gives a January 2027 deadline while the brief has a different year; it would be unsafe to state that the portal is open based solely on that date discrepancy. Check the Commission's current corrections before any application fee is paid.",
    "checklist": [
      "Select Food Safety Officer item 1 and compare the named qualification or officially recognised equivalence against your degree before applying.",
      "Check Konkani knowledge, age, Goa residence, employment registration and relevant category documentation using the latest instructions.",
      "Confirm the actual closing time and discrepancy between the detailed and brief advertisement with the Commission's official portal.",
      "Prepare the application and photograph, submit through the official portal only, retain confirmation and use the specific food-safety examination syllabus rather than a generic syllabus."
    ],
    "limitations": "The full qualification alternatives, admission, reservation, relaxation, examination instructions and post-selection training are governed by the Commission. No personal eligibility or live availability is established here.",
    "reference": "GSSC 06/2026 detailed pp.1–3 (eligibility, pay, dates, fee), pp.4–6 (scheme/shortlisting); advertisements listing for the brief discrepancy.",
    "reviewedSource": "[[\"age\",\"Maximum 45 years, with applicable official relaxations.\"],[\"agency\",\"Goa Staff Selection Commission\"],[\"deadline\",\"2027-01-05\"],[\"deadlineText\",\"5 January 2027 in detailed notice; brief year differs, confirm official portal\"],[\"educationTags\",[\"graduate\",\"postgraduate\"]],[\"eligibility\",\"Applicants with listed relevant science, food or medicine qualifications, Konkani knowledge, and the advertised residence and documents.\"],[\"fee\",\"Level 4+: ₹400 UR; ₹100 SC/ST; ₹200 OBC/EWS; PwD exempt.\"],[\"id\",\"goa-gssc-06-2026-food-safety-officer\"],[\"kind\",\"job\"],[\"nextStep\",\"Read item 1, the qualification list and the application instructions. Confirm the date discrepancy and eligibility with the Commission before applying.\"],[\"publishedAt\",\"2026-12-15\"],[\"qualification\",\"One of the specified food/science/medicine degrees, or master's in Chemistry, or other officially recognized equivalent, plus Konkani.\"],[\"region\",\"Goa\"],[\"scope\",\"state\"],[\"sourceUrl\",\"https://gssc.goa.gov.in/docs/recruitment/candidates/advertisements/advt-no-6-year-2026-dated-15-12-2026.pdf#page=1\"],[\"summary\",\"The 15 December detailed advertisement lists Food Safety Officer posts and gives 5 January 2027 as the deadline. Its published brief shows an inconsistent year; verify the current portal and any correction before acting.\"],[\"supportingUrl\",\"https://gssc.goa.gov.in/recruitment/candidates/advertisements/\"],[\"timing\",\"window\"],[\"title\",\"Goa Food Safety Officer recruitment • GSSC 06/2026\"],[\"vacancy\",\"5 advertised posts; vacancies are tentative.\"],[\"windowLabel\",\"Stated detailed-notice deadline\"]]",
    "detailReviewedAt": "2026-12-30"
  },
  "goa-gssc-06-2026-veterinary-assistant": {
    "heading": "Veterinary Assistant: training and qualifying computer test",
    "facts": [
      [
        "Advertisement",
        "GSSC 06/2026 item 2, dated 15 December 2026."
      ],
      [
        "Vacancies",
        "27: UR 13, ST 4, SC 1, OBC 7, EWS 2; one within the total is reserved for the specified PwBD category."
      ],
      [
        "Salary / pay level",
        "Level 4; actual individual take-home salary is not specified."
      ],
      [
        "Qualification",
        "Recognised Higher Secondary School Certificate, or AICTE-approved diploma issued by recognised State technical education board, or recognised equivalent; Stock Assistant/Stockmen training certificate from a recognised institute and Konkani. Marathi desirable."
      ],
      [
        "Residence and documents",
        "Valid 15-year residence certificate issued by the competent Goa authority, Goa Employment Exchange registration or valid card, birth certificate and applicable category/qualification evidence under the official instructions."
      ],
      [
        "Age",
        "Maximum 45 years before applicable relaxation; category-specific concessions and overall limits are in the notice."
      ],
      [
        "Deadline verification",
        "Check the Commission portal for revised dates and closing time; the detailed notice does not specify an exact hour."
      ],
      [
        "Application fee",
        "₹400 UR, ₹100 SC/ST, ₹200 OBC/EWS; PwD exempt. Online only."
      ],
      [
        "Stated deadline",
        "5 January 2027 in detailed notice; inconsistent year in the brief. Verify official correction and actual portal timing."
      ],
      [
        "CBT I",
        "60 marks, 75 minutes: English/comprehension 20, numerical ability 10, reasoning 20, Konkani 10."
      ],
      [
        "CBT II",
        "80 marks, 100 minutes: English/comprehension 20, numerical ability 10, reasoning 10 and subject-specific test under the recruitment rules 40."
      ],
      [
        "Selection",
        "CBT I screening; CBT II; qualifying computer proficiency test for item 2. Final merit from CBT II among those qualifying the CPT, subject to the detailed shortlisting and category rules."
      ]
    ],
    "context": "Veterinary Assistant is not the same role as Veterinary Officer. The education pathways listed in the advertisement do not remove the required specialised Stock Assistant or Stockmen training certificate. Check the named institution and equivalent qualification clauses instead of treating a Class 12 certificate alone as sufficient.",
    "checklist": [
      "Open item 2 in the detailed advertisement and match your school or technical education and recognised stock-assistant training certificate.",
      "Confirm the date discrepancy, exact portal cutoff, residence/employment registration documents and category evidence before entering or paying for an application.",
      "Submit a separate official application for the selected post and retain the confirmation privately. Keep photo and document files within the Commission's prescribed format.",
      "Use the syllabus for item 2; prepare for the qualifying computer test as well as the two-tier CBT and monitor the later examination schedule."
    ],
    "limitations": "Detailed subject-specific topics beyond the stated Recruitment Rules category must be confirmed using the original official syllabus. No exam date, final selection, take-home pay or corrected deadline is inferred.",
    "reference": "GSSC detailed 06/2026 pp.2–3 (qualifications, pay, date/fee), pp.4–6 (scheme, CPT and selection); official advertisements listing regarding brief discrepancy.",
    "reviewedSource": "[[\"age\",\"Maximum 45 years, with applicable official relaxations.\"],[\"agency\",\"Goa Staff Selection Commission\"],[\"deadline\",\"2027-01-05\"],[\"deadlineText\",\"5 January 2027 in detailed notice; brief year differs, confirm official portal\"],[\"educationTags\",[\"class12\",\"diploma\"]],[\"eligibility\",\"Applicants meeting the specified school/diploma qualification, stock assistant training, Konkani knowledge and advertised Goa residence/document requirements.\"],[\"fee\",\"Level 4+: ₹400 UR; ₹100 SC/ST; ₹200 OBC/EWS; PwD exempt.\"],[\"id\",\"goa-gssc-06-2026-veterinary-assistant\"],[\"kind\",\"job\"],[\"nextStep\",\"Read item 2 and the general conditions. Confirm qualification equivalence and the actual closing date with the Commission; use its online application portal only.\"],[\"publishedAt\",\"2026-12-15\"],[\"qualification\",\"HSSC/Class 12 or eligible technical diploma/equivalent, recognized Stock Assistant/Stockmen training and Konkani.\"],[\"region\",\"Goa\"],[\"scope\",\"state\"],[\"sourceUrl\",\"https://gssc.goa.gov.in/docs/recruitment/candidates/advertisements/advt-no-6-year-2026-dated-15-12-2026.pdf#page=2\"],[\"summary\",\"Item 2 in the detailed advertisement covers Veterinary Assistant posts. The detailed application deadline is 5 January 2027, but the brief shows a different year; verify the issuer's portal.\"],[\"supportingUrl\",\"https://gssc.goa.gov.in/recruitment/candidates/advertisements/\"],[\"timing\",\"window\"],[\"title\",\"Goa Veterinary Assistant recruitment • GSSC 06/2026\"],[\"vacancy\",\"27 advertised posts; vacancies are tentative.\"],[\"windowLabel\",\"Stated detailed-notice deadline\"]]",
    "detailReviewedAt": "2026-12-30"
  },
  "goa-gssc-2027-jan-cbt2": {
    "heading": "Goa GSSC CBT-II: exam date, posts and admit card",
    "facts": [
      [
        "Exam date",
        "Sunday, 3 January 2027; second-stage computer-based test (CBT-II)."
      ],
      [
        "Advertisement 3/2025 of 5 December 2025",
        "Assistant Chemist: 3 originally advertised positions."
      ],
      [
        "Advertisement 2/2026 of 20 February 2026",
        "Range Forest Officer: 13 originally advertised positions."
      ],
      [
        "Advertisement 3/2026 of 11 September 2026",
        "Desktop Publishing Operator 3; Lower Division Clerk/Recovery Clerk 203; Data Entry Operator 2; Junior Assistant 13."
      ],
      [
        "Positions covered",
        "237 originally advertised positions across the six post groups above. This is an exam notice, not an announcement of new vacancies."
      ],
      [
        "Admit card",
        "The notice says the e-admit card will be available in the candidate’s CBES portal account after 24 December 2026. Confirm availability in your own account."
      ],
      [
        "Exam time and venue",
        "The Commission will give these details through the website and candidate service. The notice does not give a common reporting time or venue for all candidates."
      ],
      [
        "Change requests",
        "The Commission says it will not accept requests to change the exam time or venue."
      ]
    ],
    "context": "This is the second computer-based test for people already shortlisted in the listed recruitments. Check both your post and the original advertisement number. The post totals are from those earlier advertisements; they are not new jobs you can apply for now. Your own exam centre, time and instructions must come from your candidate account and the Commission’s notice.",
    "checklist": [
      "Match your registered post and advertisement number with the six groups above.",
      "Sign in privately to the official CBES candidate service and check if your e-admit card is available. Download it and keep the copy for exam day.",
      "Confirm your assigned venue, reporting time and required documents from the card and Commission instructions. Do not plan around a guessed common time.",
      "If you cannot access the card, use the Commission’s official candidate help and grievance instructions. Do not share login details or submit a new recruitment form."
    ],
    "limitations": "The signed notice does not announce a new application window, a new fee, revised vacancy numbers, individual shortlisting results or a common exam venue. It states admit cards will be available after 24 December, not that every candidate has already received one.",
    "reference": "Goa Staff Selection Commission notice 1/163/2026-GSSC/1209, dated 11 December 2026, p.1; all six post groups, counts, exam date and admit-card instructions.",
    "reviewedSource": "[[\"agency\",\"Goa Staff Selection Commission\"],[\"deadline\",\"2027-01-03\"],[\"deadlineText\",\"3 January 2027 (exam date; not an application deadline)\"],[\"eligibility\",\"Only shortlisted candidates for the listed posts and prior advertisements; not a new application window.\"],[\"id\",\"goa-gssc-2027-jan-cbt2\"],[\"kind\",\"exam-date\"],[\"nextStep\",\"Check the post name and advertisement number in the notice, then sign in to the official candidate portal to confirm admit-card availability, venue and time.\"],[\"publishedAt\",\"2026-12-11\"],[\"region\",\"Goa\"],[\"scope\",\"state\"],[\"sourceUrl\",\"https://gssc.goa.gov.in/docs/whats-new/notice-reg-cbt-ii-on-03-01-2027-asst-chemist-range-forest-officer-dpo-ldc-recovery-clerk-deo-junior-asst.pdf#page=1\"],[\"summary\",\"The Commission scheduled second-tier computer tests for named posts under earlier advertisements and stated that e-admit cards would be available after 24 December.\"],[\"timing\",\"released\"],[\"title\",\"Goa GSSC CBT-II exam on 3 January 2027\"],[\"windowLabel\",\"Exam scheduled\"]]",
    "detailReviewedAt": "2026-12-30"
  }
};
export const actionDetails:Readonly<Record<string,NoticeDetail>>={...curatedActionDetails,...manualDetails};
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
  return Array.isArray(fields)&&fields.every(x=>Array.isArray(x)&&x.length===2&&typeof x[0]==='string'&&(x[0]!=='educationTags'?typeof x[1]==='string':Array.isArray(x[1])&&x[1].length>0&&new Set(x[1]).size===x[1].length&&x[1].every((t:unknown)=>typeof t==='string'&&['primary','class10','class12','iti','diploma','certificate','graduate','postgraduate'].includes(t))))&&new Set(fields.map(x=>x[0])).size===fields.length&&fields.some(x=>x[0]==='id'&&x[1]===id)&&!fields.some(x=>x[0]==='checkedAt');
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
