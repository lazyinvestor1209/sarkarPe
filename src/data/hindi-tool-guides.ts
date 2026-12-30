import {toolGuides} from './guides';
import {tools} from './registry';
const copy={
  "intro": {
    "image-to-pdf": {
      "en": "Images are fitted onto A4 pages in the selected order. The original files stay on your device.",
      "hi": "इमेज चुने गए क्रम में A4 पेज पर फिट होती हैं। मूल फ़ाइलें आपके डिवाइस पर रहती हैं।"
    },
    "pdf-to-word": {
      "en": "Text-only conversion: no OCR, images, tables, exact fonts or visual layout reproduction. Reading order can differ from the displayed PDF. Only supported, unsigned, unencrypted PDFs with extractable text on every page. Do not use redacted or confidential PDFs: text hidden behind visible marks may still exist in the text layer. Review the full local preview, then separately confirm before downloading.",
      "hi": "सिर्फ़ टेक्स्ट निकालने का उपकरण: OCR, इमेज, टेबल, हूबहू फ़ॉन्ट या पेज की दृश्य बनावट नहीं। पढ़ने का क्रम बदल सकता है। केवल समर्थित, हस्ताक्षर-रहित और बिना पासवर्ड वाली PDF, जिसके हर पेज में निकालने योग्य टेक्स्ट हो। गोपनीय या काले निशान लगाकर छिपाई गई PDF का उपयोग न करें; निशानों के पीछे टेक्स्ट मौजूद रह सकता है। डाउनलोड से पहले पूरा स्थानीय पूर्वावलोकन पढ़कर अलग से पुष्टि करें।"
    },
    "word-to-pdf": {
      "en": "Basic conversion only: paragraphs, Latin-script text, bold/italic runs, simple tables and embedded JPG/PNG pictures. Reflows to A4; fonts, spacing, exact layout and pagination may differ from Word. Hindi and other unsupported scripts, older .doc, .docm, macros, password protection, links, headers/footers, lists, tracked changes and complex layouts are not supported. Preview and verify every page before using the result.",
      "hi": "केवल बुनियादी रूपांतरण: पैराग्राफ, समर्थित Latin लिपि, बोल्ड/इटैलिक टेक्स्ट, सरल टेबल और शामिल JPG/PNG इमेज। नया A4 लेआउट बनता है; Word के फ़ॉन्ट, दूरी और पेज क्रम अलग हो सकते हैं। हिन्दी और अन्य असमर्थित लिपि, पुरानी .doc, .docm, मैक्रो, पासवर्ड सुरक्षा, लिंक, हेडर/फुटर, नंबर वाली सूचियाँ, ट्रैक किए गए बदलाव और जटिल लेआउट समर्थित नहीं। उपयोग से पहले हर पेज खोलकर जाँचें।"
    },
    "compress-pdf": {
      "en": "For ordinary unsigned, unencrypted PDFs. This tool only rewrites PDF structure; it does not lower image resolution, flatten pages or convert text to images. Already-small files are returned byte-for-byte. Many scanned or already optimised PDFs cannot meet a very small target. Signed, interactive and protected PDFs are rejected; keep your original and verify the output.",
      "hi": "सामान्य, हस्ताक्षर-रहित, बिना पासवर्ड वाली PDF के लिए। सिर्फ़ PDF संरचना दोबारा लिखी जाती है; इमेज रिज़ॉल्यूशन कम नहीं होता, पेज सपाट नहीं किए जाते और टेक्स्ट इमेज में नहीं बदलता। पहले से छोटी फ़ाइल बाइट-दर-बाइट वैसी ही लौटती है। स्कैन या पहले से ऑप्टिमाइज़ PDF बहुत छोटी सीमा तक नहीं पहुँच सकती। हस्ताक्षरित, इंटरैक्टिव और सुरक्षित PDF अस्वीकार होती है; मूल फ़ाइल सुरक्षित रखें और आउटपुट जाँचें।"
    }
  },
  "guides": {
    "image-to-pdf": {
      "en": {
        "heading": "Convert images into a readable PDF",
        "blocks": [
          {
            "heading": "Step-by-step",
            "paragraphs": [
              "Select JPG or PNG images in your intended order. Prepare PDF fits each image on its own A4 page, preserving its aspect ratio. It produces a new PDF locally without replacing the original images.",
              "After downloading, open the result in a PDF viewer. Confirm the page count, order, orientation, margins and whether small text is legible. A page that looks clear on screen can become difficult to read if its original image resolution was low."
            ]
          },
          {
            "heading": "Illustrative document example",
            "paragraphs": [
              "Choose two fictional sample pictures, labelled first and second, in that order. The expected output has two A4 pages. This example does not specify how an official application requires pages to be combined. Check the original upload instructions, including file type, size and allowed page count.",
              "The utility is not a scanner certification service or PDF compressor. A PDF wrapper does not repair blurred text, and the output size may differ from the sum of the input image sizes. Preserve the originals and do not upload a private document to any unverified service."
            ]
          }
        ]
      },
      "hi": {
        "heading": "इमेज से पढ़ने योग्य PDF कैसे बनाएँ",
        "blocks": [
          {
            "heading": "चरणबद्ध तरीका",
            "paragraphs": [
              "JPG या PNG इमेज उसी क्रम में चुनें जिस क्रम में पेज चाहिए। PDF तैयार करें पर क्लिक करें। हर इमेज अपने A4 पेज पर मूल अनुपात बनाए रखते हुए फिट होती है। नई PDF ब्राउज़र में बनती है, मूल इमेज नहीं बदलतीं।",
              "डाउनलोड के बाद PDF व्यूअर में फ़ाइल खोलें। पेज संख्या, क्रम, दिशा, खाली जगह और छोटे अक्षर पढ़ने योग्य हैं या नहीं, जाँचें। मूल इमेज का रिज़ॉल्यूशन कम हो तो स्क्रीन पर साफ दिखने वाला पेज भी पढ़ने में कठिन हो सकता है।"
            ]
          },
          {
            "heading": "सिर्फ़ समझाने के लिए उदाहरण",
            "paragraphs": [
              "दो काल्पनिक तस्वीरें, पहली और दूसरी, उसी क्रम में चुनें। अपेक्षित आउटपुट में दो A4 पेज होंगे। यह उदाहरण किसी आधिकारिक आवेदन की पेज जोड़ने की शर्त नहीं बताता। वास्तविक फ़ाइल प्रकार, आकार और पेज संख्या की सीमा मूल निर्देश से जाँचें।",
              "यह स्कैन प्रमाणित करने या PDF का आकार कम करने का उपकरण नहीं है। PDF में रखना धुँधले अक्षर सुधार नहीं देता, और आउटपुट का आकार मूल इमेज के कुल आकार से अलग हो सकता है। मूल फ़ाइलें सुरक्षित रखें; किसी अपुष्ट सेवा पर निजी दस्तावेज़ अपलोड न करें।"
            ]
          }
        ]
      }
    },
    "pdf-to-word": {
      "en": {
        "heading": "Convert the text layer, not the visual page",
        "blocks": [
          {
            "heading": "Private editable-text conversion",
            "paragraphs": [
              "Choose a trusted, ordinary unsigned PDF of up to 10 MB and 50 pages. The reader extracts supported selectable text from every page inside a local worker and creates an editable Word DOCX. A page break is inserted between source pages, but the exported document can flow over more pages when you edit it. The original PDF is not modified.",
              "This is not an OCR service. It cannot recreate photographs, diagrams, tables, columns, exact fonts, spacing, or visual formatting from the PDF. Reading order may differ from the visual page order, especially in complex documents. Scans or pages without text are rejected rather than silently omitted."
            ]
          },
          {
            "heading": "Example and required preview",
            "paragraphs": [
              "A two-page document containing plain selectable paragraphs can produce a DOCX with those paragraphs and a page break between source pages. Before the download is enabled, read the full extracted text preview and compare it with your original PDF. Confirm only when the content is appropriate to export.",
              "Do not use this conversion for confidential or visually redacted files. A PDF can contain text that is hidden or covered by graphical marks, and text extraction may expose it. Known concealed modes and interactive content are refused, but the converter is not a redaction verification tool. Keep originals and use the official file when required."
            ]
          }
        ]
      },
      "hi": {
        "heading": "दिखाई देने वाला पेज नहीं, टेक्स्ट परत बदलें",
        "blocks": [
          {
            "heading": "निजी संपादन योग्य टेक्स्ट रूपांतरण",
            "paragraphs": [
              "10 MB और 50 पेज तक की सामान्य, भरोसेमंद, हस्ताक्षर-रहित PDF चुनें। स्थानीय ब्राउज़र प्रक्रिया हर पेज से समर्थित चुनने योग्य टेक्स्ट निकालती है और संपादन योग्य Word DOCX बनाती है। मूल पेज के बीच पेज ब्रेक लगाया जाता है, लेकिन संपादन के बाद पेज संख्या बढ़ सकती है। मूल PDF नहीं बदली जाती।",
              "यह OCR नहीं है। PDF की फोटो, चित्र, टेबल, कॉलम, हूबहू फ़ॉन्ट, दूरी और दृश्य बनावट दोबारा नहीं आती। खासकर जटिल दस्तावेज़ों में पढ़ने का क्रम अलग हो सकता है। स्कैन या बिना टेक्स्ट वाले पेज छोड़े नहीं जाते, पूरी फ़ाइल अस्वीकार होती है।"
            ]
          },
          {
            "heading": "उदाहरण और अनिवार्य पूर्वावलोकन",
            "paragraphs": [
              "चुनने योग्य साधारण पैराग्राफ वाले दो पेज की PDF से वे पैराग्राफ और दोनों पेज के बीच पेज ब्रेक वाला DOCX बन सकता है। डाउनलोड चालू होने से पहले पूरा निकाला गया टेक्स्ट पढ़ें और मूल PDF से मिलाएँ। सामग्री निर्यात करने योग्य हो तभी पुष्टि करें।",
              "गोपनीय या दृश्य रूप से छिपाए गए टेक्स्ट वाली फ़ाइलों पर इसका उपयोग न करें। PDF में चित्र या निशान के पीछे टेक्स्ट छिपा हो सकता है और टेक्स्ट निकालने पर दिखाई दे सकता है। पहचाने गए छिपे मोड और इंटरैक्टिव सामग्री अस्वीकार होती है, लेकिन यह टेक्स्ट छिपाने की पुष्टि का उपकरण नहीं है। मूल फ़ाइल रखें और आवश्यकता होने पर आधिकारिक फ़ाइल ही उपयोग करें।"
            ]
          }
        ]
      }
    },
    "word-to-pdf": {
      "en": {
        "heading": "Prepare a readable PDF from a basic Word document",
        "blocks": [
          {
            "heading": "Private step-by-step conversion",
            "paragraphs": [
              "Save your document in the current Word DOCX format, then choose one file up to 10 MB. The converter uses your browser to read the supported document structure and creates a new PDF; the original Word file stays unchanged. Supported text uses the built-in Latin-script font, with simple bold and italic runs, rectangular tables, and embedded JPG or PNG pictures.",
              "The new PDF is reflowed to ordinary A4 portrait pages. It is not a Word print engine: exact page breaks, fonts, spacing, images positioned around text, and complicated layouts may differ. Devanagari and other unsupported character sets, legacy DOC, macros, numbered lists, linked resources, headers and footers, hidden text and interactive fields are refused rather than silently converted."
            ]
          },
          {
            "heading": "Illustrative document example",
            "paragraphs": [
              "A short English letter with a simple two-column table and one embedded photograph is a suitable input. After conversion, use Open PDF preview to compare the result against the original. Check that every paragraph, table cell and picture is readable and that the page count is sensible. If your file depends on exact formatting or scripts this tool cannot reproduce, use the document editor’s own PDF export instead.",
              "Download only if the result meets your needs. Keep the original Word document, avoid untrusted files, and follow the actual official notice for document size or layout requirements. The tool cannot certify a government application file."
            ]
          }
        ]
      },
      "hi": {
        "heading": "बुनियादी Word दस्तावेज़ से पढ़ने योग्य PDF बनाएँ",
        "blocks": [
          {
            "heading": "निजी चरणबद्ध रूपांतरण",
            "paragraphs": [
              "दस्तावेज़ को वर्तमान Word DOCX फ़ॉर्मेट में सहेजें और अधिकतम 10 MB की एक फ़ाइल चुनें। ब्राउज़र समर्थित दस्तावेज़ संरचना पढ़कर नई PDF बनाता है; मूल Word फ़ाइल नहीं बदलती। समर्थित टेक्स्ट में अंतर्निहित Latin फ़ॉन्ट, सरल बोल्ड और इटैलिक टेक्स्ट, आयताकार टेबल और शामिल JPG या PNG तस्वीरें आती हैं।",
              "नई PDF सामान्य खड़े A4 पेजों में व्यवस्थित होती है। यह Word का प्रिंट इंजन नहीं है: पेज ब्रेक, फ़ॉन्ट, दूरी, टेक्स्ट के आसपास रखे चित्र और जटिल लेआउट अलग हो सकते हैं। देवनागरी और अन्य असमर्थित अक्षर, पुराने DOC, मैक्रो, नंबर वाली सूची, लिंक किए गए संसाधन, हेडर और फुटर, छिपा टेक्स्ट तथा इंटरैक्टिव फ़ील्ड चुपचाप बदलने की बजाय अस्वीकार होते हैं।"
            ]
          },
          {
            "heading": "सिर्फ़ समझाने के लिए उदाहरण",
            "paragraphs": [
              "एक छोटा अंग्रेज़ी पत्र, सरल दो-कॉलम टेबल और एक शामिल फोटो उपयुक्त इनपुट है। बदलने के बाद PDF पूर्वावलोकन खोलें और मूल से तुलना करें। हर पैराग्राफ, टेबल सेल और चित्र पढ़ने योग्य है और पेज संख्या उचित है, जाँचें। हूबहू फ़ॉर्मेट या असमर्थित लिपि वाली फ़ाइल हो तो अपने दस्तावेज़ संपादक का PDF निर्यात इस्तेमाल करें।",
              "आउटपुट आपकी ज़रूरत पूरी करे तभी डाउनलोड करें। मूल Word दस्तावेज़ रखें, अविश्वसनीय फ़ाइलें न खोलें, और आकार व लेआउट के वास्तविक आधिकारिक निर्देश मानें। यह उपकरण सरकारी आवेदन फ़ाइल को प्रमाणित नहीं कर सकता।"
            ]
          }
        ]
      }
    },
    "compress-pdf": {
      "en": {
        "heading": "Try to reduce PDF size without changing page quality",
        "blocks": [
          {
            "heading": "Step-by-step",
            "paragraphs": [
              "Choose one ordinary, trusted, unsigned and unencrypted PDF. Enter the maximum size from your actual application instructions or choose an example number. Prepare PDF attempts to reduce the way the file stores its internal objects, leaving page contents and images intact instead of turning pages into pictures or reducing their resolution. If the original is already under the limit, the downloaded copy retains the exact source bytes.",
              "The tool refuses detectable signatures, forms, interactive elements, attachments and protected structures. It is not a signature verifier and cannot establish that a changed PDF is legally equivalent to an official original. Keep the original and use it when required. Open the downloaded file and inspect the page count, readability, and exact byte count."
            ]
          },
          {
            "heading": "Illustrative size example",
            "paragraphs": [
              "A fictional upload limit of 500 KB permits at most 500,000 bytes. An already optimised scan may remain larger, even after the file structure is compressed. The tool then reports failure rather than giving you an oversized result or silently rasterising pages. Choose a larger ceiling only if the actual notice permits it."
            ]
          }
        ]
      },
      "hi": {
        "heading": "पेज की गुणवत्ता बदले बिना PDF को छोटा करने की कोशिश करें",
        "blocks": [
          {
            "heading": "चरणबद्ध तरीका",
            "paragraphs": [
              "एक सामान्य भरोसेमंद, हस्ताक्षर-रहित, बिना एन्क्रिप्शन वाली PDF चुनें। वास्तविक आवेदन निर्देश का अधिकतम आकार लिखें या उदाहरण सीमा चुनें। PDF तैयार करें फ़ाइल के अंदरूनी ऑब्जेक्ट सहेजने के तरीके को छोटा करने की कोशिश करता है। पेज और चित्रों की सामग्री वैसी ही रहती है; पेजों को तस्वीरों में नहीं बदला जाता और रिज़ॉल्यूशन कम नहीं किया जाता। मूल फ़ाइल पहले से सीमा के भीतर हो तो डाउनलोड में उसी की हूबहू बाइट रहती हैं।",
              "पहचाने जा सकने वाले हस्ताक्षर, फॉर्म, इंटरैक्टिव सामग्री, संलग्न फ़ाइलें और संरक्षित संरचना अस्वीकार होती हैं। यह हस्ताक्षर सत्यापक नहीं है और यह स्थापित नहीं कर सकता कि बदली PDF आधिकारिक मूल के कानूनी रूप से बराबर है। आवश्यकता होने पर मूल फ़ाइल इस्तेमाल करें। डाउनलोड करके पेज संख्या, पढ़ने योग्यता और ठीक बाइट संख्या जाँचें।"
            ]
          },
          {
            "heading": "सिर्फ़ समझाने के लिए आकार का उदाहरण",
            "paragraphs": [
              "काल्पनिक 500 KB अपलोड सीमा अधिकतम 500,000 बाइट की अनुमति देती है। पहले से ऑप्टिमाइज़ स्कैन संरचना छोटा करने पर भी इससे बड़ा रह सकता है। तब उपकरण बड़ी फ़ाइल को सफल बताने या बिना बताए पेजों को इमेज में बदलने के बजाय असफलता दिखाता है। बड़ी सीमा केवल तब चुनें जब वास्तविक सूचना अनुमति देती हो।"
            ]
          }
        ]
      }
    }
  }
};
export const HINDI_TOOL_IDS=Object.freeze(Object.keys(copy.guides));
export function hindiToolTranslation(id:string){
 const intro=(copy.intro as Record<string,{en:string;hi:string}>)[id],guide=(copy.guides as Record<string,{en:typeof toolGuides[string];hi:typeof toolGuides[string]}>)[id];
 const tool=tools.find(t=>t.id===id);
 return intro&&guide&&tool&&intro.en===tool.guide&&JSON.stringify(guide.en)===JSON.stringify(toolGuides[id])?{intro:intro.hi,guide:guide.hi}:null;
}