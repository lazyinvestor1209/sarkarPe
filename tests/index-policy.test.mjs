import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {CANONICAL_ORIGIN,PUBLIC_ROUTES,REVIEWED_GUIDE_ROUTES,UNREVIEWED_GUIDE_ROUTES,productionIndexingEnabled,indexableRoute,robotsText,responseHeaderText} from '../src/lib/index-policy.mjs';
const base=await fs.readFile(new URL('../public/_headers',import.meta.url),'utf8');
const live={SITE_INDEXABLE:'true',WORKERS_CI:'1',WORKERS_CI_BRANCH:'main'};
test('default, preview, unrecognized branch and local build remain noindex even with flag',()=>{
 for(const env of [{},{SITE_INDEXABLE:'true'},{...live,WORKERS_CI_BRANCH:'feature/test'},{...live,WORKERS_CI_BRANCH:'refs/heads/main'},{...live,WORKERS_CI:'0'},{...live,SITE_INDEXABLE:'false'}]){
  assert.equal(productionIndexingEnabled(env),false);assert.equal(indexableRoute('/',env),false);
  assert.match(robotsText(env),/Disallow: \/\n/);
  const generated=responseHeaderText(base,env);
  assert.match(generated,/X-Robots-Tag: noindex, nofollow/);
  assert.doesNotMatch(generated,/! X-Robots-Tag|https:\/\//);
 }
});
test('only exact reviewed apex URLs can lose global header in explicit production build',()=>{
 assert.equal(PUBLIC_ROUTES.length,32);assert.equal(new Set(PUBLIC_ROUTES).size,32);
 assert.equal(indexableRoute('/tools/qr-code-generator/',live),true);
 assert.deepEqual(REVIEWED_GUIDE_ROUTES,["/government-services/","/government-services/aadhaar-mobile-update/","/government-services/aadhaar-address-update/","/government-services/aadhaar-enrolment/","/government-services/land-records/"]);
 assert.deepEqual(UNREVIEWED_GUIDE_ROUTES,["/government-services/aadhaar-photo-email-update/","/government-services/instant-e-pan/","/government-services/land-mutation/","/government-services/fresh-passport/"]);
 for(const route of REVIEWED_GUIDE_ROUTES){assert.equal(indexableRoute(route,live),true);assert.equal(indexableRoute(route,{}),false);assert.equal(indexableRoute('/hi'+route,live),false);assert.equal(indexableRoute(route.slice(0,-1),live),false);}
 for(const route of UNREVIEWED_GUIDE_ROUTES)assert.equal(indexableRoute(route,live),false);
 assert.equal(indexableRoute('/tools/qr-code-generator/',{...live,WORKERS_CI_BRANCH:'preview'}),false);
 for(const route of PUBLIC_ROUTES)assert.equal(indexableRoute(route,live),true);
 for(const route of ['/404.html','/unknown/','/tools/unknown/','/tools/qr-code-generator','/hi/tools/qr-code-generator/','/about','/robots.txt','/sitemap.xml'])assert.equal(indexableRoute(route,live),false);
 const generated=responseHeaderText(base,live);
 assert.match(generated,/^\/\*\n  X-Robots-Tag: noindex, nofollow/);
 const patterns=[...generated.matchAll(/^(https:\/\/[^\n]+)\n  ! X-Robots-Tag$/gm)].map(m=>m[1]);
 assert.deepEqual(patterns,[...PUBLIC_ROUTES,'/robots.txt','/sitemap.xml'].map(p=>CANONICAL_ORIGIN+p));
 assert.match(robotsText(live),/Sitemap: https:\/\/sarkarpe\.com\/sitemap\.xml/);
 assert.equal(generated.split('X-Content-Type-Options: nosniff').length,2);
 assert.throws(()=>responseHeaderText('',live));
 assert.throws(()=>responseHeaderText(base+'\n  X-Robots-Tag: index\n',live));
 assert.equal(responseHeaderText(base,live),generated);
});
