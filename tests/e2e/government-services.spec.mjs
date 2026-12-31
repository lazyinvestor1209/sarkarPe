import {test,expect} from '@playwright/test';
import {UNREVIEWED_GUIDE_ROUTES} from '../../src/lib/index-policy.mjs';
for(const width of [320,390,1440])test('all candidate government guides responsive, linked, static and private '+width,async({browser})=>{
 const context=await browser.newContext({viewport:{width,height:900},javaScriptEnabled:false});
 const page=await context.newPage();
 await page.goto('/');await expect(page.getByRole('link',{name:'Browse all guides'})).toBeVisible();await page.getByRole('link',{name:'Browse all guides'}).click();await expect(page).toHaveURL(/government-services\/$/);
 await expect(page.locator('.service-card')).toHaveCount(8);
 for(const route of UNREVIEWED_GUIDE_ROUTES){const response=await page.goto(route);expect(response.status()).toBe(200);await expect(page.locator('h1')).toHaveCount(1);await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,follow');await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://sarkarpe.com'+route);expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);await expect(page.locator('form,input,iframe')).toHaveCount(0);expect(await page.locator('a[href*="incometax.gov.in"],a[href*="passportindia.gov.in"],a[href*="kalaburagi.nic.in"]').count()).toBe(0);
  if(route!=='/government-services/'){await expect(page.getByRole('heading',{name:'How to proceed'})).toBeVisible();await expect(page.getByRole('heading',{name:'Protect your information'})).toBeVisible();await expect(page.locator('main time')).toHaveCount(0);await expect(page.getByText('Check the latest official instructions before applying.',{exact:true})).toBeVisible();}
 }
 await context.close();
});

for(const prefix of ['','/hi'])test('Instant e-PAN steps use reviewed source permissions '+prefix,async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:800}});const page=await context.newPage();const response=await page.goto(prefix+'/government-services/instant-e-pan/');expect(response.status()).toBe(200);
 await expect(page.locator('.locale-alert')).toHaveCount(0);await expect(page.locator('.service-article article ol > li')).toHaveCount(7);await expect(page.locator('.service-article article ol > li').first()).toContainText('www.incometax.gov.in');
 await expect(page.locator('.service-article article ol a[href*="uidai.gov.in"]')).toHaveCount(1);await expect(page.locator('.service-article article ol').getByText('DigiLocker: frequently asked questions',{exact:true})).toBeVisible();await expect(page.locator('a[href*="digilocker.gov.in"]')).toHaveCount(0);await expect(page.locator('a[href*="incometax.gov.in"],form,input,iframe')).toHaveCount(0);await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,follow');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);await context.close();
});
