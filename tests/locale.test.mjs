import test from 'node:test';
import assert from 'node:assert/strict';
import {HINDI_ROUTES,languageLinks,isHindi,hindiPath} from '../src/lib/locale.mjs';
import {PUBLIC_ROUTES,indexableRoute,responseHeaderText} from '../src/lib/index-policy.mjs';
import {readFileSync} from 'node:fs';
test('locale links are exact, deterministic and never activate indexing',()=>{
 assert.equal(HINDI_ROUTES.length,24);assert.equal(new Set(HINDI_ROUTES).size,24);
 for(const path of HINDI_ROUTES){assert.equal(isHindi(path),true);const links=languageLinks(path);assert.equal(links.hi,path);assert.equal(links.matched,true);assert.equal(hindiPath(links.en),path);assert.equal(PUBLIC_ROUTES.includes(path),false);assert.equal(indexableRoute(path,{SITE_INDEXABLE:'true',WORKERS_CI:'1',WORKERS_CI_BRANCH:'main'}),false)}
 assert.deepEqual(languageLinks('/tools/resize-image/'),{en:'/tools/resize-image/',hi:'/hi/',matched:false});
 const headers=responseHeaderText(readFileSync(new URL('../public/_headers',import.meta.url),'utf8'),{SITE_INDEXABLE:'true',WORKERS_CI:'1',WORKERS_CI_BRANCH:'main'});assert.doesNotMatch(headers,/https:\/\/sarkarpe\.com\/hi\//);
});
