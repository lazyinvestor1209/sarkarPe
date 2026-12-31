import {test,expect} from '@playwright/test';
for(const width of [320,390,1440])test('compact dated notice table preserves cards, status and filters '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.clock.setFixedTime(new Date('2026-12-31T07:00:00Z'));
 for(const hi of [false,true]){
  const prefix=hi?'/hi':'',cardId=hi?'hi-action-':'action-';
  await page.goto(prefix+'/jobs/');
  const board=page.locator(hi?'[data-hi-action-board]':'[data-action-board]'),control=board.locator('[data-notice-table-switch]'),grid=board.locator('.action-grid');
  await expect(grid).toBeVisible();await expect(control.locator('table')).toBeHidden();
  const count=await grid.locator('article').count();
  await control.locator('input[value="table"]').check();
  await expect(grid).toBeHidden();await expect(control.locator('table')).toBeVisible();await expect(control.locator('tbody tr:visible')).toHaveCount(count);
  const upsc=control.locator('[data-notice-table-row="'+cardId+'upsc-16-2026"]');
  await expect(upsc.locator('time')).toHaveAttribute('datetime','2026-12-26');
  await expect(upsc.locator('th[scope=row]')).toBeVisible();
  await expect(upsc.locator('a')).toHaveAttribute('href','/updates/upsc-16-2026/');
  await expect(upsc).not.toContainText(/Source checked|स्रोत जाँचा/);
  await expect(upsc.locator('[data-notice-table-state]')).toHaveText(hi?'आगामी अवधि':'Upcoming window');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  if(width<=640){const scroll=control.locator('.notice-table-region');expect(await scroll.evaluate(e=>e.scrollWidth>e.clientWidth)).toBe(true);await scroll.focus();await expect(scroll).toBeFocused();}
  await board.locator(hi?'[data-hi-job-filter-toggle]':'[data-job-filter-toggle]').click();
  await board.locator(hi?'#hi-action-query':'#action-query').fill('Goa');
  await expect(upsc).toBeHidden();await expect(control.locator('tbody tr:visible')).toHaveCount(3);
  await control.locator('input[value="cards"]').check();
  await expect(grid).toBeVisible();await expect(grid.locator('article:visible')).toHaveCount(3);
  await board.locator('button[type=reset]').click();
  await control.locator('input[value="table"]').check();
  await expect(control.locator('tbody tr:visible')).toHaveCount(count);
  await page.goto(prefix+'/admit-cards/');
  const admits=page.locator('[data-notice-table-switch]').first();
  await admits.locator('input[value="table"]').check();
  const acc=admits.locator('[data-notice-table-row="'+cardId+'acc-cee-2027-admit-card"]');
  await expect(acc).toBeVisible();await expect(acc).toContainText(hi?'परीक्षा की तारीख':'Exam date');
  await expect(acc).not.toContainText(hi?'आवेदन की आखिरी तारीख':'Application deadline');
  await expect(acc.locator('.notice-badge-examSoon')).toBeVisible();
  await acc.locator('a').click();await expect(page).toHaveURL(/\/updates\/acc-cee-2027-admit-card\/$/);
 }
 await page.goto('/results/');
 const result=page.locator('[data-result-group="verified"]');
 await result.locator('input[value="table"]').check();
 const row=result.locator('[data-notice-table-row="ugc-net-2026-dec-provisional-key"]');
 await expect(row).toBeVisible();await expect(row.locator('time')).toHaveAttribute('datetime','2026-12-27');
 await expect(row).toContainText('provisional');await expect(row.locator('a')).toHaveAttribute('href','/updates/ugc-net-2026-dec-provisional-key/');
 await page.locator('#result-filter-toggle').click();await page.locator('#result-search').fill('NEET');
 await expect(row).toBeHidden();await expect(page.locator('[data-status="directory"]:visible')).toHaveCount(1);
 await page.locator('#result-filters button[type=reset]').click();await expect(row).toBeVisible();
});
test('native view switch works without JavaScript and links stay public-only',async({browser})=>{
 const ctx=await browser.newContext({javaScriptEnabled:false,viewport:{width:320,height:900}}),page=await ctx.newPage();
 for(const path of ['/jobs/','/hi/admit-cards/','/results/']){
  await page.goto(path);const control=page.locator('[data-notice-table-switch]').first();
  await expect(control.locator('table')).toBeHidden();
  await control.locator('input[value="table"]').check();await expect(control.locator('table')).toBeVisible();
  await expect(control.locator('thead th[scope=col]')).toHaveCount(5);
  const links=await control.locator('tbody a').evaluateAll(as=>as.map(a=>({href:a.getAttribute('href'),target:a.target,rel:a.rel})));
  expect(links.length).toBeGreaterThan(0);
  expect(links.every(a=>/^\/updates\/[a-z0-9-]+\/$/.test(a.href)||a.href.startsWith('https://')&&a.target==='_blank'&&a.rel.includes('noreferrer'))).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
  await control.locator('input[value="cards"]').check();await expect(control.locator('table')).toBeHidden();
 }
 await ctx.close();
});
test('separate Answer Keys uses same compact table and HP empty source directory stays honest',async({page})=>{
 for(const prefix of ['', '/hi']){
  await page.goto(prefix+'/answer-keys/');
  const control=page.locator('[data-notice-table-switch]').first();
  await control.locator('input[value="table"]').check();
  const row=control.locator('[data-notice-table-row$="ugc-net-2026-dec-provisional-key"]');
  await expect(row).toBeVisible();
  await expect(row.locator('time')).toHaveAttribute('datetime','2026-12-27');
  await expect(row.locator('a')).toHaveAttribute('href','/updates/ugc-net-2026-dec-provisional-key/');
  await page.goto(prefix+'/state/himachal-pradesh/');
  await expect(page.locator('[data-notice-table-switch]')).toHaveCount(0);
  await expect(page.locator('.exam-discovery-sources')).toBeVisible();
 }
});
