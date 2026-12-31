// Original, human-readable Hindi copy. Official identifiers/URLs/dates are read from the canonical English data, never duplicated.
export const sectionHindi: Record<string, {label:string; short:string; description:string; guide:string[]}> = {
  "jobs": {
    "label": "सरकारी नौकरियाँ",
    "short": "नौकरियाँ",
    "description": "भर्ती के सरकारी नोटिस, कौन आवेदन कर सकता है और आवेदन कहाँ करें, देखें।",
    "guide": [
      "भर्ती करने वाली संस्था का मूल नोटिस पढ़ें। उसमें योग्यता, उम्र गिनने की तारीख, आवेदन शुल्क और आखिरी समय देखें।",
      "पदों और आरक्षण के नियम उसी नोटिस में जाँचें, सोशल मीडिया के स्क्रीनशॉट से नहीं।",
      "भर्ती करने वाली संस्था की सरकारी वेबसाइट से आवेदन करें। जमा किया आवेदन और रसीद सुरक्षित रखें।"
    ]
  },
  "results": {
    "label": "परीक्षा परिणाम",
    "short": "परिणाम",
    "description": "परीक्षा परिणाम के मूल सरकारी स्रोत खोजें। उत्तर कुंजी अलग सूचना है, अंतिम परिणाम नहीं।",
    "guide": [
      "रिज़ल्ट खोलने से पहले परीक्षा का सही नाम, साल, चरण और विज्ञापन नंबर जाँचें।",
      "मूल रिज़ल्ट नोटिस और बाद में हुए बदलाव देखें। शॉर्टलिस्ट, स्कोरकार्ड और अंतिम चयन अलग-अलग चरण हैं।",
      "अपना रोल नंबर, अंक और निजी जानकारी सार्वजनिक न करें। लॉगिन केवल आधिकारिक पोर्टल पर करें।"
    ]
  },
  "admit-cards": {
    "label": "प्रवेश पत्र",
    "short": "प्रवेश पत्र",
    "description": "परीक्षा शहर और प्रवेश पत्र की आधिकारिक जानकारी देखें।",
    "guide": [
      "आधिकारिक भर्ती वेबसाइट पर परीक्षा का सही नाम, चरण, तारीख और क्षेत्र देखें।",
      "प्रवेश पत्र डाउनलोड करने के लिए आधिकारिक निर्देशों का पालन करें। गैर-आधिकारिक पेज पर रजिस्ट्रेशन नंबर न डालें।",
      "प्रवेश पत्र पर छपे रिपोर्टिंग समय, पहचान पत्र और अनुमत सामान के निर्देश पढ़ें।"
    ]
  },
  "schemes": {
    "label": "सरकारी योजनाएँ",
    "short": "योजनाएँ",
    "description": "राष्ट्रीय छात्रवृत्ति पोर्टल और शहरी आवास की सरकारी जानकारी खोजें। यह सारी योजनाओं या खुले आवेदनों की लाइव सूची नहीं है।",
    "guide": [
      "योजना की सरकारी वेबसाइट और अभी लागू नियम पढ़ें। आवेदन करने की शर्तें राज्य, उम्र, आय और अन्य बातों पर निर्भर हो सकती हैं।",
      "देखें कि आपकी श्रेणी के लिए आवेदन खुले हैं या नहीं और आखिरी तारीख क्या है।",
      "छात्रवृत्ति में नया और नवीनीकरण आवेदन अलग रखें। योजना का नाम, साल, छात्र और संस्था की आखिरी तारीख लिख लें। शहरी आवास के लिए PMAY-U 2.0 के अपने शहर और श्रेणी के निर्देश देखें।",
      "आधिकारिक प्रक्रिया अपनाएँ। आधार, बैंक लॉगिन या OTP किसी तीसरे पक्ष को न दें।"
    ]
  },
  "policy": {
    "label": "नीति और सूचनाएँ",
    "short": "नीति",
    "description": "प्रेस रिलीज़ और सरकारी राजपत्र के मूल स्रोत खोजें। यह नीतियों की लाइव सूची नहीं है।",
    "guide": [
      "नोटिस किस मंत्रालय ने और किस तारीख को जारी किया, यह जाँचें। प्रेस रिलीज़, योजना के नियम और कानून अलग दस्तावेज़ हैं।",
      "मूल नोटिस और बाद के बदलाव देखें। छोटी जानकारी में कुछ शर्तें छूट सकती हैं या समय के साथ बदल सकती हैं।",
      "PIB में मंत्रालय, घोषणा का शीर्षक और तारीख मिलाएँ। eGazette में सरकारी अंक, उसे जारी करने वाली संस्था, तारीख और संबंधित धारा देखें।",
      "कोई नियम कब लागू होता है, मूल दस्तावेज़ से जाँचें। बात साफ़ न हो तो जारी करने वाली संस्था से पूछें।"
    ]
  }
};

export const sourceHindi: Record<string, string[]> = {
  "ssc": [
    "कर्मचारी चयन आयोग (SSC)",
    "SSC",
    "भर्ती, परीक्षा और प्रकाशित परिणाम सूचनाओं का आधिकारिक नोटिस बोर्ड। संबंधित सूचना पढ़ें।"
  ],
  "upsc-notice": [
    "UPSC परीक्षा सूचनाएँ",
    "UPSC",
    "परीक्षा की आधिकारिक सूचनाएँ और आवेदन संबंधी जानकारी।"
  ],
  "upsc-recruitment": [
    "UPSC भर्ती विज्ञापन",
    "UPSC",
    "UPSC की भर्तियों के मूल विज्ञापन।"
  ],
  "upsc-results": [
    "UPSC परिणाम और अंकपत्र",
    "UPSC",
    "आयोग के आधिकारिक परिणाम और अंकों की जानकारी देखें।"
  ],
  "rrb": [
    "रेलवे भर्ती बोर्ड की नई साझा वेबसाइट",
    "रेलवे भर्ती बोर्ड (RRB)",
    "जुलाई 2026 में 21 अलग-अलग बोर्ड वेबसाइटों को एक सरकारी वेबसाइट में जोड़ा गया। वहाँ अपना बोर्ड, CEN नंबर और परीक्षा का चरण मिलाएँ। यह सीधे आवेदन या परिणाम का लिंक नहीं है।"
  ],
  "ncs": [
    "राष्ट्रीय करियर सेवा",
    "श्रम और रोजगार मंत्रालय",
    "सरकारी खाली पदों की सूची। सही शर्तों के लिए भर्ती करने वाली संस्था का मूल नोटिस पढ़ें।"
  ],
  "nsp": [
    "राष्ट्रीय छात्रवृत्ति पोर्टल",
    "भारत सरकार",
    "छात्रवृत्ति की सूची, नए आवेदन और पुराने आवेदन को आगे बढ़ाने की जानकारी। छात्र और संस्था की अलग-अलग तारीखें जाँचें।"
  ],
  "pmay": [
    "PMAY-U 2.0 दिशा-निर्देश",
    "आवासन और शहरी कार्य मंत्रालय",
    "शहरी आवास योजना के आधिकारिक प्रश्न-उत्तर और निर्देश। आवेदन से पहले वर्तमान शर्तें देखें।"
  ],
  "pib": [
    "पत्र सूचना कार्यालय (PIB)",
    "भारत सरकार",
    "मंत्रालयों की आधिकारिक प्रेस विज्ञप्तियाँ। प्रेस विज्ञप्ति भर्ती विज्ञापन नहीं होती।"
  ],
  "gazette": [
    "ई-राजपत्र (eGazette)",
    "प्रकाशन विभाग",
    "भारत के आधिकारिक राजपत्र। सही अंक और जारी करने वाली संस्था जाँचें।"
  ]
};

