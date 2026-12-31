import {test,expect} from '@playwright/test';
import {RELATED_RESOURCE_PAGES,relatedResourceLinks} from '../../src/lib/related-resources.ts';
import {PUBLIC_ROUTES,UNREVIEWED_GUIDE_ROUTES} from '../../src/lib/index-policy.mjs';
import {HINDI_ROUTES,hindiPath,englishPath} from '../../src/lib/locale.mjs';
import {governmentServices} from '../../src/data/government-services.ts';
const heldQuality=['/results/','/schemes/','/policy/'];
const existing=new Set([...PUBLIC_ROUTES,...heldQuality,...UNREVIEWED_GUIDE_ROUTES,...HINDI_ROUTES]);
const localized=RELATED_RESOURCE_PAGES.map(hindiPath).filter(Boolean);
const pages=[...RELATED_RESOURCE_PAGES,...localized];

test('contextual resource paths are exact existing pages; guide relations and locale boundaries are preserved',()=>{
 const expected=[...PUBLIC_ROUTES.filter(path=>path.startsWith('/tools/')||['/jobs/','/admit-cards/'].includes(path)),...heldQuality];
 for(const path of heldQuality)expect(PUBLIC_ROUTES).not.toContain(path);
 for(const path of [...expected,...UNREVIEWED_GUIDE_ROUTES])expect(RELATED_RESOURCE_PAGES).toContain(path);
 for(const path of pages){const links=relatedResourceLinks(path);expect(links.length,path).toBeGreaterThanOrEqual(2);expect(links.length,path).toBeLessThanOrEqual(5);expect(new Set(links.map(x=>x.href)).size,path).toBe(links.length);for(const link of links){expect(existing.has(link.href),path+' '+link.href).toBe(true);expect(englishPath(link.href)).not.toBe(englishPath(path));expect(link.label.trim().length).toBeGreaterThan(0);if(path.startsWith('/hi/')){if(hindiPath(englishPath(link.href)))expect(link.href.startsWith('/hi/')).toBe(true);else expect(link.englishOnly).toBe(true);}}}
 for(const guide of governmentServices){const actual=relatedResourceLinks('/government-services/'+guide.id+'/').map(x=>x.href);for(const other of governmentServices.filter(x=>x.id!==guide.id&&x.category===guide.category))expect(actual).toContain('/government-services/'+other.id+'/');}
 for(const path of ['/','/hi/','/privacy/','/hi/privacy/','/404.html','/updates/acc-cee-2027-admit-card/','/tools/unknown/','/hi/tools/resize-image/','/tools/resize-image'])expect(relatedResourceLinks(path),path).toEqual([]);
 const admit=relatedResourceLinks('/admit-cards/').map(x=>x.href);expect(admit).not.toContain('/tools/image-editor/');expect(admit).not.toContain('/tools/resize-image/');
 expect(relatedResourceLinks('/hi/government-services/instant-e-pan/').map(x=>x.href)).toContain('/hi/government-services/aadhaar-mobile-update/');
});

for(const width of [320,390,1440])test('related links stay at the end, responsive and keyboard accessible '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 for(const route of ['/jobs/','/hi/admit-cards/','/results/','/tools/resize-image/','/tools/pdf-to-word/','/tools/qr-code-generator/','/government-services/instant-e-pan/','/hi/government-services/land-records/']){
  const response=await page.goto(route);expect(response.status(),route).toBe(200);const nav=page.locator('main > .related-resources'),links=nav.getByRole('link');await expect(nav).toBeVisible();await expect(links).toHaveCount(relatedResourceLinks(route).length);
  const positions=await page.evaluate(()=>{const n=document.querySelector('main > .related-resources');return {last:n===document.querySelector('main').lastElementChild,footerAfter:Boolean(n.compareDocumentPosition(document.querySelector('footer'))&Node.DOCUMENT_POSITION_FOLLOWING),overflow:document.documentElement.scrollWidth>innerWidth,heights:[...n.querySelectorAll('a')].map(a=>a.getBoundingClientRect().height)}});
  expect(positions.last,route).toBe(true);expect(positions.footerAfter,route).toBe(true);expect(positions.overflow,route).toBe(false);expect(positions.heights.every(h=>h>=44),route).toBe(true);
  await links.first().focus();await expect(links.first()).toBeFocused();expect(await links.first().evaluate(e=>getComputedStyle(e).outlineWidth)).toBe('3px');
 }
});

test('all contextual routes expose ordinary internal links without JavaScript',async({browser,request})=>{
 test.setTimeout(120000);const ctx=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:900}});const page=await ctx.newPage(),seenTargets=new Set();
 for(const route of pages){const response=await page.goto(route);expect(response.status(),route).toBe(200);const nav=page.locator('main > .related-resources'),actual=await nav.locator('a').evaluateAll(els=>els.map(a=>({href:a.getAttribute('href'),text:a.textContent.trim(),target:a.getAttribute('target')})));const expected=relatedResourceLinks(route);expect(actual.map(a=>a.href),route).toEqual(expected.map(a=>a.href));for(const [i,a] of actual.entries()){expect(a.text).toContain(expected[i].label);expect(a.target).toBeNull();if(expected[i].englishOnly)expect(a.text).toContain('(English)');seenTargets.add(a.href);}
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,follow');
 }
 for(const href of seenTargets){const res=await request.get(href);expect(res.status(),href).toBe(200);}
 const sitemap=await request.get('/sitemap.xml');expect(sitemap.status()).toBe(200);const sitemapXml=await sitemap.text();for(const route of heldQuality){expect(sitemapXml).not.toContain('https://sarkarpe.com'+route+'</loc>');const response=await page.goto(route);expect(response.status(),route).toBe(200);await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,follow');await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://sarkarpe.com'+route);}
 for(const route of ['/','/hi/','/privacy/','/updates/acc-cee-2027-admit-card/']){await page.goto(route);await expect(page.locator('.related-resources')).toHaveCount(0);}
 await page.goto('/hi/government-services/instant-e-pan/');const target=page.locator('.related-resources a[href="/hi/government-services/aadhaar-mobile-update/"]');await target.focus();await page.keyboard.press('Enter');await expect(page).toHaveURL(/\/hi\/government-services\/aadhaar-mobile-update\/$/);
 await ctx.close();
});
