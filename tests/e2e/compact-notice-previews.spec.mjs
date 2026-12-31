import {test,expect} from '@playwright/test';
import {actionNotices} from '../../src/data/action-notices.ts';
import {actionDetails} from '../../src/data/action-details.ts';
const paths=['/','/jobs/','/admit-cards/','/answer-keys/','/results/','/schemes/','/policy/'];
for(const width of [320,390,1440])test('small bilingual notice previews retain exact details '+width,async({browser})=>{
 test.setTimeout(120000);
 const ctx=await browser.newContext({javaScriptEnabled:false,viewport:{width,height:900}}),page=await ctx.newPage();
 for(const hi of [false,true]){
  for(const path of paths){
   await page.goto((hi?'/hi':'')+path);
   const cards=page.locator(hi?'[data-hi-action-card]':'[data-action-card]');
   for(const card of await cards.all()){
    expect(await card.locator('.notice-preview-facts>div').count()).toBeLessThanOrEqual(3);
    const labels=await card.locator('.notice-preview-facts dt').allTextContents();
    expect(labels.join(' ')).not.toMatch(/\b(?:Age|Fee|Pay|Eligibility|Next step|Who should check)\b|आयु|शुल्क|वेतन|अगला कदम/);
    await expect(card.locator('a')).toHaveCount(1);
    const target=await card.locator('a').getAttribute('href');
    if(target?.startsWith('/updates/')){
     await expect(card.locator('a')).toHaveAttribute('class',/action-detail-link/);
     expect(await card.locator('a').evaluate(el=>el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
    }
   }
   expect(await page.evaluate(()=>document.documentElement.scrollWidth),path).toBeLessThanOrEqual(width+1);
  }
  await page.goto(hi?'/hi/jobs/':'/jobs/');const upsc=page.locator(hi?'#hi-action-upsc-16-2026':'#action-upsc-16-2026');
  await expect(upsc.locator('.notice-preview-facts>div')).toHaveCount(3);
  await expect(upsc.locator('.notice-preview-facts dd').first()).toHaveText(hi?'17 पद':'17 posts');
  await expect(upsc).not.toContainText('₹25');
  expect(await upsc.evaluate(el=>el.getBoundingClientRect().height)).toBeLessThan(width<=640?335:190);
  await upsc.locator('a').focus();await page.keyboard.press('Enter');await expect(page).toHaveURL(/\/updates\/upsc-16-2026\/$/);
  const record=actionNotices.find(n=>n.id==='upsc-16-2026'),detail=actionDetails[record.id];
  await expect(page.getByRole('link',{name:'Open official source'})).toHaveAttribute('href',record.sourceUrl);
  const facts=page.locator('[aria-labelledby="notice-facts"] .notice-facts>div');
  for(const [i,[name,value]] of detail.facts.entries()){await expect(facts.nth(i).locator('dt')).toHaveText(name);await expect(facts.nth(i).locator('dd')).toHaveText(value);}
 }
 await page.goto('/results/');const dated=page.locator('.public-notice-preview');await expect(dated).toHaveCount(1);await expect(dated.locator('a')).toHaveCount(1);await expect(dated.locator('a')).toHaveAttribute('href','/updates/ugc-net-2026-dec-provisional-key/');
 await expect(page.locator('#railway-portal a')).toHaveCount(0);await expect(page.locator('#cbse-portal a.source-action')).toHaveCount(1);
 await ctx.close();
});
