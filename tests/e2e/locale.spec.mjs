import {test,expect} from '@playwright/test';
import {PDFDocument,StandardFonts} from 'pdf-lib';
import fs from 'node:fs/promises';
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
 await expect(page.locator('[data-notice-id="upsc-16-2026"] a[href^="https://www.upsc.gov.in/"]')).toBeVisible();
 await expect(page.locator('.action-grid.action-job-list')).toHaveCount(1);
 await expect(page.locator('[data-notice-id="upsc-16-2026"] .job-stretched-link')).toContainText('विस्तृत जानकारी');
 await expect(page.locator('[data-notice-id="upsc-16-2026"] .job-source-link')).toHaveAttribute('target','_blank');
 await expect(page.locator('[data-notice-id="goa-gssc-06-2026-food-safety-officer"]')).toContainText('₹400');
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
 await page.goto('/hi/');await page.locator('#hi-source-search').fill('कर्मचारी चयन');
 await expect(page.locator('#hi-source-results article:visible')).toHaveCount(1);await expect(page.locator('#hi-source-results article:visible a')).toHaveAttribute('href','https://ssc.gov.in/home/notice-board');
 await page.locator('#hi-source-search').fill('ZZZ-not-found');await expect(page.locator('#hi-no-results')).toBeVisible();
 await page.goto('/hi/results/');await expect(page.getByText('CBSE कक्षा 10',{exact:true}).first()).toBeVisible();
 await expect(page.locator('a[href="https://igod.gov.in/organization/5785/STABDY/list"]').first()).toBeVisible();
 await page.goto('/hi/tools/');await expect(page.getByText('उपकरणों का हिन्दी इंटरफ़ेस तैयार किया जा रहा है।')).toBeVisible();await expect(page.locator('a[href="/hi/tools/pdf-to-word/"]')).not.toContainText('English');await expect(page.locator('a[href="/tools/resize-image/"]')).toContainText('English');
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

test('Hindi PDF tools share actual local processing, guard consent and show translated limits',async({page})=>{
 const ext=[];page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4321')&&!r.url().startsWith('blob:'))ext.push(r.url());});
 await page.goto('/hi/tools/pdf-to-word/');await expect(page.locator('h1')).toHaveText('PDF से Word (DOCX) बनाएँ');
 await expect(page.locator('.workbench')).toContainText('सिर्फ़ टेक्स्ट निकालने का उपकरण');await expect(page.locator('#download-output')).toBeHidden();
 await page.locator('#file-input').setInputFiles({name:'invalid.pdf',mimeType:'application/pdf',buffer:Buffer.from('invalid not a pdf')});
 await expect(page.locator('#tool-status')).toContainText('फ़ाइल चुनी गईं');
 await page.locator('#run-tool').click();await expect(page.locator('#tool-status')).toContainText('मान्य PDF चुनें');
 await expect(page.locator('#tool-output')).toBeHidden();await expect(page.locator('#download-output')).not.toHaveAttribute('href',/.+/);
 await page.locator('#reset-tool').click();await expect(page.locator('#tool-status')).toHaveText('शुरू करने के लिए फ़ाइल चुनें।');
 const doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica);for(const word of ['First page','Second page']){const p=doc.addPage();p.drawText(word,{font,x:30,y:500,size:15});}const bytes=Buffer.from(await doc.save());
 await page.locator('#file-input').setInputFiles({name:'synthetic.pdf',mimeType:'application/pdf',buffer:bytes});
 await page.locator('#run-tool').click();await expect(page.locator('#output-details')).toContainText('2 मूल पेज',{timeout:30000});
 expect(await page.locator('#extracted-text').inputValue()).toContain('Second page');await expect(page.locator('#download-output')).toBeHidden();
 await page.locator('#confirm-extracted').check();await expect(page.locator('#tool-status')).toHaveText('डाउनलोड उपलब्ध है। मूल PDF रखें और जाँचें।');const downloading=page.waitForEvent('download');await page.locator('#download-output').click();const file=await downloading;const result=await fs.readFile(await file.path());expect(result.readUInt32LE(0)).toBe(0x04034b50);expect(result.toString('utf8')).toContain('Second page');
 await page.goto('/hi/tools/word-to-pdf/');await expect(page.locator('.workbench')).toContainText('हिन्दी और अन्य असमर्थित लिपि');
 await expect(page.locator('.sidebar-card')).toContainText('100 A4 पेज');await expect(page.locator('.editorial-guide')).toContainText('देवनागरी');
 await page.goto('/hi/tools/compress-pdf/');await expect(page.locator('h1')).toHaveText('PDF का KB कम करें');await page.locator('[data-kb="200"]').click();await expect(page.locator('#tool-status')).toHaveText('अधिकतम फ़ाइल आकार 200 KB सेट है।');
 await page.goto('/hi/tools/image-to-pdf/');await expect(page.locator('h1')).toHaveText('JPG से PDF बनाएँ');
 expect(ext).toEqual([]);expect(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])))).toEqual({'sarkarpe-language-v1':'en'});
});
