// A build-time editorial navigation map. The paths below are existing
// SarkarPe pages, not new notices, external sources, or indexing exceptions.
import {sections,tools} from '../data/registry';
import {governmentServices} from '../data/government-services';
import {sectionHindi,toolHindi} from '../data/hindi';
import {hindiGuide} from '../data/hindi-service-guides';
import {englishPath,hindiPath,isHindi} from './locale.mjs';

type Resource={label:string;hindi:string|null;hindiLang:'hi'|'en'};
type RelatedLink={href:string;label:string;lang:'hi'|'en';englishOnly:boolean};
const t=(id:string)=>'/tools/'+id+'/';
const g=(id:string)=>'/government-services/'+id+'/';
const resources=new Map<string,Resource>();
for(const section of sections)resources.set('/'+section.id+'/',{label:section.label,hindi:sectionHindi[section.id]?.label??null,hindiLang:'hi'});
const freeHindi=(id:string)=>{const label=toolHindi[id]?.[0];return label?(label.startsWith('मुफ़्त')?label:'मुफ़्त '+label):null;};
for(const tool of tools)resources.set(t(tool.id),{label:tool.label,hindi:freeHindi(tool.id),hindiLang:'hi'});
for(const [id,label] of [['age-calculator','Free Age Calculator'],['deadline-planner','Free Application Deadline Planner'],['qr-code-generator','Free QR Code Generator']] as const)resources.set(t(id),{label,hindi:freeHindi(id),hindiLang:'hi'});
resources.set('/tools/',{label:'Free Document Tools',hindi:'मुफ़्त दस्तावेज़ टूल',hindiLang:'hi'});
resources.set('/government-services/',{label:'Government service guides',hindi:'सरकारी सेवा गाइड',hindiLang:'hi'});
for(const guide of governmentServices){const translated=hindiGuide(guide);resources.set(g(guide.id),{label:guide.title,hindi:translated?.title??null,hindiLang:'hi'});}

// Keep tasks coherent, and avoid suggesting changes to official identity or
// exam records. These navigation choices do not imply that a tool is required
// by a government process or that a document will be accepted.
const routes:Record<string,readonly string[]>={
 '/jobs/':[t('age-calculator'),t('deadline-planner'),t('resize-image'),t('signature'),'/admit-cards/'],
 '/results/':['/admit-cards/','/jobs/',t('deadline-planner')],
 '/admit-cards/':['/results/','/jobs/',t('deadline-planner')],
 '/schemes/':['/government-services/',t('deadline-planner'),t('age-calculator'),'/policy/'],
 '/policy/':['/schemes/','/government-services/','/jobs/'],
 '/tools/':['/government-services/','/jobs/','/schemes/'],
 '/government-services/':['/schemes/','/tools/',t('deadline-planner')],
 [t('image-editor')]:[t('resize-image'),t('compress-image'),t('image-converter'),t('image-to-pdf')],
 [t('image-converter')]:[t('image-editor'),t('resize-image'),t('compress-image'),t('image-to-pdf')],
 [t('resize-image')]:[t('compress-image'),t('image-editor'),t('image-converter'),t('signature')],
 [t('compress-image')]:[t('resize-image'),t('image-editor'),t('image-converter')],
 [t('signature')]:[t('join-photo-signature'),t('resize-image'),t('compress-image')],
 [t('join-photo-signature')]:[t('signature'),t('resize-image'),t('compress-image'),t('image-editor')],
 [t('image-to-pdf')]:[t('merge-pdf'),t('split-pdf'),t('compress-pdf'),t('organize-pdf')],
 [t('merge-pdf')]:[t('organize-pdf'),t('split-pdf'),t('compress-pdf'),t('image-to-pdf')],
 [t('split-pdf')]:[t('merge-pdf'),t('organize-pdf'),t('compress-pdf')],
 [t('compress-pdf')]:[t('organize-pdf'),t('merge-pdf'),t('split-pdf')],
 [t('organize-pdf')]:[t('merge-pdf'),t('split-pdf'),t('compress-pdf'),t('image-to-pdf')],
 [t('pdf-to-word')]:[t('word-to-pdf'),t('split-pdf'),t('merge-pdf')],
 [t('word-to-pdf')]:[t('pdf-to-word'),t('merge-pdf'),t('compress-pdf')],
 [t('age-calculator')]:[t('deadline-planner'),'/jobs/','/schemes/'],
 [t('deadline-planner')]:[t('age-calculator'),'/jobs/','/admit-cards/','/schemes/'],
 [t('qr-code-generator')]:['/tools/',t('image-to-pdf')],
 [g('aadhaar-mobile-update')]:[g('aadhaar-address-update'),g('aadhaar-photo-email-update'),g('aadhaar-enrolment'),g('instant-e-pan')],
 [g('aadhaar-address-update')]:[g('aadhaar-mobile-update'),g('aadhaar-photo-email-update'),g('aadhaar-enrolment')],
 [g('aadhaar-photo-email-update')]:[g('aadhaar-mobile-update'),g('aadhaar-address-update'),g('aadhaar-enrolment')],
 [g('aadhaar-enrolment')]:[g('aadhaar-mobile-update'),g('aadhaar-address-update'),g('aadhaar-photo-email-update')],
 [g('instant-e-pan')]:[g('aadhaar-mobile-update'),g('aadhaar-enrolment'),'/government-services/'],
 [g('land-records')]:[g('land-mutation'),'/government-services/'],
 [g('land-mutation')]:[g('land-records'),'/government-services/'],
 [g('fresh-passport')]:['/government-services/',t('deadline-planner')]
};
for(const [source,targets] of Object.entries(routes)){
 if(!resources.has(source)||targets.length<2||targets.length>5||new Set(targets).size!==targets.length||targets.includes(source)||targets.some(target=>!resources.has(target)))throw new Error('Invalid contextual resource links: '+source);
}
export const RELATED_RESOURCE_PAGES=Object.freeze(Object.keys(routes));
export function relatedResourceLinks(path:string):RelatedLink[]{
 const canonical=englishPath(path),hi=isHindi(path);
 if(!Object.hasOwn(routes,canonical)||(hi&&hindiPath(canonical)!==path))return [];
 return routes[canonical].map(target=>{
  const info=resources.get(target)!,localized=hi?hindiPath(target):null;
  return {href:localized??target,label:hi?(info.hindi??info.label):info.label,lang:hi&&info.hindi?info.hindiLang:'en',englishOnly:hi&&(!localized||!info.hindi)};
 });
}