export const toolHindi: Record<string, string[]> = {
  "image-editor": [
    "मुफ़्त इमेज एडिटर",
    "फोटो काटें, घुमाएँ, उसका आकार और जगह बदलें या अपने ब्राउज़र में खाली कैनवास बनाएँ। लाइव प्रीव्यू के साथ JPG या PNG डाउनलोड करें।"
  ],
  "image-converter": [
    "इमेज फ़ॉर्मेट बदलें (WebP, JPG, PNG)",
    "WebP से JPG, PNG से JPG, JPG से PNG या समर्थित WebP आउटपुट बनाएँ।"
  ],
  "resize-image": [
    "फोटो या हस्ताक्षर का आकार बदलें",
    "सही चौड़ाई और ऊँचाई डालें। चाहें तो फ़ाइल का अधिकतम आकार भी तय करें।"
  ],
  "compress-image": [
    "इमेज का KB कम करें",
    "JPG या PNG को चुनी हुई अधिकतम KB सीमा तक छोटा करने की कोशिश करें।"
  ],
  "signature": [
    "हस्ताक्षर का आकार तय करें",
    "उदाहरण के आकार को बदलकर अपना हस्ताक्षर तैयार करें।"
  ],
  "image-to-pdf": [
    "JPG से PDF बनाएँ",
    "JPG या PNG इमेज से PDF बनाएँ। हर A4 पेज पर एक इमेज रहेगी।"
  ],
  "merge-pdf": [
    "PDF जोड़ें",
    "चुनी हुई PDF के पेज फ़ाइल क्रम में जोड़ें।"
  ],
  "pdf-to-word": [
    "PDF से Word (DOCX) बनाएँ",
    "समर्थित PDF का संपादन योग्य टेक्स्ट मुफ़्त Word DOCX में निकालें।"
  ],
  "word-to-pdf": [
    "Word (DOCX) से PDF बनाएँ",
    "समर्थित Word DOCX फ़ाइल से पढ़ने योग्य A4 PDF बनाएँ। अभी सिर्फ़ समर्थित Latin लिपि।"
  ],
  "split-pdf": [
    "PDF के पेज निकालें",
    "चुनी हुई पेज संख्या या सीमा से एक नई PDF बनाएँ।"
  ],
  "compress-pdf": [
    "PDF का KB कम करें",
    "पेजों को इमेज में बदले बिना PDF संरचना का आकार घटाने की कोशिश करें।"
  ],
  "organize-pdf": [
    "PDF पेज व्यवस्थित करें",
    "अपने डिवाइस पर PDF के पेजों का क्रम बदलें, घुमाएँ या हटाएँ।"
  ],
  "join-photo-signature": [
    "फोटो और हस्ताक्षर जोड़ें",
    "एक JPG या PNG में ऊपर फोटो और नीचे हस्ताक्षर रखें।"
  ],
  "age-calculator": [
    "मुफ़्त आयु कैलकुलेटर",
    "परीक्षा के नोटिस में दी गई तारीख के अनुसार अपनी उम्र गिनें और आयु-सीमा से मिलाएँ।"
  ],
  "qr-code-generator": [
    "मुफ़्त QR कोड बनाएँ",
    "वेबसाइट लिंक या सादा टेक्स्ट से स्थानीय PNG QR कोड बनाएँ।"
  ],
  "deadline-planner": [
    "मुफ़्त आखिरी तारीख प्लानर",
    "अपनी जाँची हुई तारीखें लिखें और कैलेंडर इवेंट डाउनलोड करें। चाहें तो इसी ब्राउज़र में सहेजें।"
  ]
};

