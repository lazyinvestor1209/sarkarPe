import {test,expect} from '@playwright/test';
import {HINDI_ROUTES,LANGUAGE_KEY} from '../../src/lib/locale.mjs';
const clean={cookies:[],origins:[]};
for(const width of [320,390,1440])test('language choice, exact deep route and responsive Hindi coverage '+width,async({browser,request})=>{
 const ctx=await browser.newContext({baseURL:'http://127.0.0.1:4321',viewport:{width,height:900},storageState:clean});
 const page=await ctx.newPage();
 await page.goto('/jobs/');const dialog=page.locator('dialog.locale-dialog');
 await expect(dialog).toBeVisible();await expect(dialog).toHaveAttribute('open','');
 await expect(dialog.getByRole('heading')).toContainText('अपनी भाषा चुनें');
 await page.keyboard.press('Escape');await expect(dialog).toBeHidden();expect(await page.evaluate(k=>localStorage.getItem(k),LANGUAGE_KEY)).toBeNull();
 // Persistent visible language selector works even when a visitor dismisses the prompt.
 await page.locator('[data-language-panel] > a[data-language-choice="hi"]').click();
 await expect(page).toHaveURL(/\/hi\/jobs\/$/);await expect(page.locator('html')).toHaveAttribute('lang','hi');
 await expect(page.locator('h1')).toHaveText('सरकारी नौकरियाँ');
 expect(await page.evaluate(k=>localStorage.getItem(k),LANGUAGE_KEY)).toBe('hi');
 await expect(page.locator('dialog.locale-dialog')).toBeHidden();
 await expect(page.locator('[data-notice-id="upsc-16-2026"]')).toContainText('भर्ती विज्ञापन');
 await expect(page.locator('[data-notice-id="upsc-16-2026"] a[href="/updates/upsc-16-2026/"]')).toBeVisible();
 await expect(page.locator('.action-grid.action-job-list')).toHaveCount(1);
 await expect(page.locator('[data-notice-id="upsc-16-2026"] .job-stretched-link')).toContainText(/आवेदन की तारीखें देखें|आवेदन की स्थिति जाँचें|पुरानी भर्ती की जानकारी|भर्ती की जानकारी देखें/);
 await expect(page.locator('[data-notice-id="upsc-16-2026"] a')).toHaveCount(1);
 await expect(page.locator('[data-notice-id="goa-gssc-06-2026-food-safety-officer"]')).not.toContainText('₹400');
 const food=await ctx.request.get('/updates/goa-gssc-06-2026-food-safety-officer/');expect(await food.text()).toContain('₹400');
 const toggle=page.locator('[data-hi-job-filter-toggle]');await expect(toggle).toBeVisible();await expect(toggle).toHaveAttribute('aria-expanded','false');await expect(page.locator('#hi-job-filter-panel')).toBeHidden();await toggle.click();await expect(toggle).toHaveAttribute('aria-expanded','true');await expect(page.locator('#hi-job-filter-panel')).toBeVisible();
 await page.locator('#hi-action-query').fill('UPSC');
 await expect(page.locator('[data-notice-id="upsc-16-2026"]')).toBeVisible();
 await expect(page.locator('[data-notice-id="goa-gssc-06-2026-veterinary-assistant"]')).toBeHidden();
 await page.locator('#hi-action-query').fill('गोवा');
 await expect(page.locator('[data-notice-id="goa-gssc-06-2026-veterinary-assistant"]')).toBeVisible();
 await expect(page.locator('[data-notice-id="upsc-16-2026"]')).toBeHidden();
 await page.locator('button[type=reset]').first().click();
 await expect(page.locator('[data-notice-id="upsc-16-2026"]')).toBeVisible();await toggle.click();await expect(toggle).toHaveAttribute('aria-expanded','false');await expect(page.locator('#hi-job-filter-panel')).toBeHidden();
 for(const route of HINDI_ROUTES){
   const response=await page.goto(route);expect(response.status(),route).toBe(200);
   await expect(page.locator('html')).toHaveAttribute('lang','hi');await expect(page.locator('h1')).toHaveCount(1);
   await expect(page.locator('h1')).toHaveText(/[\u0900-\u097F]/);
   await expect(page.locator('.utility')).toContainText('भारत सरकार से संबद्ध नहीं');
   await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,follow');
   await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://sarkarpe.com'+route);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth),route).toBeLessThanOrEqual(width+1);
 }
 await page.goto('/hi/');expect(await page.title()).toBe('सरकारी नौकरी, परीक्षा परिणाम और मुफ्त टूल | SarkarPe');expect((await page.title()).length).toBeLessThan(70);await page.locator('#hi-source-search').fill('कर्मचारी चयन');
 await expect(page.locator('#hi-source-results article:visible')).toHaveCount(1);await expect(page.locator('#hi-source-results article:visible a')).toHaveAttribute('href','https://ssc.gov.in/home/notice-board');
 await page.locator('#hi-source-search').fill('ZZZ-not-found');await expect(page.locator('#hi-no-results')).toBeVisible();
 await page.goto('/hi/results/');const cbseCategory=page.locator('.hi-result-directory .service-categories').getByRole('link',{name:'CBSE कक्षा 10 और 12',exact:true});await expect(cbseCategory).toHaveCount(1);await expect(cbseCategory).toBeVisible();await expect(cbseCategory).toHaveAttribute('href','#hi-result-cbse');
 const cbseSource=page.locator('#hi-result-cbse [data-hi-result-entry] a[href="https://igod.gov.in/organization/5785/STABDY/list"]');await expect(cbseSource).toHaveCount(1);await expect(cbseSource).toBeVisible();await expect(cbseSource).toHaveAttribute('target','_blank');
 await page.goto('/hi/tools/');await expect(page.getByText('उपकरणों का हिन्दी इंटरफ़ेस तैयार किया जा रहा है।')).toBeVisible();await expect(page.locator('a[href="/tools/pdf-to-word/"]')).toContainText('English');
 await page.goto('/hi/privacy/');await expect(page.getByRole('heading',{name:'भाषा की पसंद'})).toBeVisible();
 await page.locator('[data-language-panel] > a[data-language-choice="en"]').click();await expect(page).toHaveURL(/\/privacy\/$/);await expect(page.locator('html')).toHaveAttribute('lang','en');
 expect(await page.evaluate(k=>localStorage.getItem(k),LANGUAGE_KEY)).toBe('en');
 await page.goto('/');await expect(page).toHaveURL('http://127.0.0.1:4321/');await expect(page.locator('#source-search')).toBeVisible();
 const sitemap=await request.get('/sitemap.xml');expect(await sitemap.text()).not.toContain('/hi/');
 await ctx.close();
});
test('first choice by keyboard on home and no forced redirect from remembered locale',async({browser})=>{
 const ctx=await browser.newContext({baseURL:'http://127.0.0.1:4321',storageState:clean});const page=await ctx.newPage();
 await page.goto('/');const dialog=page.locator('dialog.locale-dialog');await expect(dialog).toBeVisible();
 await dialog.locator('[data-language-choice="hi"]').focus();await page.keyboard.press('Enter');await expect(page).toHaveURL(/\/hi\/$/);
 await expect(page.locator('h1')).toContainText('सरकारी नौकरियाँ');await page.goto('/');await expect(page).toHaveURL('http://127.0.0.1:4321/');await expect(dialog).toBeHidden();
 expect(await page.evaluate(k=>localStorage.getItem(k),LANGUAGE_KEY)).toBe('hi');await ctx.close();
});
test('without JavaScript both language links remain navigable and no prompt traps the page',async({browser})=>{
 const ctx=await browser.newContext({baseURL:'http://127.0.0.1:4321',javaScriptEnabled:false,storageState:clean});const page=await ctx.newPage();await page.goto('/results/');
 await expect(page.locator('dialog.locale-dialog')).toBeHidden();await page.locator('[data-language-panel] > a[data-language-choice="hi"]').click();await expect(page).toHaveURL(/\/hi\/results\/$/);await expect(page.locator('h1')).toHaveText('परीक्षा परिणाम');await ctx.close();
});

