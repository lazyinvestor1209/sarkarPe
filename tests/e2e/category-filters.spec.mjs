import {test,expect} from '@playwright/test';
import {resultSources,resultNotices} from '../../src/data/public-notices.ts';
const expectedEn=resultSources.length+resultNotices.length,expectedHi=resultSources.length;
const lists=[
 {route:'/jobs/',board:'[data-action-board]',card:'[data-action-card]',query:'#action-query',count:'[data-action-count]',reset:'Clear filters',toggle:'[data-job-filter-toggle]',empty:'[data-action-empty]',active:'[data-filter-active]'},
 {route:'/admit-cards/',board:'[data-action-board]',card:'[data-action-card]',query:'#action-query',count:'[data-action-count]',reset:'Clear filters',toggle:'[data-job-filter-toggle]',empty:'[data-action-empty]',active:'[data-filter-active]'},
 {route:'/hi/jobs/',board:'[data-hi-action-board]',card:'[data-hi-action-card]',query:'#hi-action-query',count:'[data-hi-count]',reset:'फ़िल्टर हटाएँ',toggle:'[data-hi-job-filter-toggle]',empty:'[data-hi-empty]',active:'[data-hi-filter-active]'},
 {route:'/hi/admit-cards/',board:'[data-hi-action-board]',card:'[data-hi-action-card]',query:'#hi-action-query',count:'[data-hi-count]',reset:'फ़िल्टर हटाएँ',toggle:'[data-hi-job-filter-toggle]',empty:'[data-hi-empty]',active:'[data-hi-filter-active]'}
];
for(const width of [320,390,1440])test('notices first; optional right search/filter on both languages '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 for(const t of lists){
  await page.goto(t.route);const board=page.locator(t.board),cards=board.locator(t.card),first=cards.first(),toggle=board.locator(t.toggle);
  const total=await cards.count();expect(total,t.route).toBeGreaterThan(0);await expect(cards.locator('h3').first()).toBeVisible();
  const panel=page.locator('#'+await toggle.getAttribute('aria-controls'));await expect(toggle).toHaveAttribute('aria-expanded','false');await expect(panel).toBeHidden();await expect(board.locator(t.count)).toBeHidden();await expect(board.locator('.action-overview')).toBeHidden();await expect(board.locator('.action-disclaimer')).toContainText(t.route.startsWith('/hi/')?'पूरी या लाइव सूची नहीं':'not a complete or live list');
  const layout=await page.evaluate(({sel,card})=>{const t=document.querySelector(sel),h=t.parentElement.getBoundingClientRect(),r=t.getBoundingClientRect(),f=document.querySelector(card).getBoundingClientRect();return {right:r.right,headingRight:h.right,height:r.height,left:r.left,headingLeft:h.left,firstY:f.top,overflow:document.documentElement.scrollWidth>innerWidth+1}}, {sel:t.toggle,card:t.card});
  expect(layout.overflow,t.route).toBe(false);expect(layout.height,t.route).toBeGreaterThanOrEqual(44);expect(layout.right,t.route).toBeGreaterThanOrEqual(layout.headingRight-2);expect(layout.right,t.route).toBeLessThanOrEqual(width);expect(layout.firstY,t.route).toBeLessThan(650);
  await toggle.focus();await page.keyboard.press('Enter');await expect(toggle).toHaveAttribute('aria-expanded','true');await expect(panel).toBeVisible();await expect(board.locator(t.count)).toBeVisible();
  await page.locator(t.query).fill('zz-no-such-issued-notice');await expect(board.locator(t.empty)).toBeVisible();await expect(board.locator(t.card+':visible')).toHaveCount(0);
  await expect(board.locator(t.active)).toBeVisible();await expect(toggle).toHaveAttribute('aria-description',/.+/);
  await toggle.click();await expect(panel).toBeHidden();await expect(board.locator(t.active)).toBeVisible();
  await toggle.click();await board.getByRole('button',{name:t.reset,exact:true}).click();await expect(board.locator(t.active)).toBeHidden();await expect(board.locator(t.card+':visible')).toHaveCount(total);
  await toggle.click();await expect(first).toBeVisible();await expect(panel).toBeHidden();
 }
});
for(const width of [320,390,1440])test('result directory filters are optional and shortcuts open them '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/results/');await expect(page.locator('#result-filters')).toBeHidden();await expect(page.locator('#result-filter-status')).toBeHidden();await expect(page.locator('[data-public-entry]:visible')).toHaveCount(expectedEn);
 expect(await page.locator('[data-kind="answer-key"]').evaluate(e=>Boolean(e.compareDocumentPosition(document.querySelector('[data-category-choice]'))&Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
 await page.locator('#result-filter-toggle').focus();await page.keyboard.press('Enter');await expect(page.locator('#result-filters')).toBeVisible();
 await page.locator('#result-search').fill('NEET');await expect(page.locator('[data-public-entry]:visible')).toHaveCount(1);await expect(page.locator('#result-filter-active')).toBeVisible();await page.locator('#result-filter-toggle').click();await expect(page.locator('#result-filters')).toBeHidden();await expect(page.locator('#result-filter-active')).toBeVisible();
 await page.locator('[data-category-choice="cbse"]').click();await expect(page.locator('#result-category')).toBeFocused();await expect(page.locator('#result-category')).toHaveValue('cbse');
 await page.goto('/hi/results/');const entries=page.locator('[data-hi-result-entry]');const total=await entries.count();expect(total).toBe(expectedHi);await expect(page.locator('#hi-result-availability')).toContainText('जाँचा हुआ परिणाम');await expect(entries.filter({hasText:'rrb.indianrailways.gov.in'}).locator('a')).toHaveCount(0);await expect(page.locator('#hi-result-filters')).toBeHidden();
 await page.locator('#hi-result-filter-toggle').focus();await page.keyboard.press('Enter');await expect(page.locator('#hi-result-filters')).toBeVisible();await page.locator('#hi-result-search').fill('NEET');await expect(page.locator('[data-hi-result-entry]:visible')).toHaveCount(1);
 await page.locator('#hi-result-filters button[type=reset]').click();await expect(page.locator('[data-hi-result-entry]:visible')).toHaveCount(total);
 await page.locator('[data-hi-result-choice="cbse"]').click();await expect(page.locator('#hi-result-category')).toHaveValue('cbse');await expect(page.locator('[data-hi-result-entry]:visible')).toHaveCount(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
});
test('no script still exposes notices and direct links',async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:320,height:900}});const page=await context.newPage();
 for(const t of lists){await page.goto(t.route);const board=page.locator(t.board);await expect(board.locator(t.toggle)).toBeHidden();await expect(board.locator(t.card+':visible').first()).toBeVisible();await expect(board.locator(t.card+' a').first()).toBeVisible();}
 await page.goto('/results/');await expect(page.locator('#result-filter-toggle')).toBeHidden();await expect(page.locator('[data-public-entry]')).toHaveCount(expectedEn);
 await page.goto('/hi/results/');await expect(page.locator('#hi-result-filter-toggle')).toBeHidden();await expect(page.locator('[data-hi-result-entry]')).toHaveCount(expectedHi);await page.locator('[data-hi-result-choice="cbse"]').click();await expect(page).toHaveURL(/#hi-result-cbse$/);
 await context.close();
});
