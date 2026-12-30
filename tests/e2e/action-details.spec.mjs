import {test,expect} from '@playwright/test';
const ids=['acc-cee-2027-admit-card','cmat-2027-correction','swayam-2026-imb26-city','ugc-net-2026-dec-provisional-key','upsc-16-2026','cuet-pg-2027-application','upsc-cbi-dsp-ldce-2027'];
for(const width of [320,390,1440])test('reviewed details have useful content, official links and noindex without overflow '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 for(const id of ids){
  await page.goto('/');const card=page.locator('#action-'+id);
  await expect(card.locator('a[href="/updates/'+id+'/"]')).toBeVisible();
  const original=await card.locator('.source-action').first().getAttribute('href');
  const response=await page.goto('/updates/'+id+'/');expect(response.status()).toBe(200);
  await expect(page.locator('h1')).toHaveCount(1);await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,follow');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://sarkarpe.com/updates/'+id+'/');
  await expect(page.getByRole('heading',{name:'Your next-step checklist'})).toBeVisible();await expect(page.getByText('Detail reviewed',{exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:'Open official source'})).toHaveAttribute('href',original);await expect(page.getByRole('link',{name:'Open official source'})).toHaveAttribute('rel','noopener noreferrer');
  expect(await page.locator('input').count()).toBe(0);expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
 }
});
test('static no-JS detail supports navigation and preserves exact vacancy data',async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:320,height:900}});const page=await context.newPage();await page.goto('/');
 await page.locator('#action-upsc-16-2026 a[href="/updates/upsc-16-2026/"]').click();
 await expect(page.getByText(/26121601426: 3 posts/)).toBeVisible();await expect(page.getByText(/26121602126: 14 posts/)).toBeVisible();
 await page.getByRole('link',{name:'Back to Government jobs'}).click();await expect(page).toHaveURL(/\/jobs\/$/);
 await expect(page.locator('#action-upsc-16-2026 a[href="/updates/upsc-16-2026/"]')).toBeVisible();await context.close();
});