export const trustHindi: Record<string, {title:string;intro:string;blocks:string[][]}> = {
  "about": {
    "title": "SarkarPe के बारे में",
    "intro": "SarkarPe एक स्वतंत्र सार्वजनिक सूचना और दस्तावेज़ उपकरण वेबसाइट है। हम सरकारी मूल स्रोत खोजने और सामान्य आवेदन फ़ाइलें बिना हमारे सर्वर पर अपलोड किए तैयार करने में मदद करते हैं।",
    "blocks": [
      [
        "हमारी भूमिका",
        "हम सरकारी वेबसाइट, सरकारी एजेंसी, भर्ती संस्था या अधिकृत आवेदन मध्यस्थ नहीं हैं। हम प्रवेश पत्र, परिणाम, प्रमाणपत्र या लाभ जारी नहीं करते। हम संबंधित आधिकारिक स्रोत का लिंक देते हैं और उसे जाँचने का तरीका बताते हैं।"
      ],
      [
        "स्रोत कैसे चुने जाते हैं",
        "हम आधिकारिक एजेंसी पेजों से स्रोत चुनते हैं। जहाँ सीधे लिंक के लिए अनुमति जरूरी है और हमें अनुमति नहीं मिली है, वहाँ लिंक नहीं दिया जा सकता। व्यावहारिक गाइड हमारी अपनी सरल भाषा और स्पष्ट काल्पनिक उदाहरणों में लिखे गए हैं। समीक्षा की गई तारीख वाली सूचनाएँ मूल घोषणाओं से जुड़ी होती हैं। दिखाई गई तारीखें सरकारी नोटिस या आवेदन की हैं, आज स्रोत जाँचा गया है ऐसा दावा नहीं है। एक सीमित स्वचालित परीक्षण में सतीश धवन अंतरिक्ष केंद्र (SDSC SHAR) की चुनी हुई सार्वजनिक भर्ती सूची की जाँच सफल रही है। स्रोत की जाँच होने से सूचना अपने आप वेबसाइट पर प्रकाशित नहीं होती; इसके लिए अलग से तथ्यों की जाँच और प्रकाशन की प्रक्रिया जरूरी है। अगर ऐसी कोई सूचना वेबसाइट पर प्रकाशित होती है, तो उसकी पूरी जानकारी में बताया जाएगा कि तथ्यों की जाँच अपने आप हुई है। यह हर सूचना की पूरी लाइव फ़ीड नहीं है। फ़ैसला लेने से पहले मूल स्रोत और उसके संशोधन देखें। हम सरकारी दस्तावेज़ दोबारा प्रकाशित नहीं करते और उम्मीदवार के रिकॉर्ड नहीं संभालते।"
      ],
      [
        "सुधार और संपादकीय सीमाएँ",
        "हम सामान्य मार्गदर्शन और आधिकारिक सूचना के तथ्य अलग रखते हैं। स्रोत बदलने या गलती की सूचना मिलने पर जारी करने वाली संस्था से जाँचकर सुधार करने की कोशिश करते हैं। हम सरकारी संबद्धता या हर आवेदन की व्यक्तिगत पेशेवर जाँच का दावा नहीं करते। त्रुटि की सूचना संपर्क पेज पर दें।"
      ],
      [
        "हमारे उपकरण",
        "फोटो, हस्ताक्षर, Word DOCX और PDF के उपकरण ब्राउज़र में चलते हैं और उनकी फ़ाइल तथा पेज सीमाएँ बताई जाती हैं। ये फ़ाइल तैयार करने में मदद करते हैं, पर आधिकारिक निर्देश जाँचना आवेदक की जिम्मेदारी है।"
      ]
    ]
  },
  "contact": {
    "title": "संपर्क और सुधार",
    "intro": "गलत जानकारी की सूचना देने और सही आधिकारिक सहायता पाने का तरीका।",
    "blocks": [
      [
        "स्रोत या जानकारी में सुधार",
        "पेज का शीर्षक और मूल आधिकारिक सूचना का URL भेजें। उम्मीदवार की निजी जानकारी, आवेदन फॉर्म या पहचान दस्तावेज़ न भेजें। वेबसाइट में गलती, सुझाव या समस्या के लिए SarkarPe के सहायता ईमेल पर संपर्क करें।"
      ],
      [
        "आवेदन या भुगतान की समस्या",
        "भर्ती संस्था या योजना संचालक की आधिकारिक वेबसाइट से संपर्क करें। SarkarPe आवेदन, परीक्षा रिकॉर्ड या सरकारी भुगतान देख या बदल नहीं सकता।"
      ],
      [
        "गोपनीयता और सुरक्षा",
        "पासवर्ड, पहचान संख्या, OTP, बैंक की जानकारी या निजी दस्तावेज़ किसी सार्वजनिक जगह पर न भेजें।"
      ]
    ]
  },
  "privacy": {
    "title": "गोपनीयता नीति",
    "intro": "SarkarPe की गोपनीयता सूचना। दस्तावेज़ उपकरण आपके ब्राउज़र में स्थानीय रूप से चलने के लिए बनाए गए हैं।",
    "blocks": [
      [
        "दस्तावेज़ तैयार करना",
        "इमेज, DOCX या PDF चुनने पर फ़ाइल आपके ब्राउज़र में स्थानीय रूप से आती है। पेज फ़ाइल या उसकी सामग्री सर्वर पर नहीं भेजता। आउटपुट आपके उपकरण पर डाउनलोड होता है। उपकरण छोड़ने पर फ़ाइल का चयन साफ़ किया जाता है।"
      ],
      [
        "स्थानीय अंतिम तारीख प्लानर",
        "प्लानर आपकी तारीखें या इवेंट का नाम हमारे सर्वर पर नहीं भेजता। यदि आप स्पष्ट रूप से ‘इस उपकरण पर सहेजें’ चुनते हैं, तो इवेंट का नाम, तारीख, समय और UTC ऑफ़सेट इस ब्राउज़र की लोकल स्टोरेज में रहता है। आप एक-एक प्रविष्टि हटा सकते हैं या पूरी सूची साफ़ कर सकते हैं। साझा उपकरण में निजी नाम, उम्मीदवार पहचान या गोपनीय जानकारी न डालें। डाउनलोड की गई कैलेंडर फ़ाइलें आपके उपकरण पर रहती हैं। दूसरे कैलेंडर में आयात करने पर उसकी गोपनीयता, सिंक और सूचनाएँ उसी प्रदाता के नियंत्रण में हैं। प्लानर रिमाइंडर नहीं भेजता।"
      ],
      [
        "वेबसाइट के अनुरोध",
        "आपका ब्राउज़र वेबसाइट दिखाने के लिए पेज और स्थानीय संसाधन माँगता है। होस्टिंग प्रदाता सामान्य अनुरोध की जानकारी सेवा देने या दुरुपयोग रोकने के लिए इस्तेमाल कर सकते हैं। हम उपयोगकर्ता खाते नहीं चलाते और आधार, भुगतान या आवेदन लॉगिन जानकारी नहीं माँगते।"
      ],
      [
        "वेबसाइट का इस्तेमाल समझना",
        "हम Cloudflare Web Analytics से यह समझते हैं कि कौन-से पेज खुले, लोग कहाँ से आए और पेज खुलने में कितना समय लगा। इसका ब्राउज़र स्क्रिप्ट पेज की गति की जानकारी Cloudflare को भेजता है। Cloudflare के अनुसार यह सेवा ट्रैफिक मापने के लिए कुकी या लोकल स्टोरेज इस्तेमाल नहीं करती और किसी व्यक्ति की अलग पहचान नहीं बनाती। सामान्य वेब अनुरोध के साथ मिलने वाला IP पता यह सेवा नज़दीकी Cloudflare डेटा केंद्र पर हटाती है और अपने मुख्य एनालिटिक्स डेटाबेस या लॉग में नहीं रखती। होस्टिंग और सुरक्षा के लिए सामान्य अनुरोध की जानकारी अलग है, जैसा ऊपर बताया गया है। हम इस सेवा का विज्ञापन प्रोफाइल, उपयोगकर्ता खाते या दस्तावेज़ों की सामग्री के लिए इस्तेमाल नहीं करते।"
      ],
      [
        "सहायता ईमेल",
        "यदि आप SarkarPe को ईमेल करते हैं तो आपका ईमेल पता और संदेश संबंधित ईमेल प्रदाताओं के पास जाता है। इसका उपयोग आपके अनुरोध की समीक्षा और उत्तर के लिए होता है। केवल जरूरी सूचना दें और पहचान दस्तावेज़, पासवर्ड, OTP या अन्य संवेदनशील आवेदक डेटा कभी न भेजें।"
      ],
      [
        "सरकारी बाहरी लिंक",
        "लिंक खोलने पर दूसरी वेबसाइट की अपनी गोपनीयता नीतियाँ और शर्तें लागू होती हैं। संवेदनशील सरकारी लेनदेन आधिकारिक पोर्टल पर ही करें।"
      ],
      [
        "विज्ञापन और कुकी",
        "अभी हमारी वेबसाइट दूसरे पक्ष के विज्ञापन नहीं दिखाती और विज्ञापन वाली कुकी इस्तेमाल नहीं करती। Google AdSense अभी चालू नहीं है। भविष्य में विज्ञापन शुरू होने पर Google और बताए गए अन्य विज्ञापन प्रदाता विज्ञापन दिखाने, उनके नतीजे समझने और गलत इस्तेमाल रोकने के लिए कुकी, वेब बीकन (छोटे ट्रैकिंग संकेत), IP पते या दूसरे पहचान संकेत इस्तेमाल कर सकते हैं। जहाँ अनुमति हो, विज्ञापन वाली कुकी इस और दूसरी वेबसाइटों पर आपकी पिछली गतिविधि के आधार पर आपकी पसंद के विज्ञापन दिखा सकती हैं। विज्ञापन शुरू करने से पहले हम असली प्रदाताओं और डेटा के इस्तेमाल की जानकारी इस नीति में देंगे, ज़रूरी सहमति और गोपनीयता के विकल्प उपलब्ध कराएँगे और जाँचेंगे कि दस्तावेज़ व टूल में डाली गई जानकारी आपके उपकरण पर ही रहे। नीचे के लिंक Google की विज्ञापन गोपनीयता और अपनी पसंद के विज्ञापन बंद करने के विकल्प समझाते हैं। इसका मतलब यह नहीं है कि SarkarPe पर अभी विज्ञापन चल रहे हैं।"
      ],
      [
        "भाषा की पसंद",
        "जब आप English या हिन्दी चुनते हैं, केवल भाषा (‘en’ या ‘hi’) इस ब्राउज़र की लोकल स्टोरेज में रखी जा सकती है। यह खाते या व्यक्तिगत जानकारी से नहीं जुड़ी है। किसी भी समय भाषा बदलें या ब्राउज़र की साइट सेटिंग से इसे साफ़ करें।"
      ]
    ]
  },
  "terms": {
    "title": "शर्तें और अस्वीकरण",
    "intro": "SarkarPe स्वतंत्र सूचना खोजने और सामान्य स्थानीय दस्तावेज़ उपकरणों की सुविधा देता है।",
    "blocks": [
      [
        "स्वतंत्र जानकारी",
        "SarkarPe आधिकारिक सरकारी पोर्टल नहीं है। पात्रता, तारीख, शुल्क, आवेदन का निर्णय और परीक्षा के नियम मूल भर्ती संस्था, मंत्रालय या सरकारी सूचना तय करती है।"
      ],
      [
        "दस्तावेज़ उपकरणों का उपयोग",
        "केवल उन्हीं फ़ाइलों पर काम करें जिनके उपयोग की आपको अनुमति है। उपकरण आकार कम या बदल सकते हैं, फ़ॉर्मेट बदल सकते हैं, फ़ाइलें जोड़ सकते हैं या पेज निकाल सकते हैं। ये किसी सरकारी शर्त से मेल होने की प्रमाणित पुष्टि या आधिकारिक प्रमाणपत्र नहीं बनाते। हर आउटपुट जाँचें।"
      ],
      [
        "सीमाएँ",
        "स्रोत की उपलब्धता, आवेदन की समय-सीमा और शर्तें बदल सकती हैं। बाहरी लिंक का पता उसके मालिक द्वारा बदला जा सकता है। हम सरकारी आवेदन, भुगतान या उम्मीदवार की निजी जानकारी स्वीकार या जमा नहीं करते।"
      ]
    ]
  }
};

