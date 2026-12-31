import {test,expect} from '@playwright/test';
import {actionDetails} from '../../src/data/action-details.ts';
import {governmentServices} from '../../src/data/government-services.ts';
const forbidden=/(?:Source[s]? checked|Facts checked|Detail reviewed|स्रोत जाँचा|स्रोत जाँचे गए)\s*[:·]?\s*(?:20\d\d[-/]|\d{1,2}\s+[A-Za-z]{3})/i;
const routes=['/','/jobs/','/admit-cards/','/results/','/schemes/','/policy/','/hi/','/hi/jobs/','/hi/admit-cards/','/hi/results/','/hi/schemes/','/hi/policy/',...Object.keys(actionDetails).map(id=>'/updates/'+id+'/'),...governmentServices.flatMap(g=>['/government-services/'+g.id+'/','/hi/government-services/'+g.id+'/'])];
async function assertNoTimestamps(page){
 // textContent also detects hidden/collapsed controls, not just above-fold labels.
 const text=await page.locator('main').textContent();
 expect(text).not.toMatch(forbidden);
 await expect(page.locator('main .action-checked time,main .notice-checked time,main .service-date time,main [aria-labelledby="overview"] time')).toHaveCount(0);
}
test('English and Hindi static notice and guide pages omit visible check timestamps but retain deadlines and publication dates',async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:900}});
 const page=await context.newPage();
 for(const route of routes){
  const response=await page.goto(route);expect(response.status(),route).toBe(200);
  await assertNoTimestamps(page);
  if(/\/updates\//.test(route)){await expect(page.locator('.notice-byline time')).toHaveAttribute('datetime',/^20\d\d-\d\d-\d\d$/);await expect(page.locator('[data-detail-status]')).toHaveAttribute('data-checked',/^20\d\d-\d\d-\d\d$/);await expect(page.locator('.notice-window-fact dd')).not.toBeEmpty();}
  if(/\/government-services\//.test(route))await expect(page.locator('main time')).toHaveCount(0);
 }
 await context.close();
});
test('dynamic portal search and deadline refresh omit check dates without suppressing stale warnings',async({page})=>{
 for(const hi of [false,true]){
  await page.goto(hi?'/hi/':'/');
  await page.locator('#portal-search-input').fill(hi?'भर्ती विज्ञापन':'upsc 16');
  await expect(page.locator('[data-portal-results] a').first()).toBeVisible();await expect(page.locator('[data-portal-results] time').first()).toHaveAttribute('datetime',/^20\d\d-\d\d-\d\d$/);
  await page.locator('.deadline-panel summary').click();
  await assertNoTimestamps(page);
  const deadline=page.locator('.deadline-panel li[data-checked]').first();
  if(await deadline.count()){
   await deadline.evaluate(el=>{el.dataset.checked='2020-01-01';el.dataset.deadline='2099-01-01';window.dispatchEvent(new Event('pageshow'));});
   await expect(deadline.locator('small')).toHaveText(hi?'स्रोत दोबारा जाँचें':'Source needs recheck');
  }
  const card=page.locator(hi?'[data-hi-action-card]':'[data-action-card]').first();
  await expect(card).toHaveAttribute('data-checked',/^20\d\d-\d\d-\d\d$/);
  await card.evaluate(el=>{el.dataset.checked='2020-01-01';el.dataset.deadline='2099-01-01';el.dataset.timing='window';window.dispatchEvent(new Event('pageshow'));});
  await expect(card.locator(hi?'[data-hi-state]':'[data-action-state]')).toHaveText(hi?'स्रोत दोबारा जाँचें':'Recheck source');
  await assertNoTimestamps(page);
 }
});
