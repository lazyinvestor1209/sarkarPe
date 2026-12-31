import {test,expect} from '@playwright/test';
for(const width of [320,390,1440])test('result discovery and safe source navigation '+width,async({page,context})=>{
 const external=[];const posts=[];page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4321')&&!r.url().startsWith('data:'))external.push(r.url());if(r.method()!=='GET')posts.push(r.method())});
 await page.setViewportSize({width,height:900});await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/results/');await expect(page.getByRole('heading',{level:1})).toHaveText('Exam result source guide');
 await expect(page.locator('#result-freshness')).toContainText('Provisional answer keys are not final results');
 await expect(page.locator('#result-availability')).toContainText('No independently verified dated result');
 await expect(page.locator('#railway-portal')).toContainText('rrb.indianrailways.gov.in');await expect(page.locator('#railway-portal a.source-action')).toHaveCount(0);await expect(page.locator('#cbse-portal a.source-action')).toHaveCount(1);
 await expect(page.locator('[data-category-choice]')).toHaveCount(9);
 await expect(page.locator('[data-status="directory"]:visible')).toHaveCount(14);
 await expect(page.locator('[data-status="archived"]:visible')).toHaveCount(0);
 await expect(page.locator('[data-kind="answer-key"]:visible')).toContainText('not a final result');
 await expect(page.locator('[data-kind="answer-key"] time[datetime="2026-12-27"]')).toBeVisible();
 await expect(page.locator('[data-kind="answer-key"] time[datetime="2026-12-30"]')).toHaveCount(0);await expect(page.locator('[data-kind="answer-key"] time')).toHaveCount(1);
 await expect(page.locator('[data-kind="answer-key"] a.action-detail-link')).toHaveAttribute('href','/updates/ugc-net-2026-dec-provisional-key/');await expect(page.locator('[data-status="directory"] a.action-detail-link')).toHaveCount(0);
 const all=await page.locator('[data-public-entry] a.source-action').evaluateAll(nodes=>nodes.map(a=>({url:a.href,rel:a.rel,target:a.target})));
 expect(all.every(x=>/^https:\/\/[^/]+\.(?:gov|nic|ac)\.in\//.test(x.url)&&x.rel.includes('noopener')&&x.rel.includes('noreferrer')&&x.target==='_blank')).toBeTruthy();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
 const choice=page.locator('[data-category-choice="cbse"]');await choice.focus();await page.keyboard.press('Enter');
 await expect(page.locator('#result-category')).toBeFocused();await expect(page.locator('#result-category')).toHaveValue('cbse');
 await expect(page.locator('[data-status="directory"]:visible')).toHaveCount(1);await expect(page.locator('[data-status="archived"]:visible')).toHaveCount(0);
 await page.locator('#result-order').selectOption('oldest');
 await expect(page.locator('#result-no-match')).toBeHidden();
 await page.locator('#result-status').selectOption('archived');await expect(page.locator('[data-status="directory"]:visible')).toHaveCount(0);
 await page.locator('#result-search').fill('unmatched synthetic phrase');await expect(page.locator('#result-no-match')).toBeVisible();
 await page.getByRole('button',{name:'Clear filters'}).click();await expect(page.locator('[data-public-entry]:visible')).toHaveCount(15);
 await context.setOffline(true);await page.locator('#result-search').fill('NEET');await expect(page.locator('[data-public-entry]:visible')).toHaveCount(1);await expect(page.locator('[data-status="directory"]:visible a')).toHaveAttribute('href','https://nta.gov.in/notices/');
 expect(posts).toEqual([]);expect(external).toEqual([]);expect(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])))).toEqual({'sarkarpe-language-v1':'en'});
 expect(await page.locator('input:not([type=radio])').count()).toBe(1); // only a local search field
 expect(await page.locator('input[type=radio]').evaluateAll(nodes=>nodes.map(n=>({name:n.name,value:n.value,view:n.dataset.nview})))).toEqual([{name:'result-recent-view',value:'cards',view:'cards'},{name:'result-recent-view',value:'table',view:'table'}]); // fixed local display choice, no personal-data fields
});
test('native result directory and empty notices work without JavaScript',async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false});const page=await context.newPage();await page.goto('/results/');
 await expect(page.locator('[data-public-entry]')).toHaveCount(15);
 await expect(page.locator('#result-filters')).toBeHidden();
 await expect(page.getByRole('heading',{name:'Understand what an official result means'})).toBeVisible();
 await expect(page.locator('#result-freshness')).toContainText('Provisional answer keys are not final results');
 await expect(page.locator('[data-status="archived"]')).toHaveCount(0);
 await page.locator('[data-category-choice="cbse"]').click();await expect(page).toHaveURL(/#cbse-portal$/);await context.close();
});