export const noticeHindi: Record<string, {enTitle:string;enSummary:string;title:string;summary:string}> = {
  "acc-cee-2027-admit-card": {
    "enTitle": "ACC CEE January 2027 admit card release",
    "enSummary": "The 28 December NTA notice confirms admit cards for the January 2027 Army Cadet College entrance examination. The computer-based test is scheduled for 4 January, noon to 3 pm.",
    "title": "ACC CEE जनवरी 2027 प्रवेश पत्र",
    "summary": "NTA की 28 दिसंबर सूचना जनवरी 2027 आर्मी कैडेट कॉलेज प्रवेश परीक्षा के प्रवेश पत्रों की पुष्टि करती है। कंप्यूटर आधारित परीक्षा 4 जनवरी को दोपहर 12 से 3 बजे तक निर्धारित है।"
  },
  "cmat-2027-correction": {
    "enTitle": "CMAT 2027 application correction window",
    "enSummary": "NTA’s 28 December notice sets a one-time CMAT correction window for 29–31 December, including permitted changes to educational details, category and examination city choices. The examination is scheduled for 11 February 2027.",
    "title": "CMAT 2027 आवेदन सुधार अवधि",
    "summary": "NTA की 28 दिसंबर सूचना CMAT में एक बार सुधार की अवधि 29–31 दिसंबर बताती है। अनुमति वाले बदलावों में शैक्षिक जानकारी, श्रेणी और परीक्षा शहर विकल्प शामिल हैं। परीक्षा 11 फरवरी 2027 को निर्धारित है।"
  },
  "swayam-2026-imb26-city": {
    "enTitle": "SWAYAM July 2026 exam city slip: IMB26_MG250",
    "enSummary": "NTA’s 27 December notice says the advance city slip is available for course IMB26_MG250 only. The course examinations are scheduled for 7–9 January 2027; the separate admit card is not included.",
    "title": "SWAYAM जुलाई 2026 परीक्षा शहर पर्ची: IMB26_MG250",
    "summary": "NTA की 27 दिसंबर सूचना कहती है कि अग्रिम परीक्षा शहर पर्ची केवल IMB26_MG250 पाठ्यक्रम के लिए उपलब्ध है। इसकी परीक्षाएँ 7–9 जनवरी 2027 निर्धारित हैं; अलग प्रवेश पत्र इसमें शामिल नहीं है।"
  },
  "ugc-net-2026-dec-provisional-key": {
    "enTitle": "UGC-NET December 2026 provisional answer keys",
    "enSummary": "NTA issued provisional answer keys for the December examination. The notice’s challenge period ended on 29 December; this is not a final result.",
    "title": "UGC-NET दिसंबर 2026 अस्थायी उत्तर कुंजी",
    "summary": "NTA ने दिसंबर परीक्षा की अस्थायी उत्तर कुंजी जारी की। आपत्ति की अवधि 29 दिसंबर को समाप्त हुई थी। यह अंतिम परिणाम नहीं है।"
  },
  "upsc-16-2026": {
    "enTitle": "UPSC recruitment advertisement 16/2026",
    "enSummary": "The Commission published direct recruitment posts on 26 December. The application window is scheduled to begin on 14 January, including Junior Scientific Officer (Psychology) in Railway Board.",
    "title": "UPSC भर्ती विज्ञापन 16/2026",
    "summary": "आयोग ने 26 दिसंबर को सीधी भर्ती के पद प्रकाशित किए। आवेदन 14 जनवरी से शुरू होना निर्धारित है, जिसमें रेलवे बोर्ड में Junior Scientific Officer (Psychology) भी शामिल है।"
  },
  "cuet-pg-2027-application": {
    "enTitle": "CUET PG 2027 applications",
    "enSummary": "NTA announced postgraduate entrance applications from 21 December. The regular application and fee deadline is 11 January, with a separate late-fee window proposed for 12–15 January.",
    "title": "CUET PG 2027 आवेदन",
    "summary": "NTA ने स्नातकोत्तर प्रवेश के लिए 21 दिसंबर से आवेदन की घोषणा की। नियमित आवेदन और शुल्क की अंतिम तारीख 11 जनवरी है। 12–15 जनवरी के लिए अलग विलंब शुल्क अवधि प्रस्तावित है।"
  },
  "upsc-cbi-dsp-ldce-2027": {
    "enTitle": "CBI DSP departmental examination 2027",
    "enSummary": "The limited departmental competitive examination concerns CBI Deputy Superintendent of Police vacancies. It is not a general public recruitment opening.",
    "title": "CBI DSP विभागीय परीक्षा 2027",
    "summary": "सीमित विभागीय प्रतियोगी परीक्षा CBI उप पुलिस अधीक्षक पदों से जुड़ी है। यह आम जनता के लिए भर्ती नहीं है।"
  },
  "upsc-15-2026-assistant-legislative-counsel": {
    "enTitle": "Assistant Legislative Counsel recruitment • UPSC 15/2026",
    "enSummary": "UPSC re-advertised the eight Assistant Legislative Counsel posts, vacancy number 26121501212. The corresponding advertisement 12/2026 recruitment was cancelled; earlier applicants need to apply afresh.",
    "title": "सहायक विधायी परामर्शदाता भर्ती • UPSC 15/2026",
    "summary": "UPSC ने Assistant Legislative Counsel के आठ पद, रिक्ति संख्या 26121501212, फिर से विज्ञापित किए। विज्ञापन 12/2026 की संबंधित भर्ती रद्द हुई थी। पहले के आवेदकों को नया आवेदन करना है।"
  },
  "goa-gssc-05-2026-light-driver": {
    "enTitle": "Goa Light Vehicle Driver recruitment • GSSC 05/2026",
    "enSummary": "The detailed Group C advertisement includes Light Vehicle Driver posts across Goa departments. A supplementary notice on 23 December changes selection-test rules and leaves other conditions unchanged.",
    "title": "गोवा हल्के वाहन चालक भर्ती • GSSC 05/2026",
    "summary": "विस्तृत समूह C विज्ञापन में गोवा के विभागों के हल्के वाहन चालक पद हैं। 23 दिसंबर के पूरक नोटिस में चयन परीक्षा नियम बदले गए, अन्य शर्तें नहीं।"
  },
  "goa-gssc-06-2026-food-safety-officer": {
    "enTitle": "Goa Food Safety Officer recruitment • GSSC 06/2026",
    "enSummary": "The 15 December detailed advertisement lists Food Safety Officer posts and gives 5 January 2027 as the deadline. Its published brief shows an inconsistent year; verify the current portal and any correction before acting.",
    "title": "गोवा खाद्य सुरक्षा अधिकारी भर्ती • GSSC 06/2026",
    "summary": "15 दिसंबर के विस्तृत विज्ञापन में खाद्य सुरक्षा अधिकारी पद और अंतिम तारीख 5 जनवरी 2027 है। संक्षिप्त नोटिस में वर्ष अलग है; पोर्टल और संशोधन से पुष्टि करें।"
  },
  "goa-gssc-06-2026-veterinary-assistant": {
    "enTitle": "Goa Veterinary Assistant recruitment • GSSC 06/2026",
    "enSummary": "Item 2 in the detailed advertisement covers Veterinary Assistant posts. The detailed application deadline is 5 January 2027, but the brief shows a different year; verify the issuer's portal.",
    "title": "गोवा पशु चिकित्सा सहायक भर्ती • GSSC 06/2026",
    "summary": "विस्तृत विज्ञापन के आइटम 2 में पशु चिकित्सा सहायक पद हैं। उसमें अंतिम तारीख 5 जनवरी 2027 है, लेकिन संक्षिप्त नोटिस में वर्ष अलग है। जारी करने वाली संस्था के पोर्टल से पुष्टि करें।"
  },
  "goa-gssc-2027-jan-cbt2": {
    "enTitle": "Goa GSSC CBT-II exam on 3 January 2027",
    "enSummary": "The Commission scheduled second-tier computer tests for named posts under earlier advertisements and stated that e-admit cards would be available after 24 December.",
    "title": "गोवा GSSC CBT-II परीक्षा: 3 जनवरी 2027",
    "summary": "आयोग ने पुराने विज्ञापनों के बताए गए पदों की दूसरे चरण की कंप्यूटर परीक्षा निर्धारित की और कहा कि ई-प्रवेश पत्र 24 दिसंबर के बाद उपलब्ध होंगे।"
  }
};

