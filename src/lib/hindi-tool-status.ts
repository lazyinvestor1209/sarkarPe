// Translate only known safe UI messages. No private input content or raw exceptions are exported.
const exact:Record<string,string>={
  "Processing cancelled.": "प्रक्रिया रद्द हो गई।",
  "The selected image is invalid.": "चुनी इमेज मान्य नहीं है।",
  "Choose a valid JPG or PNG image.": "मान्य JPG या PNG इमेज चुनें।",
  "Image is too large to process safely (24 megapixel limit).": "इमेज सुरक्षित रूप से तैयार करने के लिए बहुत बड़ी है (24 मेगापिक्सेल सीमा)।",
  "Each image must be between 1 byte and 15 MB.": "हर इमेज 1 बाइट से 15 MB के बीच होनी चाहिए।",
  "This browser could not decode the image. Try a supported JPG or PNG.": "ब्राउज़र इमेज पढ़ नहीं पाया। समर्थित JPG या PNG आज़माएँ।",
  "Output dimensions exceed 4096 px. Use smaller values.": "आउटपुट आयाम 4096 px से अधिक हैं। छोटे मान चुनें।",
  "Canvas is not available on this device.": "इस डिवाइस पर इमेज तैयार करने की सुविधा उपलब्ध नहीं।",
  "The browser could not encode this output format.": "ब्राउज़र यह आउटपुट फ़ॉर्मेट नहीं बना पाया।",
  "This browser cannot safely process PDF files. Try a recent browser.": "यह ब्राउज़र PDF सुरक्षित तरीके से तैयार नहीं कर सकता। नया ब्राउज़र आज़माएँ।",
  "PDF processing exceeded the time limit. Try a smaller trusted PDF.": "PDF प्रक्रिया की समय सीमा पूरी हो गई। छोटी भरोसेमंद PDF आज़माएँ।",
  "Unable to prepare PDF.": "PDF तैयार नहीं हो सकी।",
  "The PDF could not be processed safely.": "PDF सुरक्षित रूप से तैयार नहीं हो सकी।",
  "Select up to 10 files, with no more than 30 MB total.": "अधिकतम 10 फ़ाइलें चुनें, कुल 30 MB तक।",
  "Select at least two PDF files to merge.": "जोड़ने के लिए कम से कम दो PDF चुनें।",
  "Select exactly one PDF.": "सिर्फ़ एक PDF चुनें।",
  "Output exceeds the 60 MB safety limit. Use smaller input files.": "आउटपुट 60 MB सुरक्षा सीमा से बड़ा है। छोटी फ़ाइलें चुनें।",
  "Download available. Keep and verify your original PDF.": "डाउनलोड उपलब्ध है। मूल PDF रखें और जाँचें।",
  "Review the full extracted text and confirm before downloading.": "डाउनलोड से पहले पूरा निकाला गया टेक्स्ट जाँचकर पुष्टि करें।",
  "Processing on your device…": "आपके डिवाइस पर तैयार हो रहा है…",
  "Choose exactly one DOCX file.": "सिर्फ़ एक DOCX फ़ाइल चुनें।",
  "Choose exactly one PDF.": "सिर्फ़ एक PDF चुनें।",
  "This tool is not available.": "यह उपकरण उपलब्ध नहीं है।",
  "Enter a maximum size in KB.": "अधिकतम फ़ाइल आकार KB में लिखें।",
  "Ready. Download the output and verify the official requirements.": "तैयार है। आउटपुट डाउनलोड करें और आधिकारिक शर्तें जाँचें।",
  "Unable to prepare this file. Try a smaller supported file or different settings.": "फ़ाइल तैयार नहीं हो पाई। छोटी समर्थित फ़ाइल या अलग सेटिंग आज़माएँ।",
  "Select a maximum PDF size from 1 to 30000 KB.": "अधिकतम PDF आकार 1 से 30,000 KB के बीच चुनें।",
  "The PDF cannot reach that size without reducing page or image quality. Choose a larger KB limit or use the original.": "पेज या इमेज की गुणवत्ता घटाए बिना PDF इतनी छोटी नहीं हो सकती। अधिक KB सीमा चुनें या मूल फ़ाइल उपयोग करें।",
  "The PDF page count changed unexpectedly. Keep your original file.": "PDF पेज संख्या अनपेक्षित रूप से बदल गई। मूल फ़ाइल रखें।",
  "The PDF structure exceeds the safe processing limit.": "PDF संरचना सुरक्षित प्रक्रिया सीमा से बड़ी है।",
  "Select up to 10 files and 30 MB total.": "अधिकतम 10 फ़ाइलें और कुल 30 MB तक चुनें।",
  "Select the correct number of PDF files.": "PDF फ़ाइलों की सही संख्या चुनें।",
  "PDF file is empty or too large.": "PDF खाली या बहुत बड़ी है।",
  "Choose a valid PDF file.": "मान्य PDF फ़ाइल चुनें।",
  "The PDF is damaged, encrypted or unsupported. Use a trusted unencrypted PDF.": "PDF खराब, एन्क्रिप्टेड या असमर्थित है। भरोसेमंद बिना एन्क्रिप्शन वाली PDF उपयोग करें।",
  "Each PDF must have between 1 and 200 pages.": "हर PDF में 1 से 200 पेज होने चाहिए।",
  "Combined output exceeds 200 pages.": "कुल आउटपुट 200 पेज से ज्यादा है।",
  "Output exceeds 60 MB. Use smaller input files.": "आउटपुट 60 MB से बड़ा है। छोटी फ़ाइलें चुनें।",
  "The source text contains unsupported or unreadable characters. Check the original PDF.": "मूल टेक्स्ट में असमर्थित या अपठनीय अक्षर हैं। मूल PDF जाँचें।",
  "Choose one PDF, up to 10 MB.": "एक PDF चुनें, अधिकतम 10 MB।",
  "The reviewed PDF reader version is unavailable.": "जाँचा गया PDF रीडर संस्करण उपलब्ध नहीं है।",
  "Choose a valid PDF.": "मान्य PDF चुनें।",
  "Encrypted, signed, interactive or layered PDFs are not supported.": "एन्क्रिप्टेड, हस्ताक्षरित, इंटरैक्टिव या कई परतों वाली PDF समर्थित नहीं है।",
  "Use a recent browser with local worker support.": "स्थानीय प्रक्रिया समर्थित नया ब्राउज़र इस्तेमाल करें।",
  "The local reader worker is unavailable.": "स्थानीय PDF रीडर प्रक्रिया उपलब्ध नहीं है।",
  "Select a PDF with 1 to 50 pages.": "1 से 50 पेज वाली PDF चुनें।",
  "Encrypted, signed, form or protected PDFs are not supported.": "एन्क्रिप्टेड, हस्ताक्षरित, फॉर्म या सुरक्षित PDF समर्थित नहीं है।",
  "Interactive PDF actions, forms or attachments are not supported.": "इंटरैक्टिव PDF क्रियाएँ, फॉर्म या संलग्न फ़ाइलें समर्थित नहीं हैं।",
  "Layered or hidden-content PDFs are not supported.": "कई परतों या छिपी सामग्री वाली PDF समर्थित नहीं है।",
  "Interactive or annotated PDFs are not supported.": "इंटरैक्टिव या टिप्पणी वाली PDF समर्थित नहीं है।",
  "A page has too many drawing operations.": "एक पेज में बहुत अधिक चित्रण क्रियाएँ हैं।",
  "Invisible or clipped text rendering is not supported.": "अदृश्य या काटकर दिखाया गया टेक्स्ट समर्थित नहीं है।",
  "Transparent text or graphics are not supported.": "पारदर्शी टेक्स्ट या चित्र समर्थित नहीं हैं।",
  "Too many text blocks. Try a smaller PDF.": "बहुत अधिक टेक्स्ट खंड हैं। छोटी PDF आज़माएँ।",
  "Extracted text exceeds 250,000 characters.": "निकाला गया टेक्स्ट 250,000 अक्षरों से ज्यादा है।",
  "A page has no extractable text. Scans, image-only or blank pages require OCR or manual handling; no partial file was returned.": "एक पेज में निकालने योग्य टेक्स्ट नहीं है। स्कैन, सिर्फ़ इमेज या खाली पेज के लिए OCR या मैन्युअल काम चाहिए; अधूरी फ़ाइल नहीं बनाई गई।",
  "Output exceeds 6 MB. Try a smaller PDF.": "आउटपुट 6 MB से बड़ा है। छोटी PDF आज़माएँ।",
  "Some characters are not supported by the built-in Latin-script font. This converter cannot convert Hindi or other unsupported scripts.": "अंतर्निहित Latin फ़ॉन्ट कुछ अक्षर नहीं दिखा सकता। यह उपकरण हिन्दी या अन्य असमर्थित लिपि नहीं बदल सकता।",
  "Choose one .docx file (not .doc or .docm), up to 10 MB.": "एक .docx फ़ाइल चुनें (.doc या .docm नहीं), अधिकतम 10 MB।",
  "Choose a valid DOCX up to 10 MB.": "मान्य DOCX चुनें, अधिकतम 10 MB।",
  "Hidden text is not supported, including inherited styles.": "छिपे टेक्स्ट के साथ विरासत में मिली शैली भी समर्थित नहीं है।",
  "Hidden text is not supported.": "छिपा टेक्स्ट समर्थित नहीं है।",
  "Numbered lists and bullets are not supported, including inherited styles.": "नंबर और बुलेट वाली सूची, विरासत में मिली शैली सहित, समर्थित नहीं है।",
  "Numbered lists and bullets are not supported in this basic converter.": "इस बुनियादी उपकरण में नंबर और बुलेट वाली सूची समर्थित नहीं है।",
  "Macros, embedded objects or custom XML are not supported.": "मैक्रो, शामिल जटिल ऑब्जेक्ट या कस्टम XML समर्थित नहीं हैं।",
  "Macro-enabled documents are not supported.": "मैक्रो वाले दस्तावेज़ समर्थित नहीं हैं।",
  "External links and remote resources are not supported.": "बाहरी लिंक और दूर के संसाधन समर्थित नहीं हैं।",
  "Headers and footers are not supported.": "हेडर और फुटर समर्थित नहीं हैं।",
  "Expanded ZIP exceeds the 30 MB safety limit.": "खुला ZIP पैकेज 30 MB सुरक्षा सीमा से बड़ा है।",
  "Output would exceed 100 pages.": "आउटपुट 100 पेज से ज्यादा हो जाएगा।",
  "Conversion took too long. Try a smaller file.": "फ़ाइल बदलने में बहुत समय लगा। छोटी फ़ाइल आज़माएँ।",
  "No supported text, table or picture found.": "समर्थित टेक्स्ट, टेबल या चित्र नहीं मिला।",
  "At most 30 embedded pictures are supported.": "अधिकतम 30 शामिल चित्र समर्थित हैं।",
  "Combined embedded pictures exceed 24 megapixels.": "सभी शामिल चित्र मिलाकर 24 मेगापिक्सेल से अधिक हैं।",
  "Output exceeds 30 MB. Try a smaller document.": "आउटपुट 30 MB से बड़ा है। छोटा दस्तावेज़ आज़माएँ।",
  "Choose a file to get started.": "शुरू करने के लिए फ़ाइल चुनें।",
  "The PDF has signature, form, interactive or protection metadata. Keep the original file.": "PDF में हस्ताक्षर, फॉर्म, इंटरैक्टिव या सुरक्षा जानकारी है। मूल फ़ाइल रखें।"
};
export function hindiToolStatus(message:string):string{
 if(exact[message])return exact[message];
 const knownPrefix=message.match(/^(PDF to Word: |DOCX: )(.*)$/s);
 if(knownPrefix){
  const translated=exact[knownPrefix[2]];
  if(translated)return translated;
  return knownPrefix[1]==='DOCX: '?'DOCX की संरचना या फ़ॉर्मेट समर्थित नहीं है, फ़ाइल खराब हो सकती है या सुरक्षा सीमा पार हो गई है। सरल DOCX आज़माएँ।':'PDF से टेक्स्ट सुरक्षित रूप से नहीं निकाला जा सका। मान्य और समर्थित PDF आज़माएँ।';
 }
 let match=message.match(/^(\d+) file\(s\) selected\. Ready to process locally\.$/);
 if(match)return match[1]+' फ़ाइल चुनी गईं। आपके डिवाइस पर तैयार करने के लिए तैयार है।';
 match=message.match(/^Maximum file size set to (\d+) KB\.$/);
 if(match)return 'अधिकतम फ़ाइल आकार '+match[1]+' KB सेट है।';
 match=message.match(/^Maximum KB must be a whole number between (\d+) and (\d+)\.$/);
 if(match)return 'अधिकतम KB '+match[1]+' से '+match[2]+' के बीच पूर्ण संख्या होनी चाहिए।';
 if(/^Choose .* to get started\.$/.test(message))return 'शुरू करने के लिए फ़ाइल चुनें।';
 return 'फ़ाइल तैयार नहीं की जा सकी। समर्थित फ़ाइल, आकार और फ़ॉर्मेट की शर्तें जाँचें।';
}
export function hindiToolSize(size:string):string{return size.replace(/\bsource pages?\b/g,'मूल पेज').replace(/\bpages?\b/g,'पेज').replace(/\bcharacters\b/g,'अक्षर');}
