// The exact reviewed public routes only. New pages are noindex until a review
// explicitly updates this list and confirms the sitemap agrees.
export const CANONICAL_ORIGIN = 'https://sarkarpe.com';
export const PUBLIC_ROUTES = Object.freeze([
 '/', '/jobs/', '/admit-cards/',
 '/tools/', '/tools/age-calculator/', '/tools/deadline-planner/', '/tools/qr-code-generator/', '/tools/image-converter/', '/tools/image-editor/', '/tools/resize-image/', '/tools/compress-image/', '/tools/signature/',
 '/tools/image-to-pdf/', '/tools/word-to-pdf/', '/tools/pdf-to-word/', '/tools/merge-pdf/', '/tools/split-pdf/',
 '/tools/compress-pdf/', '/tools/join-photo-signature/', '/tools/organize-pdf/',
 '/about/', '/contact/', '/privacy/', '/terms/'
]);
// Candidate guides are accessible by internal navigation, but intentionally excluded
// from the reviewed sitemap and production header exceptions pending indexing approval.
// Quality holds: live pages remain browseable and crawlable, but do not
// advertise them for indexing until the current content is substantive.
export const HELD_QUALITY_ROUTES=Object.freeze(['/results/','/schemes/','/policy/']);
export const UNREVIEWED_GUIDE_ROUTES = Object.freeze([
 "/government-services/",
 "/government-services/aadhaar-mobile-update/",
 "/government-services/aadhaar-address-update/",
 "/government-services/aadhaar-photo-email-update/",
 "/government-services/aadhaar-enrolment/",
 "/government-services/instant-e-pan/",
 "/government-services/land-records/",
 "/government-services/land-mutation/",
 "/government-services/fresh-passport/"
]);
export function productionIndexingEnabled(env=process.env) {
 return env.SITE_INDEXABLE==='true' && env.WORKERS_CI==='1' && env.WORKERS_CI_BRANCH==='main';
}
export function indexableRoute(path,env=process.env) {
 return productionIndexingEnabled(env) && PUBLIC_ROUTES.includes(path);
}
export function robotsText(env=process.env) {
 return productionIndexingEnabled(env)
  ? 'User-agent: *\nAllow: /\nSitemap: '+CANONICAL_ORIGIN+'/sitemap.xml\n'
  : 'User-agent: *\nDisallow: /\n';
}
export function responseHeaderText(base,env=process.env) {
 if(!base.startsWith('/*\n') || /X-Robots-Tag|^https:\/\//im.test(base))
   throw new Error('Unexpected source header policy; review before deployment');
 let result=base.replace(/^\/\*\n/, '/*\n  X-Robots-Tag: noindex, nofollow\n').trimEnd()+'\n';
 if(productionIndexingEnabled(env)){
   // Absolute patterns sort after relative /* in Cloudflare Workers. Remove
   // only the global noindex on the exact reviewed apex URL, never other hosts.
   for(const route of [...PUBLIC_ROUTES,'/robots.txt','/sitemap.xml'])
     result+='\n'+CANONICAL_ORIGIN+route+'\n  ! X-Robots-Tag\n';
 }
 return result;
}