export const serviceHindi: Record<string, string[]> = {
  "aadhaar-mobile-update": [
    "आधार का मोबाइल नंबर बदलें या दर्ज करें",
    "पुराने नंबर का सत्यापन कर सकते हैं तो आधिकारिक आधार ऐप चुनें; नहीं तो केंद्र जाएँ।"
  ],
  "aadhaar-address-update": [
    "आधार का पता बदलें",
    "स्वीकृत पते का प्रमाण या पात्र होने पर परिवार के मुखिया वाला विकल्प अपनाएँ। पता बदलना और दस्तावेज़ अपडेट अलग हैं।"
  ],
  "aadhaar-photo-email-update": [
    "आधार की फोटो या ईमेल बदलें",
    "फोटो के लिए केंद्र जाना होता है; पात्र आधार धारक आधिकारिक ऐप में ईमेल जोड़ या बदल सकते हैं।"
  ],
  "aadhaar-enrolment": [
    "पहली बार आधार बनवाएँ",
    "नामांकन केंद्र, आवश्यक प्रमाण, पहली बार का शुल्क और स्थिति जाँचने का तरीका समझें।"
  ],
  "instant-e-pan": [
    "आधार और DigiLocker से Instant e-PAN",
    "वर्तमान मुफ़्त प्रक्रिया में DigiLocker का जन्मतिथि प्रमाण शामिल है। पहले से PAN आवंटित व्यक्ति के लिए यह नहीं है।"
  ],
  "land-records": [
    "अपने राज्य के भूमि रिकॉर्ड और नक्शे खोजें",
    "राज्य के संबंधित अधिकार अभिलेख, भूमि नक्शे और पंजीकरण सेवाएँ देखें। पूरे भारत में एक ही प्रक्रिया नहीं है।"
  ],
  "land-mutation": [
    "कर्नाटक में भूमि नामांतरण: Bhoomi और RTC रिकॉर्ड",
    "नामांतरण अनुरोध के लिए कर्नाटक की Bhoomi सेवा और आवेदन केंद्र का उपयोग करें, फिर रसीद की स्थिति देखें।"
  ],
  "fresh-passport": [
    "नया भारतीय पासपोर्ट बनवाएँ",
    "सही आवेदन श्रेणी, अपॉइंटमेंट और मूल दस्तावेज तैयार करें। पुलिस सत्यापन आपके मामले पर निर्भर करता है।"
  ]
};

export const resultSourceHindi: Record<string,string[]> = {
  "cbse-portal": [
    "CBSE कक्षा 10 और 12 का आधिकारिक बोर्ड",
    "दोनों कक्षाओं के लिए यही एक सरकारी निर्देशिका है। यहाँ CBSE खोजें, फिर अपना साल, कक्षा और परीक्षा सत्र चुनकर मूल परिणाम सेवा खोलें। यहाँ किसी व्यक्ति का परिणाम नहीं दिखाया जाता।"
  ],
  "rajasthan-board": [
    "राजस्थान बोर्ड की निर्देशिका",
    "राजस्थान का संबंधित शिक्षा बोर्ड खोजें, फिर उसकी आधिकारिक विद्यार्थी परिणाम सेवा जाँचें।"
  ],
  "mp-board": [
    "मध्य प्रदेश बोर्ड की निर्देशिका",
    "मध्य प्रदेश का संबंधित शिक्षा बोर्ड खोजें और उसकी आधिकारिक परिणाम सेवा देखें।"
  ],
  "karnataka-board": [
    "कर्नाटक बोर्ड की निर्देशिका",
    "कर्नाटक का संबंधित शिक्षा बोर्ड खोजें और उसकी आधिकारिक परिणाम सेवा देखें।"
  ],
  "west-bengal-board": [
    "पश्चिम बंगाल बोर्ड की निर्देशिका",
    "पश्चिम बंगाल का संबंधित शिक्षा बोर्ड खोजें और उसकी आधिकारिक परिणाम सेवा देखें।"
  ],
  "chhattisgarh-board": [
    "छत्तीसगढ़ बोर्ड की निर्देशिका",
    "छत्तीसगढ़ का संबंधित शिक्षा बोर्ड खोजें और उसकी आधिकारिक परिणाम सेवा देखें।"
  ],
  "other-state-boards": [
    "अन्य राज्य शिक्षा बोर्ड",
    "सरकारी निर्देशिका में राज्य और संस्था के अनुसार खोजें। यह छात्र का परिणाम निकालने की सेवा नहीं है।"
  ],
  "neet-portal": [
    "NEET आधिकारिक सूचना निर्देशिका",
    "केंद्रीय आधिकारिक नोटिस पोर्टल में सही NEET परीक्षा और वर्ष खोजें।"
  ],
  "jee-portal": [
    "JEE Main आधिकारिक सूचना निर्देशिका",
    "NTA सूचना पोर्टल पर JEE Main का सही सत्र और वर्ष देखें। JEE Advanced की अलग आयोजक संस्था है, उसकी आधिकारिक वेबसाइट सीधे खोजें।"
  ],
  "ssc-portal": [
    "SSC नोटिस बोर्ड",
    "परीक्षा, चरण और परिणाम की सूचना खोजें। बाद के संशोधन भी जाँचें।"
  ],
  "railway-portal": [
    "रेलवे भर्ती बोर्ड की नई साझा वेबसाइट",
    "जुलाई 2026 में क्षेत्रीय बोर्ड वेबसाइटें एक सरकारी वेबसाइट में जोड़ी गईं। अपना CEN नंबर, बोर्ड और परीक्षा का चरण मिलाएँ। यह सीधे परिणाम का लिंक नहीं है।"
  ],
  "upsc-portal": [
    "UPSC परिणाम और अंकपत्र",
    "सही परीक्षा, भर्ती चरण और अंकपत्र या अंतिम परिणाम की सूचना देखें।"
  ],
  "aiims-portal": [
    "AIIMS की आधिकारिक संस्था खोजें",
    "आधिकारिक संस्था निर्देशिका से AIIMS नई दिल्ली खोजें, फिर भर्ती या NORCET सूचना खोलें। यह सीधे परिणाम की सेवा नहीं है।"
  ],
  "nta-portal": [
    "NTA परीक्षा सूचनाएँ",
    "केंद्रीय आधिकारिक सूचना पोर्टल में परीक्षा और वर्ष खोजें; परिणाम जारी हो चुका है ऐसा न मानें।"
  ]
};
export const resultCategoryHindi: Record<string,string> = {
  "cbse": "CBSE कक्षा 10 और 12",
  "state-boards": "राज्य बोर्ड परिणाम",
  "neet": "NEET",
  "jee": "JEE",
  "ssc": "SSC",
  "railway": "रेलवे RRB",
  "upsc": "UPSC",
  "aiims": "AIIMS",
  "other-nta": "अन्य NTA परीक्षाएँ"
};

