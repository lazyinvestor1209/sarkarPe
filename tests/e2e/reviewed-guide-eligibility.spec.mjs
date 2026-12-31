import {test,expect} from '@playwright/test';
import {PUBLIC_ROUTES,REVIEWED_GUIDE_ROUTES,UNREVIEWED_GUIDE_ROUTES} from '../../src/lib/index-policy.mjs';
import {governmentServices} from '../../src/data/government-services.ts';
for(const width of [320,390,1440])test('reviewed English guide cohort is useful, source-linked and still noindex on default build '+width,async({browser,request})=>{
 const ctx=await browser.newContext({javaScriptEnabled:false,viewport:{width,height:900}}),page=await ctx.newPage();
 const sitemap=await request.get('/sitemap.xml');expect(sitemap.status()).toBe(200);
 const xml=await sitemap.text(),locations=[...xml.matchAll(/<loc>https:\/\/sarkarpe.com([^<]+)<\/loc>/g)].map(m=>m[1]);
 expect(locations.sort()).toEqual([...PUBLIC_ROUTES].sort());
 for(const route of [...REVIEWED_GUIDE_ROUTES,...UNREVIEWED_GUIDE_ROUTES]){
  const response=await page.goto(route);expect(response.status(),route).toBe(200);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content','noindex,follow');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href','https://sarkarpe.com'+route);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth),route).toBeLessThanOrEqual(width+1);
  await expect(page.locator('main form,main input,main iframe')).toHaveCount(0);
  if(route==='/government-services/'){await expect(page.locator('.service-card')).toHaveCount(8);continue;}
  const guide=governmentServices.find(g=>'/government-services/'+g.id+'/'===route);
  await expect(page.getByRole('heading',{name:'How to proceed'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Protect your information'})).toBeVisible();
  await expect(page.locator('.service-article')).toContainText(guide.fees);
  for(const source of guide.sources){const link=page.locator('.service-article a').filter({hasText:source.title});if(source.mode==='link'){await expect(link).toHaveAttribute('href',source.url);await expect(link).toHaveAttribute('rel','noopener noreferrer');}else await expect(link).toHaveCount(0);}
 }
 for(const route of [...REVIEWED_GUIDE_ROUTES,...UNREVIEWED_GUIDE_ROUTES].map(r=>'/hi'+r)){expect(locations).not.toContain(route);await page.goto(route);await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content','noindex,follow');}
 await ctx.close();
});
