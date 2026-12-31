import {test,expect} from '@playwright/test';
const citations=['/','/jobs/','/admit-cards/','/results/','/answer-keys/','/hi/','/hi/jobs/','/hi/admit-cards/','/hi/results/','/hi/answer-keys/'];
for(const width of [320,390,1440])test('quality-held pages are accessible and source citations are truthful at '+width,async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false,viewport:{width,height:900}}),page=await context.newPage();
 for(const route of citations){
  await page.goto(route);
  const main=page.locator('main');
  await expect(main).toContainText('rrb.indianrailways.gov.in');
  await expect(main.locator('a[href*="rrb.indianrailways.gov.in"],a[href*="rrbcdg.gov.in"]')).toHaveCount(0);
  await expect(page.locator('.masthead .brand')).toContainText(route.startsWith('/hi/')?'स्वतंत्र जानकारी':'INDEPENDENT GUIDE');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
 }
 for(const route of ['/results/','/schemes/','/policy/','/hi/results/','/hi/schemes/','/hi/policy/']){
  await page.goto(route);await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,follow');await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://sarkarpe.com'+route);
  await expect(page.locator('h1')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
 }
 await page.goto('/results/');await expect(page.locator('#result-availability')).toBeVisible();await expect(page.locator('#cbse-portal a.source-action')).toHaveCount(1);await expect(page.locator('a[href="https://igod.gov.in/organization/5785/STABDY/list"]')).toHaveCount(1);
 await page.goto('/hi/results/');await expect(page.locator('#hi-result-availability')).toBeVisible();await expect(page.locator('a[href="https://igod.gov.in/organization/5785/STABDY/list"]')).toHaveCount(1);
 await context.close();
});