// Individual field translations are rendered only if the current source value is an exact match.
export const noticeFieldHindi: Record<string,Record<string,{en:string;hi:string}>> = {
  "acc-cee-2027-admit-card": {
    "eligibility": {
      "en": "Registered candidates for the named ACC CEE examination only.",
      "hi": "केवल संबंधित ACC CEE परीक्षा में पंजीकृत उम्मीदवार।"
    },
    "deadlineText": {
      "en": "4 January 2027 (exam date; not an application deadline)",
      "hi": "4 जनवरी 2027 (परीक्षा की तारीख, आवेदन की अंतिम तारीख नहीं)"
    },
    "windowLabel": {
      "en": "Exam scheduled",
      "hi": "निर्धारित परीक्षा"
    },
    "nextStep": {
      "en": "Use the ACC candidate service with your application number and password; preserve the downloaded card without altering any entry.",
      "hi": "आवेदन संख्या और पासवर्ड से ACC उम्मीदवार सेवा खोलें। डाउनलोड किया प्रवेश पत्र सुरक्षित रखें और उसमें कोई जानकारी न बदलें।"
    },
    "agency": {
      "en": "National Testing Agency",
      "hi": "राष्ट्रीय परीक्षा एजेंसी (NTA)"
    }
  },
  "cmat-2027-correction": {
    "eligibility": {
      "en": "Registered CMAT 2027 candidates; only the fields in Annexure 1 may be corrected.",
      "hi": "CMAT 2027 के पंजीकृत उम्मीदवार; केवल परिशिष्ट 1 में बताए फ़ील्ड सुधारे जा सकते हैं।"
    },
    "deadlineText": {
      "en": "31 December 2026, 11:50 pm IST",
      "hi": "31 दिसंबर 2026, रात 11:50 बजे IST"
    },
    "windowLabel": {
      "en": "Correction period",
      "hi": "सुधार अवधि"
    },
    "nextStep": {
      "en": "Sign in to your existing account on the official CMAT candidate portal. Check the categories of permitted and locked fields below, pay any required difference and submit once.",
      "hi": "आधिकारिक CMAT उम्मीदवार पोर्टल में अपने मौजूदा खाते से प्रवेश करें। अनुमति वाले और लॉक किए गए फ़ील्ड की श्रेणियाँ जाँचें, आवश्यक शुल्क का अंतर दें और केवल एक बार जमा करें।"
    },
    "agency": {
      "en": "National Testing Agency",
      "hi": "राष्ट्रीय परीक्षा एजेंसी (NTA)"
    }
  },
  "swayam-2026-imb26-city": {
    "eligibility": {
      "en": "Registered candidates for course IMB26_MG250, not all SWAYAM courses.",
      "hi": "केवल IMB26_MG250 कोर्स के पंजीकृत उम्मीदवार, सभी SWAYAM कोर्स नहीं।"
    },
    "deadlineText": {
      "en": "7–9 January 2027 (exam days)",
      "hi": "7–9 जनवरी 2027 (परीक्षा के दिन)"
    },
    "windowLabel": {
      "en": "Exam scheduled",
      "hi": "निर्धारित परीक्षा"
    },
    "nextStep": {
      "en": "Sign in to the SWAYAM candidate service using your application number and password to download the allocated city slip. The admit card will be issued separately; a city slip is not an admit card.",
      "hi": "आवंटित परीक्षा शहर पर्ची डाउनलोड करने के लिए आवेदन संख्या और पासवर्ड से SWAYAM उम्मीदवार सेवा में प्रवेश करें। प्रवेश पत्र अलग जारी होगा; शहर पर्ची प्रवेश पत्र नहीं है।"
    },
    "agency": {
      "en": "National Testing Agency",
      "hi": "राष्ट्रीय परीक्षा एजेंसी (NTA)"
    }
  },
  "ugc-net-2026-dec-provisional-key": {
    "eligibility": {
      "en": "Registered UGC-NET December 2026 candidates.",
      "hi": "UGC-NET दिसंबर 2026 के पंजीकृत उम्मीदवार।"
    },
    "deadlineText": {
      "en": "29 December 2026, 11:50 pm IST",
      "hi": "29 दिसंबर 2026, रात 11:50 बजे IST"
    },
    "windowLabel": {
      "en": "Challenge deadline",
      "hi": "आपत्ति की अंतिम तारीख"
    },
    "nextStep": {
      "en": "Check subsequent official notices for the final key or result. Do not submit personal responses on SarkarPe.",
      "hi": "अंतिम उत्तर कुंजी या परिणाम के लिए बाद की आधिकारिक सूचनाएँ देखें। SarkarPe पर निजी उत्तर जमा न करें।"
    },
    "agency": {
      "en": "National Testing Agency",
      "hi": "राष्ट्रीय परीक्षा एजेंसी (NTA)"
    }
  },
  "upsc-16-2026": {
    "eligibility": {
      "en": "Post-specific qualifications, age, experience and reservation requirements; read the vacancy number in the advertisement.",
      "hi": "पद-विशिष्ट योग्यता, आयु, अनुभव और आरक्षण की शर्तें। विज्ञापन में रिक्ति संख्या पढ़ें।"
    },
    "deadlineText": {
      "en": "3 February 2027, 6 pm IST",
      "hi": "3 फरवरी 2027, शाम 6 बजे IST"
    },
    "windowLabel": {
      "en": "Application period",
      "hi": "आवेदन अवधि"
    },
    "nextStep": {
      "en": "Select the relevant post, read its essential criteria and apply through the Commission’s portal during the stated application window. Check corrigenda first.",
      "hi": "संबंधित पद चुनें, अनिवार्य पात्रता पढ़ें और तय आवेदन अवधि में आयोग के पोर्टल से आवेदन करें। पहले संशोधन देखें।"
    },
    "agency": {
      "en": "Union Public Service Commission",
      "hi": "संघ लोक सेवा आयोग (UPSC)"
    }
  },
  "cuet-pg-2027-application": {
    "eligibility": {
      "en": "Applicants seeking postgraduate admission; participating institutions set programme-specific admission criteria.",
      "hi": "स्नातकोत्तर प्रवेश चाहने वाले आवेदक। संबंधित संस्थाएँ कार्यक्रम के लिए अलग प्रवेश पात्रता तय करती हैं।"
    },
    "deadlineText": {
      "en": "11 January 2027, 11:50 pm IST (regular)",
      "hi": "11 जनवरी 2027, रात 11:50 बजे IST (नियमित आवेदन)"
    },
    "windowLabel": {
      "en": "Regular application period",
      "hi": "नियमित आवेदन अवधि"
    },
    "nextStep": {
      "en": "Select your institution and required test paper, sign in to My NTA and choose CUET PG 2027. Pay the applicable category fee and save the confirmation page.",
      "hi": "अपना संस्थान और आवश्यक परीक्षा पेपर चुनें, My NTA में प्रवेश करके CUET PG 2027 चुनें। लागू श्रेणी शुल्क जमा करें और पुष्टि पेज सुरक्षित रखें।"
    },
    "agency": {
      "en": "National Testing Agency",
      "hi": "राष्ट्रीय परीक्षा एजेंसी (NTA)"
    }
  },
  "upsc-cbi-dsp-ldce-2027": {
    "eligibility": {
      "en": "Only the departmental CBI candidates specified by the rules, not general applicants.",
      "hi": "नियमों में बताई गई विभागीय CBI श्रेणी के उम्मीदवार ही, आम आवेदक नहीं।"
    },
    "vacancy": {
      "en": "14 tentative vacancies stated in the 16 December examination notice; departmental rules apply.",
      "hi": "16 दिसंबर की परीक्षा सूचना में 14 संभावित रिक्तियाँ; विभागीय नियम लागू।"
    },
    "deadlineText": {
      "en": "5 January 2027, 6 pm IST",
      "hi": "5 जनवरी 2027, शाम 6 बजे IST"
    },
    "windowLabel": {
      "en": "Online application period",
      "hi": "ऑनलाइन आवेदन अवधि"
    },
    "nextStep": {
      "en": "Eligible departmental candidates should check the 16 December notice and route the required application through the prescribed official channel.",
      "hi": "पात्र विभागीय उम्मीदवार 16 दिसंबर की सूचना देखें और निर्धारित आधिकारिक माध्यम से जरूरी आवेदन भेजें।"
    },
    "agency": {
      "en": "Union Public Service Commission",
      "hi": "संघ लोक सेवा आयोग (UPSC)"
    }
  },
  "upsc-15-2026-assistant-legislative-counsel": {
    "eligibility": {
      "en": "Applicants meeting the legal qualification and one of the experience or practitioner conditions in the full advertisement.",
      "hi": "पूरे विज्ञापन की कानूनी योग्यता और अनुभव या प्रैक्टिशनर की बताई गई किसी एक शर्त को पूरा करने वाले आवेदक।"
    },
    "qualification": {
      "en": "Law degree or equivalent plus one of the specified legal career, experience or practitioner routes. Consult the full alternatives.",
      "hi": "कानून की डिग्री या समकक्ष, साथ में बताई गई कानूनी करियर, अनुभव या प्रैक्टिशनर शर्तों में से एक। संपूर्ण विकल्प विज्ञापन में देखें।"
    },
    "vacancy": {
      "en": "8 advertised vacancies, including specified category reservations.",
      "hi": "8 विज्ञापित रिक्तियाँ; बताई गई श्रेणियों का आरक्षण शामिल है।"
    },
    "age": {
      "en": "Upper age limits: UR/EWS 40, OBC 43, SC 45 years; other applicable concessions and route-specific requirements are in the notice.",
      "hi": "ऊपरी आयु सीमा: UR/EWS 40 वर्ष, OBC 43 वर्ष, SC 45 वर्ष। अन्य लागू छूट और विकल्प-विशिष्ट शर्तें सूचना में हैं।"
    },
    "fee": {
      "en": "₹25, with women, SC/ST and eligible PwBD applicants exempt.",
      "hi": "₹25; महिलाएँ, SC/ST और पात्र PwBD आवेदक शुल्क से मुक्त।"
    },
    "deadlineText": {
      "en": "1 January 2027, 6 pm IST",
      "hi": "1 जनवरी 2027, शाम 6 बजे IST"
    },
    "windowLabel": {
      "en": "Online application period",
      "hi": "ऑनलाइन आवेदन अवधि"
    },
    "nextStep": {
      "en": "Select vacancy 26121501212 in the UPSC portal, use the new advertisement and confirm eligibility. Do not reuse an earlier cancelled application.",
      "hi": "UPSC पोर्टल पर रिक्ति 26121501212 चुनें, नया विज्ञापन देखें और पात्रता जाँचें। पहले के रद्द आवेदन का उपयोग न करें।"
    },
    "agency": {
      "en": "Union Public Service Commission",
      "hi": "संघ लोक सेवा आयोग (UPSC)"
    }
  },
  "goa-gssc-05-2026-light-driver": {
    "eligibility": {
      "en": "Candidates meeting the driving licence, Konkani and advertised residence/Employment Exchange and qualification requirements.",
      "hi": "ड्राइविंग लाइसेंस, कोंकणी व विज्ञापित निवास/रोजगार कार्यालय और योग्यता शर्तें पूरी करने वाले उम्मीदवार।"
    },
    "qualification": {
      "en": "SSC/Class 10 or the recognized ITI/equivalent route where permitted, light vehicle licence and Konkani knowledge.",
      "hi": "SSC/कक्षा 10 या अनुमति अनुसार मान्यता प्राप्त ITI/समकक्ष विकल्प, हल्के वाहन का लाइसेंस और कोंकणी का ज्ञान।"
    },
    "vacancy": {
      "en": "52 driver posts in the advertisement; vacancies are tentative.",
      "hi": "विज्ञापन में 52 चालक पद; पदों की संख्या अभी पक्की नहीं है।"
    },
    "region": {
      "en": "Goa",
      "hi": "गोवा"
    },
    "age": {
      "en": "Maximum 45 years, with applicable official relaxations.",
      "hi": "अधिकतम 45 वर्ष, लागू आधिकारिक छूट सहित।"
    },
    "fee": {
      "en": "Pay levels 1–3: ₹200 UR; ₹50 SC/ST; ₹100 OBC/EWS; PwD exempt.",
      "hi": "वेतन स्तर 1–3: UR ₹200; SC/ST ₹50; OBC/EWS ₹100; PwD शुल्क मुक्त।"
    },
    "deadlineText": {
      "en": "4 January 2027; exact closing time not stated in the detailed notice",
      "hi": "4 जनवरी 2027; विस्तृत सूचना में सटीक अंतिम समय नहीं दिया गया।"
    },
    "windowLabel": {
      "en": "Application deadline",
      "hi": "आवेदन की अंतिम तारीख"
    },
    "nextStep": {
      "en": "Read item 1 and the 23 December supplementary notice; confirm residence documents, licence, category and the portal's exact closing time. Submit only through GSSC.",
      "hi": "आइटम 1 और 23 दिसंबर का पूरक नोटिस पढ़ें। निवास प्रमाण, लाइसेंस, श्रेणी और पोर्टल के अंतिम समय की पुष्टि करें। केवल GSSC के माध्यम से जमा करें।"
    },
    "agency": {
      "en": "Goa Staff Selection Commission",
      "hi": "गोवा कर्मचारी चयन आयोग (GSSC)"
    }
  },
  "goa-gssc-06-2026-food-safety-officer": {
    "eligibility": {
      "en": "Applicants with listed relevant science, food or medicine qualifications, Konkani knowledge, and the advertised residence and documents.",
      "hi": "बताई गई विज्ञान, खाद्य या चिकित्सा योग्यता, कोंकणी और विज्ञापन के निवास तथा दस्तावेज़ नियम पूरे करने वाले आवेदक।"
    },
    "qualification": {
      "en": "One of the specified food/science/medicine degrees, or master's in Chemistry, or other officially recognized equivalent, plus Konkani.",
      "hi": "निर्दिष्ट खाद्य/विज्ञान/चिकित्सा डिग्री में से एक, या रसायन विज्ञान में मास्टर, या अन्य आधिकारिक मान्यता प्राप्त समकक्ष, साथ में कोंकणी।"
    },
    "vacancy": {
      "en": "5 advertised posts; vacancies are tentative.",
      "hi": "5 विज्ञापित पद; पदों की संख्या अभी पक्की नहीं है।"
    },
    "region": {
      "en": "Goa",
      "hi": "गोवा"
    },
    "age": {
      "en": "Maximum 45 years, with applicable official relaxations.",
      "hi": "अधिकतम 45 वर्ष, लागू आधिकारिक छूट सहित।"
    },
    "fee": {
      "en": "Level 4+: ₹400 UR; ₹100 SC/ST; ₹200 OBC/EWS; PwD exempt.",
      "hi": "स्तर 4 और ऊपर: UR ₹400; SC/ST ₹100; OBC/EWS ₹200; PwD शुल्क मुक्त।"
    },
    "deadlineText": {
      "en": "5 January 2027 in detailed notice; brief year differs, confirm official portal",
      "hi": "विस्तृत नोटिस में 5 जनवरी 2027; संक्षिप्त नोटिस का वर्ष अलग है, आधिकारिक पोर्टल से पुष्टि करें।"
    },
    "windowLabel": {
      "en": "Stated detailed-notice deadline",
      "hi": "विस्तृत नोटिस में बताई अंतिम तारीख"
    },
    "nextStep": {
      "en": "Read item 1, the qualification list and the application instructions. Confirm the date discrepancy and eligibility with the Commission before applying.",
      "hi": "आइटम 1, योग्यता सूची और आवेदन निर्देश पढ़ें। आवेदन से पहले तारीख की विसंगति और पात्रता आयोग से पुष्ट करें।"
    },
    "agency": {
      "en": "Goa Staff Selection Commission",
      "hi": "गोवा कर्मचारी चयन आयोग (GSSC)"
    }
  },
  "goa-gssc-06-2026-veterinary-assistant": {
    "eligibility": {
      "en": "Applicants meeting the specified school/diploma qualification, stock assistant training, Konkani knowledge and advertised Goa residence/document requirements.",
      "hi": "निर्धारित स्कूल/डिप्लोमा योग्यता, Stock Assistant प्रशिक्षण, कोंकणी और विज्ञापित गोवा निवास/दस्तावेज़ शर्तें पूरी करने वाले उम्मीदवार।"
    },
    "qualification": {
      "en": "HSSC/Class 12 or eligible technical diploma/equivalent, recognized Stock Assistant/Stockmen training and Konkani.",
      "hi": "HSSC/कक्षा 12 या पात्र तकनीकी डिप्लोमा/समकक्ष, मान्यता प्राप्त Stock Assistant/Stockmen प्रशिक्षण और कोंकणी।"
    },
    "vacancy": {
      "en": "27 advertised posts; vacancies are tentative.",
      "hi": "27 विज्ञापित पद; पदों की संख्या अभी पक्की नहीं है।"
    },
    "region": {
      "en": "Goa",
      "hi": "गोवा"
    },
    "age": {
      "en": "Maximum 45 years, with applicable official relaxations.",
      "hi": "अधिकतम 45 वर्ष, लागू आधिकारिक छूट सहित।"
    },
    "fee": {
      "en": "Level 4+: ₹400 UR; ₹100 SC/ST; ₹200 OBC/EWS; PwD exempt.",
      "hi": "स्तर 4 और ऊपर: UR ₹400; SC/ST ₹100; OBC/EWS ₹200; PwD शुल्क मुक्त।"
    },
    "deadlineText": {
      "en": "5 January 2027 in detailed notice; brief year differs, confirm official portal",
      "hi": "विस्तृत नोटिस में 5 जनवरी 2027; संक्षिप्त नोटिस का वर्ष अलग है, आधिकारिक पोर्टल से पुष्टि करें।"
    },
    "windowLabel": {
      "en": "Stated detailed-notice deadline",
      "hi": "विस्तृत नोटिस में बताई अंतिम तारीख"
    },
    "nextStep": {
      "en": "Read item 2 and the general conditions. Confirm qualification equivalence and the actual closing date with the Commission; use its online application portal only.",
      "hi": "आइटम 2 और सामान्य शर्तें पढ़ें। योग्यता की समकक्षता और वास्तविक अंतिम तारीख आयोग से पुष्ट करें। केवल उसके ऑनलाइन आवेदन पोर्टल का उपयोग करें।"
    },
    "agency": {
      "en": "Goa Staff Selection Commission",
      "hi": "गोवा कर्मचारी चयन आयोग (GSSC)"
    }
  },
  "goa-gssc-2027-jan-cbt2": {
    "eligibility": {
      "en": "Only shortlisted candidates for the listed posts and prior advertisements; not a new application window.",
      "hi": "केवल बताए गए पदों और पुराने विज्ञापनों की शॉर्टलिस्ट में शामिल उम्मीदवार; नई आवेदन अवधि नहीं।"
    },
    "region": {
      "en": "Goa",
      "hi": "गोवा"
    },
    "deadlineText": {
      "en": "3 January 2027 (exam date; not an application deadline)",
      "hi": "3 जनवरी 2027 (परीक्षा की तारीख, आवेदन की अंतिम तारीख नहीं)"
    },
    "windowLabel": {
      "en": "Exam scheduled",
      "hi": "निर्धारित परीक्षा"
    },
    "nextStep": {
      "en": "Check the post name and advertisement number in the notice, then sign in to the official candidate portal to confirm admit-card availability, venue and time.",
      "hi": "सूचना में पद का नाम और विज्ञापन संख्या जाँचें। फिर आधिकारिक उम्मीदवार पोर्टल पर प्रवेश पत्र की उपलब्धता, स्थान और समय देखें।"
    },
    "agency": {
      "en": "Goa Staff Selection Commission",
      "hi": "गोवा कर्मचारी चयन आयोग (GSSC)"
    }
  }
};
