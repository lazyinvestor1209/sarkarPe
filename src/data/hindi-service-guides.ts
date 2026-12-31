import type {ServiceGuide} from './government-services';
import {serviceHindi} from './hindi';
// The entire reviewed source record is compared before displaying a Hindi translation.
// If fees, instructions, citation permissions or other fields change, show an explicit
// English-source fallback, never a stale translation.
type HindiBody=Pick<ServiceGuide,'route'|'documents'|'steps'|'fees'|'followup'|'privacy'>;
const translations:Record<string,{original:ServiceGuide;translated:HindiBody}>={
  "aadhaar-mobile-update": {
    "original": {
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
    "translated": {
      "route": "ऑनलाइन तभी, जब आधिकारिक ऐप का सत्यापन पूरा कर सकें। अन्यथा केंद्र पर व्यक्तिगत रूप से जाएँ।",
      "documents": [
        "आधार की जानकारी और नए सक्रिय नंबर वाला फ़ोन।",
        "ऐप पुराने पंजीकृत नंबर की माँग करे तो उस नंबर तक पहुँच होनी चाहिए। उस पर OTP नहीं मिल सकता या कभी नंबर पंजीकृत ही नहीं था तो केंद्र वाला रास्ता चुनें।",
        "केंद्र जाने से पहले UIDAI की वर्तमान शर्तें जाँचें। OTP दिलाने या सत्यापन को दरकिनार करने के लिए किसी को भुगतान न करें।"
      ],
      "steps": [
        "UIDAI की वेबसाइट पर दिए गए स्टोर की जानकारी से आधिकारिक Aadhaar ऐप स्थापित करें। पंजीकरण पूरा करें और मोबाइल अपडेट सेवा खोलें।",
        "यदि ऐप मौजूदा आधार से जुड़े मोबाइल नंबर पर पंजीकृत है तो नए नंबर का OTP सत्यापित करें, चेहरे का सत्यापन पूरा करें और आधिकारिक भुगतान स्क्रीन का पालन करें।",
        "यदि ऐप किसी दूसरे नंबर से पंजीकृत है तो पुराने आधार से जुड़े और प्रस्तावित नए नंबर, दोनों का OTP सत्यापित करें। फिर चेहरे का सत्यापन और भुगतान पूरा करें।",
        "यदि पुराना जुड़ा नंबर उपलब्ध नहीं है या कभी नंबर जुड़ा ही नहीं था तो अधिकृत आधार नामांकन या अपडेट केंद्र खोजें। संचालक से केंद्र की सत्यापन प्रक्रिया के अनुसार नंबर दर्ज या बदलने को कहें।"
      ],
      "fees": "जनसांख्यिकीय जानकारी के अपडेट पर UIDAI शुल्क लेता है। केंद्र के मार्गदर्शन में अलग जनसांख्यिकीय अपडेट का शुल्क समीक्षा के समय ₹75 है। भुगतान से पहले ऐप या केंद्र में वर्तमान रकम की पुष्टि करें।",
      "followup": "अनुरोध की रसीद निजी रूप से सुरक्षित रखें और UIDAI के माध्यम से स्थिति देखें। अपडेट किया गया नंबर सच में आधिकारिक OTP प्राप्त करने लगे, तभी PAN या अन्य सेवा के लिए उस पर भरोसा करें। अनुरोध जमा होना तुरंत स्वीकृति नहीं है।",
      "privacy": "कोई भी OTP आगे न भेजें, ऐप की स्क्रीन साझा न करें और फ़ोन का नियंत्रण किसी को न दें। SarkarPe पर आधार या मोबाइल नंबर की जानकारी दर्ज न करें।"
    }
  },
  "aadhaar-address-update": {
    "original": {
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
    "translated": {
      "route": "पात्र होने पर आधिकारिक myAadhaar या ऐप में ऑनलाइन; अन्यथा अधिकृत केंद्र।",
      "documents": [
        "दस्तावेज़ से अपडेट करने के लिए अपने नाम पर एक स्वीकृत पता प्रमाण तैयार करें। UIDAI की वर्तमान सूची और दस्तावेज़ पढ़ने योग्य होने की शर्त देखें।",
        "परिवार के मुखिया के विकल्प में तय रिश्ते और सहमति की शर्तें देखें। परिवार का सदस्य सत्यापन कर सकता है या नहीं, इसकी पुष्टि करें।",
        "चुने हुए आधिकारिक रास्ते के लिए जरूरी मोबाइल और सत्यापन सुविधा तक पहुँच।"
      ],
      "steps": [
        "पहले देखें कि वर्तमान पता गलत है या केवल प्रमाण पुराना है। वास्तव में पता बदलना है तो दस्तावेज़ रीफ्रेश का विकल्प न चुनें।",
        "दस्तावेज़ से ऑनलाइन पता अपडेट के लिए आधिकारिक सेवा में लॉगिन करें। पता अपडेट चुनें और नए पते के साथ स्वीकृत प्रमाण जमा करें। प्रीव्यू में स्थानीय भाषा सहित नया पता जाँचें।",
        "आधिकारिक ऐप में पता अपडेट विकल्प और आवश्यक चेहरे तथा OTP के सत्यापन का पालन करें। परिवार वाले रास्ते में असंबंधित प्रमाण अपलोड करने की बजाय रिश्ते और परिवार सदस्य की पुष्टि वाली स्क्रीन का पालन करें।",
        "सत्यापन या दस्तावेज़ की शर्त पूरी न हो पाए तो सही मूल प्रमाण लेकर अधिकृत केंद्र जाएँ। जमा करने से पहले संचालक की स्क्रीन पर पता जाँचने को कहें।"
      ],
      "fees": "UIDAI की वर्तमान सूची में पता बदलने का शुल्क ₹75 है। अलग दस्तावेज़ अपडेट सुविधा की शर्तें अलग हैं। चुने गए आधिकारिक रास्ते पर वर्तमान शुल्क की पुष्टि करें।",
      "followup": "सेवा अनुरोध का संदर्भ सुरक्षित रखें और UIDAI से स्थिति देखें। भुगतान पूरा होने को पते की स्वीकृति न समझें। अनुरोध अस्वीकृत हो तो नया आवेदन करने से पहले वास्तविक कारण पढ़ें।",
      "privacy": "पते का प्रमाण, परिवार का आधार या OTP चैट, ईमेल या अज्ञात मध्यस्थ को न भेजें। मूल डिजिटल हस्ताक्षरित दस्तावेज़ सुरक्षित रखें।"
    }
  },
  "aadhaar-photo-email-update": {
    "original": {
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
    "translated": {
      "route": "फोटो: अधिकृत केंद्र में व्यक्तिगत रूप से। ईमेल: सत्यापन कर सकें और सेवा उपलब्ध हो तो आधिकारिक Aadhaar ऐप में; अन्यथा केंद्र पर।",
      "documents": [
        "आधार की मौजूदा जानकारी और ऐसा उपकरण जिस पर ऑनलाइन ईमेल अपडेट के लिए आधिकारिक ऐप में सुरक्षित सत्यापन कर सकें।",
        "ईमेल के लिए ऐसा सही पता तैयार करें जो आपके नियंत्रण में हो। ऐप अनुरोध स्वीकार न करे या सत्यापन पूरा न हो तो केंद्र की शर्तें देखें।",
        "फोटो अपडेट के लिए स्वयं उपस्थित हों। संचालक बायोमेट्रिक फोटो लेता है; घर पर संपादित इमेज उसका विकल्प नहीं है।"
      ],
      "steps": [
        "केवल ईमेल बदलने के लिए UIDAI की वेबसाइट पर दिए गए स्टोर से आधिकारिक Aadhaar ऐप स्थापित या अपडेट करें। पंजीकरण और लॉगिन पूरा करें। ईमेल जोड़ने या बदलने की सेवा खोजें, इच्छित ईमेल डालें और आधिकारिक सत्यापन तथा पुष्टि स्क्रीन का पालन करें। अनधिकृत गाइड के बटन के नाम की बजाय ऐप में दिख रहे निर्देश मानें।",
        "ईमेल विकल्प न दिखे, सत्यापन असफल हो या नई आधार फोटो चाहिए तो आवश्यक अपडेट देने वाला अधिकृत केंद्र खोजें। ऐप के पुराने FAQ में ईमेल केवल केंद्र से बताया गया है, लेकिन UIDAI ने 1 जुलाई 2026 से ऑनलाइन ईमेल अपडेट की घोषणा की और दिसंबर की घोषणा में उसकी उपलब्धता जारी रहने की पुष्टि की।",
        "केंद्र पर बताएं कि कौन-सी जानकारी बदलनी है: फोटो बायोमेट्रिक है, ईमेल जनसांख्यिकीय। संचालक के आवश्यक पहचान सत्यापन या फोटो लेने की प्रक्रिया पूरी करें। भुगतान से पहले दर्ज जानकारी और आयु/श्रेणी के लागू शुल्क की जाँच करें।",
        "ऐप का अनुरोध संदर्भ या केंद्र की रसीद निजी रूप से रखें। दोनों जानकारी बदलनी हैं तो पूछें कि एक साथ हो सकती हैं या नहीं। अनिवार्य बायोमेट्रिक अपडेट के अलग लेनदेन नियम हैं।"
      ],
      "fees": "UIDAI ने केवल Aadhaar ऐप से ईमेल जोड़ने या बदलने पर 1 जुलाई से 31 दिसंबर 2026 तक शुल्क छूट की घोषणा की। उसके बाद वर्तमान ऐप शुल्क जाँचें; छूट जारी मानकर न चलें। केंद्रों में सामान्य सशुल्क बायोमेट्रिक अपडेट ₹125 और अलग जनसांख्यिकीय अपडेट ₹75 बताया गया है। आयु संबंधी अनिवार्य अपडेट और संयुक्त सेवाओं के नियम अलग हैं।",
      "followup": "UIDAI के माध्यम से संदर्भ की स्थिति देखें। स्वीकृति के बाद आधिकारिक आधार सेवा में अपडेट किया गया रिकॉर्ड देखें। छपी हुई फोटो खुद बदलने से आधार अपडेट नहीं होता।",
      "privacy": "अनधिकृत एजेंट को उँगलियों के निशान, आँख की स्कैन या चेहरे के सत्यापन का वीडियो न दें। यहाँ आधार की फोटो अपलोड न करें।"
    }
  },
  "aadhaar-enrolment": {
    "original": {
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
    "translated": {
      "route": "नामांकन के लिए व्यक्तिगत रूप से केंद्र जाएँ। पात्रता और प्रमाण आवेदक की श्रेणी पर निर्भर हैं।",
      "documents": [
        "UIDAI के वर्तमान नामांकन नियम निवासी, NRI, बच्चे या लागू अन्य श्रेणी के लिए देखें। आधार अपने आप नागरिकता का प्रमाण नहीं है।",
        "स्वीकृत पहचान और पता प्रमाण या लागू परिवार-आधारित प्रमाण तैयार करें। बच्चों और अन्य श्रेणियों के दस्तावेज़ अलग हो सकते हैं।",
        "किसी अनधिकृत डाउनलोड की बजाय UIDAI का वर्तमान फॉर्म उपयोग करें।"
      ],
      "steps": [
        "यदि आपका आधार पहले से बना है तो फिर नामांकन करने की बजाय उसे प्राप्त करने या अपडेट करने की सेवा चुनें। पत्र खो जाने का अर्थ नया नंबर जरूरी होना नहीं है।",
        "अधिकृत आधार नामांकन केंद्र खोजें और अपॉइंटमेंट की उपलब्धता देखें। पहली बार नामांकन के लिए केंद्र की प्रक्रिया जरूरी है।",
        "लागू नामांकन फॉर्म और प्रमाण जमा करें। संचालक जनसांख्यिकीय विवरण दर्ज करता है और आयु/श्रेणी के अनुसार जरूरी बायोमेट्रिक लेता है। अंतिम पुष्टि से पहले नाम की वर्तनी, पता और तारीख जाँचें।",
        "नामांकन संदर्भ वाली रसीद लेकर सुरक्षित रखें। अनुरोध की प्रक्रिया के दौरान UIDAI की अपनी स्थिति जाँचने वाली सेवा उपयोग करें।"
      ],
      "fees": "UIDAI के अनुसार पहली बार आधार नामांकन मुफ़्त है। बाद के अपडेट, वैकल्पिक भौतिक उत्पाद और अन्य सेवाओं के अलग शुल्क नियम हैं।",
      "followup": "पहला अनुरोध लंबित होने की वजह से बार-बार नामांकन जमा न करें। स्थिति जाँचें और प्रक्रिया आगे न बढ़े तो UIDAI के आधिकारिक सहायता चैनल से संपर्क करें।",
      "privacy": "नामांकन रसीद, पहचान दस्तावेज़ की स्कैन या बायोमेट्रिक अनधिकृत वेबसाइट या एजेंट को न दें। SarkarPe आवेदकों का नामांकन नहीं करता।"
    }
  },
  "instant-e-pan": {
    "original": {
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
    "translated": {
      "route": "नीचे दी गई सभी शर्तें पूरी हों तो बिना लॉगिन किए ऑनलाइन आवेदन करें।",
      "documents": [
        "आपकी उम्र कम से कम 18 साल हो, आवेदन अपने लिए कर रहे हों और पहले कभी PAN नहीं मिला हो। आयकर कानून 1961 की धारा 160 या 2025 की धारा 303 में बताए गए Representative Assessee वर्ग के लोग भी इस सेवा का इस्तेमाल नहीं कर सकते।",
        "मान्य आधार और उससे जुड़ा चालू मोबाइल नंबर रखें। DigiLocker खाता चाहिए; आवेदन के दौरान नया खाता भी बनाया जा सकता है।",
        "जन्म तारीख का एक मान्य प्रमाण रखें: जन्म प्रमाण पत्र, 10वीं का पास सर्टिफिकेट या मार्कशीट (कम्पार्टमेंट मार्कशीट भी), ड्राइविंग लाइसेंस या CGHS कार्ड।"
      ],
      "steps": [
        "अपने ब्राउज़र में www.incometax.gov.in टाइप करें। ई-फाइलिंग के होम पेज पर Quick Links → Instant e-PAN → Get New e-PAN खोलें।",
        "पात्रता की चार शर्तें पढ़कर टिक करें और DigiLocker व आधार e-KYC की जानकारी इस्तेमाल करने की सहमति दें। निर्देश पढ़कर आगे बढ़ें।",
        "DigiLocker खुलने पर आधार या VID और कैप्चा डालें। आधार से जुड़े मोबाइल का OTP और फिर छह अंकों का सुरक्षा PIN डालें। जरूरत हो तो नया खाता बनाएं। आधार से जुड़ा मोबाइल चालू नहीं है तो पहले उसे अपडेट करें।",
        "DigiLocker में जन्म तारीख का मान्य प्रमाण ढूंढें। नहीं मिल रहा है तो उसे जारी करने वाले विभाग से DigiLocker में मंगाएं। कागज़ी प्रमाण की खुद हस्ताक्षर की हुई स्कैन कॉपी और e-sign का विकल्प केवल तभी चुनें, जब उस दस्तावेज़ के लिए सुविधा हो। दोनों तरीके न चलें तो सामान्य PAN आवेदन का तरीका अपनाएं।",
        "सिर्फ सही दस्तावेज़ चुनें, सहमति की आखिरी तारीख देखें और शेयर करने की अनुमति दें। कई प्रमाण चुनने पर पोर्टल नाम के अक्षर क्रम में सबसे पहला प्रमाण इस्तेमाल करता है।",
        "PAN पोर्टल पर वापस आने के बाद आधार नंबर डालकर अगला OTP मंगाएं और सत्यापन करें। जानकारी का मेल न हो या PAN पहले से जारी है तो रुकें और समस्या ठीक करें। दूसरा PAN बनाने की कोशिश न करें।",
        "आधार की जानकारी जांचें, पिता का नाम डालें, घोषणा स्वीकार करें और आवेदन जमा करें। इस समय ईमेल जोड़ना या उसका सत्यापन जरूरी नहीं है। सफल आवेदन का रसीद नंबर सुरक्षित रखें।"
      ],
      "fees": "Instant e-PAN बिल्कुल मुफ्त है। सामान्य PAN सेवाओं का अलग शुल्क हो सकता है।",
      "followup": "उसी वेबसाइट पर Quick Links → Instant e-PAN → Check Status / Download e-PAN खोलें। आधार नंबर और उससे जुड़े मोबाइल का OTP डालें। PAN जारी हो गया है तो Download e-PAN से डाउनलोड करें। स्थिति देखने या डाउनलोड के लिए लॉगिन जरूरी नहीं है। बाद में ई-फाइलिंग खाता बनाते समय बाकी ईमेल सत्यापन करना जरूरी होगा।",
      "privacy": "SarkarPe पर आधार, PAN, OTP, DigiLocker का पासवर्ड या सुरक्षा PIN कभी न डालें। पैसे लेकर e-PAN चालू करने का दावा करने वाले व्यक्ति को अपना e-PAN न भेजें।"
    }
  },
  "land-records": {
    "original": {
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
    "translated": {
      "route": "उपलब्ध राज्य रिकॉर्ड के लिए ऑनलाइन। प्रमाणित प्रति या विसंगति के मामले में सक्षम राज्य कार्यालय जाना पड़ सकता है।",
      "documents": [
        "राज्य या केंद्रशासित प्रदेश, जिला, गाँव और उस राज्य में आवश्यक भूमि पहचान, जैसे सर्वे, खसरा या प्लॉट नंबर।",
        "निजी तुलना के लिए मूल विलेख, पिछला प्रमाणित रिकॉर्ड या अन्य संबंधित संदर्भ तैयार रखें।",
        "राज्यों में अभिलेखों के नाम अलग-अलग होते हैं। शहरी संपत्ति रिकॉर्ड किसी अलग नगरपालिका प्रणाली में हो सकते हैं।"
      ],
      "steps": [
        "भूमि संसाधन विभाग की राज्यवार RoR (अधिकार अभिलेख) निर्देशिका से शुरुआत करें। सही राज्य या केंद्रशासित प्रदेश चुनें और अधिकार अभिलेख की सेवा पहचानें। हर डैशबोर्ड नागरिक की खोज सेवा नहीं होता। उदाहरण के लिए, इसमें उत्तर प्रदेश के लिए Bhulekh और Bhunaksha तथा कर्नाटक के लिए Bhoomi है; कर्नाटक का अलग नक्शा लिंक वहाँ नहीं दिया गया है।",
        "राज्य की आधिकारिक सेवा में संबंधित क्षेत्र और भूमि पहचान चुनें। अपनी दस्तावेज़ों से रिकॉर्ड का स्थान, पहचान, क्षेत्रफल और तारीख मिलाएँ।",
        "राज्य का नक्शा उपलब्ध हो तो संबंधित भूमि खंड की पहचान के लिए उसका उपयोग करें। लिखित रिकॉर्ड और नक्शे को अलग समझें: नक्शा अकेला स्वामित्व या वर्तमान मालिक की कानूनी पुष्टि नहीं है।",
        "प्रमाणित प्रति, कानूनी उपयोग या सुधार की जरूरत हो तो संबंधित भूमि या राजस्व कार्यालय से संपर्क करें। भुगतान या लेनदेन से पहले रिकॉर्ड का स्रोत और वर्तमान स्थिति जाँचें।"
      ],
      "fees": "यहाँ राष्ट्रीय स्तर पर कोई शुल्क या समय नहीं बताया गया है। राज्य सार्वजनिक रूप से देखने, प्रमाणित प्रति और आवेदन के लिए अलग नियम रख सकता है। संबंधित पोर्टल के वर्तमान नियम देखें।",
      "followup": "भूमि रिकॉर्ड, नामांतरण प्रविष्टि या नक्शा अपने आप स्वामित्व अधिकार की पूरी कानूनी जाँच नहीं है। खरीद, विरासत या विवाद के लिए राज्य-विशिष्ट पेशेवर सलाह और उचित प्रमाणित रिकॉर्ड लें।",
      "privacy": "अज्ञात मध्यस्थों के साथ भूमि विलेख या निजी भूमि-धारक पहचान साझा न करें। यह वेबसाइट भूमि रिकॉर्ड नहीं खोजती और स्वामित्व तय नहीं करती।"
    }
  },
  "land-mutation": {
    "original": {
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
    "translated": {
      "route": "केवल कर्नाटक: Bhoomi आवेदन केंद्र और लागू आधिकारिक स्थिति सुविधाएँ।",
      "documents": [
        "वर्तमान रिकॉर्ड पहचान, अनुरोधित बदलाव का आधार बनने वाला लेनदेन या घटना और राज्य के लिए जरूरी प्रमाण।",
        "बिक्री, विरासत, न्यायालय आदेश, बँटवारा और लिपिकीय सुधार के प्रमाण अलग होते हैं। संबंधित कर्नाटक कार्यालय से सटीक सूची लें।",
        "पहले आवेदन कर चुके हों तो वर्तमान रसीद या मामले का संदर्भ।"
      ],
      "steps": [
        "भूमि संसाधन विभाग की निर्देशिका में कर्नाटक चुनें और राज्य की Bhoomi भूमि रिकॉर्ड प्रणाली खोजें। कलबुर्गी जिले की सरकारी जानकारी में केंद्रों के जरिए RTC और नामांतरण रिकॉर्ड की सुविधा बताई गई है।",
        "निर्धारित करें कि अनुरोध हस्तांतरण से जुड़ा है या गलत राजस्व प्रविष्टि के सुधार से। अपने विशिष्ट मामले के लिए संबंधित कर्नाटक कार्यालय से दस्तावेज़ तैयार करें।",
        "लागू Bhoomi आवेदन केंद्र पर जाएँ और जरूरी प्रमाण जमा करें। जिले की जानकारी के अनुसार आवेदक को एक रसीद संख्या मिलती है; उसे सुरक्षित रखें।",
        "उस संख्या का उपयोग करके आधिकारिक प्रक्रिया से नामांतरण स्थिति देखें। जहाँ लागू हो, प्राप्त RTC और नामांतरण की प्रति मिलाएँ और विसंगति संबंधित कार्यालय से पूछें।"
      ],
      "fees": "केंद्र शुल्क और लागू नामांतरण शुल्क सेवा पर निर्भर है। आधिकारिक कार्यालय से कर्नाटक की वर्तमान दर की पुष्टि करें। पूरे देश के लिए समान शुल्क या तय समय नहीं है।",
      "followup": "नामांतरण कर्नाटक की राजस्व भूमि रिकॉर्ड प्रणाली की प्रविष्टि बदलता है। यह स्वामित्व अधिकार की कानूनी जाँच का विकल्प नहीं है। विवादित हस्तांतरण के लिए सक्षम स्थानीय सलाह और आधिकारिक रिकॉर्ड जरूरी हैं।",
      "privacy": "गारंटी के साथ नामांतरण का दावा करने वाले व्यक्ति को भूमि विलेख या पहचान प्रमाण न भेजें। यह गाइड कोई जानकारी प्राप्त नहीं करता।"
    }
  },
  "fresh-passport": {
    "original": {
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
    },
    "translated": {
      "route": "आधिकारिक Passport Seva से ऑनलाइन शुरू करें और निर्धारित व्यक्तिगत अपॉइंटमेंट पर जाएँ।",
      "documents": [
        "सही घोषणा और आवेदक प्रकार चुनें। यह गाइड भारत में आवेदन करने वाले भारतीय नागरिकों के सामान्य नए पासपोर्ट के लिए है। नवीनीकरण, नाबालिग, विदेश से आवेदन और विशेष मामले अलग हो सकते हैं।",
        "अपने मामले के लिए पहचान, पता और जन्मतिथि के सटीक प्रमाण की जानकारी आधिकारिक दस्तावेज़ सलाहकार से लें।",
        "अपॉइंटमेंट पर माँगे गए वर्तमान मूल और अन्य दस्तावेज़ तैयार रखें। केवल सामान्य पासपोर्ट फोटो या डिजिटल प्रति को पर्याप्त न मानें।"
      ],
      "steps": [
        "स्वयं विदेश मंत्रालय के Passport Seva पोर्टल पर जाएँ और पंजीकरण या लॉगिन करें। पहले पासपोर्ट नहीं है तो reissue के बजाय उचित नए पासपोर्ट की सेवा चुनें।",
        "ऑनलाइन आवेदन पूरा करें। नाम, पता और दूसरे विवरण अपने वास्तविक प्रमाण से मिलाएँ और जमा करने से पहले घोषित श्रेणी जाँचें।",
        "पोर्टल में लागू आधिकारिक शुल्क दें और निर्देश के अनुसार अपॉइंटमेंट तय करें। आवेदन संदर्भ और अपॉइंटमेंट की जानकारी निजी रिकॉर्ड में रखें।",
        "जरूरी दस्तावेज़ लेकर बताए गए Passport Seva Kendra या Post Office Passport Seva Kendra जाएँ। पुलिस सत्यापन और अगले चरण के लिए संबंधित विभाग के निर्देशों का पालन करें।"
      ],
      "fees": "शुल्क सेवा और आवेदक प्रकार के अनुसार बदलता है। Passport Seva का वर्तमान शुल्क कैलकुलेटर या भुगतान स्क्रीन देखें। किसी एक निश्चित शुल्क या पूरी होने के समय का वादा नहीं है।",
      "followup": "Passport Seva में आवेदन की स्थिति देखें। पुलिस सत्यापन का निर्णय Passport Office और लागू श्रेणी के अनुसार होता है। अपॉइंटमेंट या पुलिस की यात्रा अपने आप पासपोर्ट जारी होने का प्रमाण नहीं है।",
      "privacy": "अनधिकृत एजेंट से आवेदन संख्या, जन्मतिथि, पासपोर्ट स्कैन, OTP या लॉगिन साझा न करें। SarkarPe आवेदन सेवा नहीं है।"
    }
  }
};
export function hindiGuide(g:ServiceGuide):ServiceGuide|null {
 const entry=translations[g.id],header=serviceHindi[g.id];
 if(!entry||!header||JSON.stringify(entry.original)!==JSON.stringify(g))return null;
 return {...g,title:header[0],summary:header[1],...entry.translated};
}
