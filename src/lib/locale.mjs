// Localized routes remain independently noindex until explicit review/opt-in.
export const HINDI_ROUTES=Object.freeze(['/hi/','/hi/jobs/','/hi/results/','/hi/admit-cards/','/hi/schemes/','/hi/policy/','/hi/about/','/hi/contact/','/hi/privacy/','/hi/terms/','/hi/tools/','/hi/tools/image-to-pdf/','/hi/tools/pdf-to-word/','/hi/tools/word-to-pdf/','/hi/tools/compress-pdf/','/hi/government-services/','/hi/government-services/aadhaar-mobile-update/','/hi/government-services/aadhaar-address-update/','/hi/government-services/aadhaar-photo-email-update/','/hi/government-services/aadhaar-enrolment/','/hi/government-services/instant-e-pan/','/hi/government-services/land-records/','/hi/government-services/land-mutation/','/hi/government-services/fresh-passport/']);
export const LANGUAGE_KEY='sarkarpe-language-v1';
export function isHindi(path){return path==='/hi/'||path.startsWith('/hi/')}
export function englishPath(path){return isHindi(path)?path.slice(3)||'/':path}
export function hindiPath(path){const target='/hi'+englishPath(path);return HINDI_ROUTES.includes(target)?target:null}
export function languageLinks(path){const en=englishPath(path),hi=hindiPath(path);return {en,hi:hi??'/hi/',matched:hi!==null}}
