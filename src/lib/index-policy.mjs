// The exact reviewed public routes only. New pages are noindex until a review
// explicitly updates this list and confirms the sitemap agrees.
export const CANONICAL_ORIGIN = 'https://sarkarpe.com';
export const PUBLIC_ROUTES = Object.freeze([
 '/', '/jobs/', '/results/', '/admit-cards/', '/schemes/', '/policy/',
 '/tools/', '/tools/resize-image/', '/tools/compress-image/', '/tools/signature/',
 '/tools/image-to-pdf/', '/tools/word-to-pdf/', '/tools/merge-pdf/', '/tools/split-pdf/',
 '/tools/compress-pdf/', '/tools/join-photo-signature/',
 '/about/', '/contact/', '/privacy/', '/terms/'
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