test('Hindi government service guides preserve source permissions, charges and exact language links',async({page,request})=>{
 await page.goto('/hi/government-services/');
 const guide=page.getByRole('link',{name:/आधार की फोटो या ईमेल बदलें/});await expect(guide).toHaveAttribute('href','/hi/government-services/aadhaar-photo-email-update/');await guide.click();
 await expect(page.locator('h1')).toHaveText('आधार की फोटो या ईमेल बदलें');
 await expect(page.getByRole('heading',{name:'आधिकारिक शुल्क और समय'})).toBeVisible();
 await expect(page.locator('.service-article')).toContainText('1 जुलाई से 31 दिसंबर 2026');
 await expect(page.locator('.service-article')).toContainText('₹125');await expect(page.locator('.service-article')).toContainText('₹75');
 await expect(page.locator('a[href="https://www.pib.gov.in/"]')).toHaveCount(0);
 await expect(page.locator('[data-language-panel] > a[data-language-choice="en"]')).toHaveAttribute('href','/government-services/aadhaar-photo-email-update/');
 await page.locator('[data-language-panel] > a[data-language-choice="en"]').click();
 await expect(page.locator('html')).toHaveAttribute('lang','en');
 await expect(page.locator('h1')).toContainText('Aadhaar');
 for(const route of HINDI_ROUTES.filter(r=>r.startsWith('/hi/government-services/')&&r!=='/hi/government-services/')){
 const res=await request.get(route);expect(res.status()).toBe(200);const source=await res.text();
 expect(source,route).not.toContain('इस गाइड की मूल जानकारी बदल गई है');
 expect(source).toContain('आधिकारिक शुल्क और समय');expect(source).toContain('अपनी जानकारी सुरक्षित रखें');expect(source).toContain('noindex,follow');
 }
});
