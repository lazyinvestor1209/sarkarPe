// Original independent guides; no personal-data form, no scraped content.
// Sources with prior-link permission pending are rendered as title + host only.
export type ServiceSource = {title:string;url:string;mode:'link'|'citation'};
export type ServiceGuide = {id:string;category:string;title:string;summary:string;route:string;documents:string[];steps:string[];stepSources?:number[][];fees:string;followup:string;privacy:string;sources:ServiceSource[];tools:string[];reviewed:string};
export const governmentServices: ServiceGuide[] = [
  {
    "id": "aadhaar-mobile-update",
    "category": "Aadhaar",
    "title": "Change or register your Aadhaar mobile number",
    "summary": "Choose the official Aadhaar app when you can verify the existing number, or visit a centre when you cannot.",
    "route": "Online only when you can complete the official app verification; otherwise in person.",
    "documents": [
      "Your Aadhaar details and a phone with the new active number.",
      "Access to the existing registered number when the app requires it. If you cannot receive that OTP or have never registered a number, choose the centre route.",
      "Check UIDAI’s current centre requirements before travelling. Do not pay someone to bring an OTP or bypass authentication."
    ],
    "steps": [
      "Install UIDAI’s official Aadhaar app using the store information on UIDAI’s website. Complete registration and open the mobile update service.",
      "If the app is registered with the existing Aadhaar mobile number, verify the new number by OTP, complete face authentication and follow the official payment screen.",
      "If the app is registered with a different number, verify both the old Aadhaar-linked number and the proposed new number by OTP, then complete face authentication and payment.",
      "If the old linked number is unavailable or no number has ever been linked, locate an authorised Aadhaar enrolment/update centre. Ask the operator to register or change the mobile number using the centre’s verification procedure."
    ],
    "fees": "UIDAI charges for a demographic update. The separate demographic update tariff listed by its centre guidance is ₹75 at review; verify the current amount shown by the app or centre before paying.",
    "followup": "Save the request acknowledgement privately and check progress through UIDAI. Wait until the updated number actually receives official OTPs before relying on it for PAN or another service. Successful submission is not immediate approval.",
    "privacy": "Never forward either OTP, screen-share the app, or give someone control of your phone. Do not enter Aadhaar or phone details on SarkarPe.",
    "sources": [
      {
        "title": "UIDAI: mobile number update scenarios",
        "url": "https://uidai.gov.in/en/1474-english-uk/faqs/your-aadhaar/aadhaar-app/19854-how-to-update-a-mobile-number-through-the-aadhaar-app.html",
        "mode": "link"
      },
      {
        "title": "UIDAI: Aadhaar app FAQ",
        "url": "https://uidai.gov.in/hi/aadhaar-app-faq",
        "mode": "link"
      },
      {
        "title": "UIDAI: centre services and charges",
        "url": "https://www.uidai.gov.in/en/aadhaar-seva-kendra",
        "mode": "link"
      }
    ],
    "tools": [],
    "reviewed": "2026-12-30"
  },
  {
    "id": "aadhaar-address-update",
    "category": "Aadhaar",
    "title": "Update the address on Aadhaar",
    "summary": "Use accepted address evidence or the Head of Family option when eligible; a changed address is different from document refresh.",
    "route": "Online in official myAadhaar or app where eligible; otherwise authorised centre.",
    "documents": [
      "One accepted address evidence document in your own name for document-based updates; check the current UIDAI list and legibility requirements.",
      "For the Head of Family route, check the prescribed relationship/consent requirements and whether your family member can complete the verification.",
      "Access to the mobile and authentication required by your selected official route."
    ],
    "steps": [
      "Check whether the existing address is incorrect or your evidence alone is outdated. Do not select document refresh if you actually need a changed address.",
      "For document-based online update, sign into the official service, choose address update and submit the accepted evidence with the new address as requested. Compare the preview, including local-language rendering, against the intended address.",
      "In the official app, follow the address-update option and complete the required face and OTP checks. If using the family-based process, follow the relation and family-member confirmation screens instead of uploading unrelated proof.",
      "If verification or document requirements cannot be met, use an authorised centre with the appropriate original evidence. Ask to check the address on the operator’s preview before submitting."
    ],
    "fees": "UIDAI currently lists ₹75 for address change; a separate document-update facility has different terms. Confirm the current fee on the chosen official route.",
    "followup": "Keep the service request reference and check update status through UIDAI. Do not assume a successful payment means the address was approved. If rejected, inspect the actual reason before making a fresh request.",
    "privacy": "Do not send proof of address, family Aadhaar, or OTP to chat, email or unknown intermediaries. Preserve the original digitally signed documents.",
    "sources": [
      {
        "title": "UIDAI: online services",
        "url": "https://www.uidai.gov.in/en/aadhaar-online-services",
        "mode": "link"
      },
      {
        "title": "UIDAI: Aadhaar app FAQ",
        "url": "https://uidai.gov.in/hi/aadhaar-app-faq",
        "mode": "link"
      },
      {
        "title": "UIDAI: centre services",
        "url": "https://www.uidai.gov.in/en/aadhaar-seva-kendra",
        "mode": "link"
      }
    ],
    "tools": [
      "compress-pdf",
      "resize-image"
    ],
    "reviewed": "2026-12-30"
  },
  {
    "id": "aadhaar-photo-email-update",
    "category": "Aadhaar",
    "title": "Change your Aadhaar photo or registered email",
    "summary": "Photo capture remains a centre service; eligible Aadhaar holders can also add or change email in the official app.",
    "route": "Photo: in person at an authorised centre. Email: official Aadhaar app if you can authenticate and the service is available; otherwise use a centre.",
    "documents": [
      "Your existing Aadhaar details and a device that you can securely authenticate in the official Aadhaar app if choosing the online email route.",
      "For email, prepare an accurate email address you can access. If the app does not accept the request or you cannot finish its authentication, check the centre’s requirements.",
      "For a photo update, attend personally. The operator captures the biometric photograph; an image edited at home is not a substitute."
    ],
    "steps": [
      "For an email change alone, install or update UIDAI’s official Aadhaar app via the store information provided by UIDAI. Complete registration and sign in. Look for the email add/update service, enter the intended email and complete the official validation and confirmation screens; use the displayed instructions rather than an unofficial guide’s button labels.",
      "If the email option is unavailable, authentication fails, or you need a new Aadhaar photograph, locate an authorised centre offering the required update. The earlier app FAQ still lists email as centre-only, but UIDAI announced online email updates from 1 July 2026; its December announcement confirms continued availability.",
      "At the centre, specify the field: photo is biometric, email is demographic. Complete the operator’s required identity verification or photo capture. Check the recorded details and the applicable tariff for your age/category before payment.",
      "Keep the app request reference or centre acknowledgement privately. If you need both fields changed, ask whether they can be handled together; mandatory biometric updates have separate transaction rules."
    ],
    "fees": "UIDAI announced a fee waiver for adding or changing email through the Aadhaar app only, from 1 July through 31 December 2026. After that date, check the current app fee rather than assuming the waiver continues. At centres, UIDAI lists ₹125 for ordinary chargeable biometric updates and ₹75 for separate demographic updates; age-related mandatory updates and combined services have separate rules.",
    "followup": "Track the reference through UIDAI. Once accepted, view the updated record through an official Aadhaar service; changing the printed picture yourself does not update Aadhaar.",
    "privacy": "Never offer fingerprints, iris scans or a face authentication video to an unauthorised agent. Do not upload your Aadhaar image here.",
    "sources": [
      {
        "title": "UIDAI: current announcements, including email fee waiver",
        "url": "https://www.uidai.gov.in/en",
        "mode": "link"
      },
      {
        "title": "UIDAI: press releases, including July rollout of email updates",
        "url": "https://uidai.gov.in/en/press-releases",
        "mode": "link"
      },
      {
        "title": "UIDAI: centre services and charges",
        "url": "https://www.uidai.gov.in/en/aadhaar-seva-kendra",
        "mode": "link"
      },
      {
        "title": "UIDAI: updating data",
        "url": "https://uidai.gov.in/en/updating-data-on-aadhaar",
        "mode": "link"
      },
      {
        "title": "Ministry of Electronics & IT: 3 July 2026 launch announcement, PIB PRID 2280645; December update PRID 2350463",
        "url": "https://www.pib.gov.in/",
        "mode": "citation"
      }
    ],
    "tools": [],
    "reviewed": "2026-12-30"
  },
  {
    "id": "aadhaar-enrolment",
    "category": "Aadhaar",
    "title": "Apply for Aadhaar for the first time",
    "summary": "Understand the enrolment centre, evidence requirements, first-time fee and tracking.",
    "route": "In person for enrolment; eligibility and evidence depend on applicant category.",
    "documents": [
      "Check the current UIDAI enrolment criteria for resident, NRI, child or other applicable category. Aadhaar is not itself proof of citizenship.",
      "Prepare the accepted proof of identity and address or applicable family-based evidence; document sets for children and other categories differ.",
      "Use a current UIDAI form rather than a downloaded unofficial copy."
    ],
    "steps": [
      "If you already have Aadhaar, use retrieval or update rather than enrolling again. A misplaced letter does not mean a new number is needed.",
      "Find an authorised enrolment centre and check appointment availability. First-time enrolment requires the centre process.",
      "Submit the applicable enrolment form and supporting evidence. The operator records demographic details and captures the biometrics appropriate to your age/category. Check spelling, address and date information before final confirmation.",
      "Take the acknowledgement containing the enrolment reference and retain it securely. Use UIDAI’s own status service while the request is processed."
    ],
    "fees": "First-time Aadhaar enrolment is free according to UIDAI. Later updates, optional physical products and other services have separate fee rules.",
    "followup": "Do not submit repeat enrolment requests simply because the first one is pending. Check status and contact UIDAI through its official help channel if processing does not progress.",
    "privacy": "Do not share an enrolment slip, identity document scans or biometrics with unofficial download sites or agents. SarkarPe does not enrol applicants.",
    "sources": [
      {
        "title": "UIDAI: enrolment guidance",
        "url": "https://uidai.gov.in/hi/aadhaar-enrolment",
        "mode": "link"
      },
      {
        "title": "UIDAI: Aadhaar centres",
        "url": "https://www.uidai.gov.in/en/aadhaar-seva-kendra",
        "mode": "link"
      },
      {
        "title": "UIDAI: online services",
        "url": "https://www.uidai.gov.in/en/aadhaar-online-services",
        "mode": "link"
      }
    ],
    "tools": [],
    "reviewed": "2026-12-30"
  },
  {
    "id": "instant-e-pan",
    "category": "PAN and identity",
    "title": "Apply for Instant e-PAN using Aadhaar and DigiLocker",
    "summary": "The current free route includes DigiLocker date-of-birth proof; it is not for people already allotted a PAN.",
    "route": "Apply online before signing in, if you meet all the conditions below.",
    "documents": [
      "You are 18 or older, applying for yourself and have never been allotted a PAN. This service also excludes people covered by the Representative Assessee definition in section 160 of the Income Tax Act, 1961 or section 303 of the Income Tax Act, 2025.",
      "Keep your valid Aadhaar and its active linked mobile handy. You need a DigiLocker account; you can create one during the application.",
      "Have one accepted birth-date proof: birth certificate, Class 10 passing certificate or marksheet (including compartment marksheet), driving licence, or CGHS card."
    ],
    "steps": [
      "Type www.incometax.gov.in into your browser. On the e-filing homepage, find Quick Links → Instant e-PAN → Get New e-PAN.",
      "Confirm the four eligibility statements and consent to the use of DigiLocker and Aadhaar e-KYC details. Continue after reading the instructions.",
      "When sent to DigiLocker, enter Aadhaar or VID and captcha, verify the linked-mobile OTP, then enter your six-digit security PIN. Create an account if needed. If your Aadhaar mobile is not active, update it first.",
      "Find your accepted birth-date proof in DigiLocker. If missing, fetch it from the issuing authority. For a physical document, a self-attested scan with e-sign is an option only where supported for that document type. If neither works, use the regular PAN route.",
      "Select just the intended document, check the consent validity date and allow sharing. If you select several proofs, the portal uses the first in alphabetical order.",
      "Back on the PAN portal, enter Aadhaar and request the next OTP. Verify it; if records do not match or PAN is already allotted, stop and resolve that issue instead of applying for a second PAN.",
      "Check your Aadhaar details, enter your father’s name, accept the declaration and submit. Email linking or validation is optional at this stage. Keep the acknowledgement number from the success screen."
    ],
    "fees": "Instant e-PAN is free. Regular PAN services may charge separately.",
    "followup": "Return to the same website and open Quick Links → Instant e-PAN → Check Status / Download e-PAN. Enter Aadhaar and verify its linked-mobile OTP. If PAN is allotted, use Download e-PAN. No login is needed for status or download. Any email validation still outstanding is compulsory if you later register an e-filing account.",
    "privacy": "Never enter Aadhaar, PAN, OTP, DigiLocker password or security PIN on SarkarPe. Do not send your e-PAN to anyone offering to activate it for a fee.",
    "sources": [
      {
        "title": "Income Tax Department: Instant e-PAN FAQ",
        "url": "https://www.incometax.gov.in/iec/foportal/help/all-topics/e-filing-services/Instant%20e-PAN-faq",
        "mode": "citation"
      },
      {
        "title": "Income Tax Department: Instant e-PAN user manual",
        "url": "https://www.incometax.gov.in/iec/foportal/help/all-topics/e-filing-services/instant-e-pan/instant-UM",
        "mode": "citation"
      },
      {
        "title": "UIDAI: mobile number update scenarios",
        "url": "https://uidai.gov.in/en/1474-english-uk/faqs/your-aadhaar/aadhaar-app/19854-how-to-update-a-mobile-number-through-the-aadhaar-app.html",
        "mode": "link"
      },
      {
        "title": "DigiLocker: frequently asked questions",
        "url": "https://www.digilocker.gov.in/web/about/faq",
        "mode": "citation"
      }
    ],
    "tools": [],
    "reviewed": "2026-12-31",
    "stepSources": [
      [
        1
      ],
      [
        1
      ],
      [
        2,
        1
      ],
      [
        0,
        3
      ],
      [
        0
      ],
      [
        1
      ],
      [
        1
      ]
    ]
  },
  {
    "id": "land-records",
    "category": "Land and property",
    "title": "Find land records and maps for your state",
    "summary": "Locate the relevant state Record of Rights, land map and registration services without assuming a single India-wide process.",
    "route": "Online for available state records; certified copies or discrepancies may require the competent state office.",
    "documents": [
      "State or Union Territory, district, village and the land identifier required by that state, such as survey, khasra or plot number.",
      "Keep the original deed, prior certified record or other relevant reference ready for comparison in private.",
      "Different states use different names for their records, and urban property records may use a separate municipal system."
    ],
    "steps": [
      "Start from the Department of Land Resources state-wise RoR directory. Select the actual state/UT and identify its record-of-rights service; a dashboard is not necessarily the citizen lookup. For example, the directory lists Bhulekh and Bhunaksha for Uttar Pradesh, and Bhoomi for Karnataka; it does not list a separate Karnataka map link there.",
      "On the state’s official service, choose the relevant jurisdiction and identifier. Compare the record’s location, identifier, area and date against your own documents.",
      "Use the map service listed for the state, if available, to locate the corresponding parcel. Keep the text record and map separate: a map alone does not confirm title or current ownership.",
      "If a certified copy, legal use, or correction is needed, contact the responsible land or revenue office. Verify the record’s source and current status before making a payment or transaction."
    ],
    "fees": "No national fee or delivery time is quoted here. A state may distinguish public viewing, certified extracts and applications. Check the responsible portal’s current rules.",
    "followup": "A land record, mutation entry or map is not by itself a complete title investigation. For a purchase, inheritance or dispute get state-specific professional advice and appropriate certified records.",
    "privacy": "Never share your deeds or private landholder identifiers with unknown intermediaries. This site does not search land records or determine title.",
    "sources": [
      {
        "title": "Department of Land Resources: state RoR and map directory",
        "url": "https://dilrmp.gov.in/dilrmpold/State-RoR-Web",
        "mode": "link"
      }
    ],
    "tools": [],
    "reviewed": "2026-12-30"
  },
  {
    "id": "land-mutation",
    "category": "Land and property",
    "title": "Land mutation in Karnataka: Bhoomi and RTC records",
    "summary": "Use Karnataka’s Bhoomi service and application kiosk for mutation requests, then check the acknowledgement status.",
    "route": "Karnataka only: Bhoomi application kiosk and applicable official status facilities.",
    "documents": [
      "The current record identifier, the transaction or event underlying the requested change and the proof required by the state.",
      "Evidence differs for sale, inheritance, court order, partition and clerical correction. Obtain the exact checklist from the relevant Karnataka office.",
      "Your existing acknowledgement or case reference if you have already made an application."
    ],
    "steps": [
      "Select Karnataka in the Department of Land Resources directory and locate Bhoomi, the state land records system. The Kalaburagi district’s government guidance describes RTC and mutation records available through kiosks.",
      "Determine whether your request involves a transfer or correcting an erroneous revenue entry. Assemble the required documents from the relevant Karnataka office for your particular transaction.",
      "Visit the applicable Bhoomi application kiosk and submit the required evidence. The district guidance says applicants receive an acknowledgement number; retain it securely.",
      "Use that number to check the mutation status through the official process. Compare the resulting RTC and mutation extract, where applicable, and ask the responsible office about any discrepancy."
    ],
    "fees": "Kiosk charges and applicable mutation fees depend on the requested service; confirm the current Karnataka tariff at the official office. No nationwide fee or turnaround applies.",
    "followup": "Mutation changes entries in Karnataka’s revenue land-record system. It does not substitute for legal title investigation; a disputed transfer needs competent local advice and official records.",
    "privacy": "Do not send land deeds or identity evidence to anyone promising guaranteed mutation. This guide collects nothing.",
    "sources": [
      {
        "title": "Department of Land Resources: state land records directory",
        "url": "https://dilrmp.gov.in/dilrmpold/State-RoR-Web",
        "mode": "link"
      },
      {
        "title": "Government of Karnataka, Kalaburagi district: Bhoomi mutation service",
        "url": "https://kalaburagi.nic.in/en/service/land-records/",
        "mode": "citation"
      }
    ],
    "tools": [],
    "reviewed": "2026-12-30"
  },
  {
    "id": "fresh-passport",
    "category": "Travel and identity",
    "title": "Apply for a fresh Indian passport",
    "summary": "Prepare the correct application category, appointment and original documents; police verification depends on your case.",
    "route": "Begin online via official Passport Seva; attend your designated in-person appointment.",
    "documents": [
      "Choose the correct declaration and applicant type. This guide concerns ordinary fresh passports for Indian citizens applying in India; reissues, minors, overseas applications and special cases can differ.",
      "Use the official document adviser for the precise identity, address and date-of-birth evidence required in your circumstances.",
      "Keep the current originals and any other documents requested for the appointment. Do not assume a generic passport photo or digital copy alone meets the requirements."
    ],
    "steps": [
      "Go to the Ministry of External Affairs Passport Seva portal yourself and register or sign in. Select the appropriate fresh passport service rather than reissue if you do not already hold one.",
      "Complete the online application, check names, address and other particulars against your actual evidence, and review the declared category before submission.",
      "Pay the applicable official service fee through the portal and schedule an appointment as instructed. Keep the application reference and appointment details in your private records.",
      "Attend the indicated Passport Seva Kendra or Post Office Passport Seva Kendra with required documents. Follow the authority’s instructions on any police verification and next stages."
    ],
    "fees": "Fees vary by service and applicant type. Use Passport Seva’s current fee calculator or payment screen; no flat price or turnaround time is promised.",
    "followup": "Track the application through Passport Seva. Police verification is determined by the Passport Office and the applicable category; an appointment or police visit does not by itself mean issuance.",
    "privacy": "Never share an application number, birth date, passport scan, OTP or login with an unverified agent. SarkarPe is not an application service.",
    "sources": [
      {
        "title": "Passport Seva: Getting Started",
        "url": "https://www.passportindia.gov.in/psp/GettingStarted",
        "mode": "citation"
      },
      {
        "title": "Passport Seva: police verification FAQ",
        "url": "https://www.passportindia.gov.in/psp/faqPoliceVerification",
        "mode": "citation"
      }
    ],
    "tools": [],
    "reviewed": "2026-12-30"
  }
];
