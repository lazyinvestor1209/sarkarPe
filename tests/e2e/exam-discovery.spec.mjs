import {test,expect} from '@playwright/test';
import {stateExams,stateNotices,answerKeyNotices} from '../../src/data/exam-discovery.mjs';
import {actionNotices} from '../../src/data/action-notices.ts';
import {PUBLIC_ROUTES,indexableRoute} from '../../src/lib/index-policy.mjs';
const hp=stateExams[0],live={SITE_INDEXABLE:'true',WORKERS_CI:'1',WORKERS_CI_BRANCH:'main'};
test('state-first inventory uses real notice rows and held SEO routes',()=>{
 expect(hp.id).toBe('himachal-pradesh');
 expect(stateNotices([{region:'Goa'},{region:hp.region}],hp)).toEqual([{region:hp.region}]);
 expect(answerKeyNotices([{kind:'result'},{kind:'answer-key'}])).toEqual([{kind:'answer-key'}]);
 for(const route of ['/answer-keys/','/hi/answer-keys/','/state/himachal-pradesh/','/hi/state/himachal-pradesh/']){expect(PUBLIC_ROUTES).not.toContain(route);expect(indexableRoute(route,live)).toBe(false)}
});
for(const width of [320,390,1440])test('HP-first state chooser, answer keys and official source directories '+width,async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false,viewport:{width,height:900}}),page=await context.newPage();
 for(const hi of [false,true]){
  const prefix=hi?'/hi':'',statePath=prefix+'/state/himachal-pradesh/',answerPath=prefix+'/answer-keys/';
  await page.goto(prefix+'/jobs/');
  const chooser=page.locator('.state-selector details');await expect(chooser.locator('summary')).toBeVisible();
  await expect(chooser.locator('a')).toHaveCount(stateExams.length);
  await chooser.locator('summary').focus();await page.keyboard.press('Enter');
  await expect(chooser).toHaveAttribute('open','');
  const first=chooser.locator('a').first();await expect(first).toHaveAttribute('href',statePath);await first.click();
  await expect(page).toHaveURL(new RegExp(statePath+'$'));await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://sarkarpe.com'+statePath);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,follow');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  const hpRows=stateNotices(actionNotices,hp);
  if(!hpRows.length)await expect(page.locator('main [role=status]')).toContainText(hi?'अभी इस सूची में':'No independently reviewed dated');
  await expect(page.locator('main '+(hi?'[data-hi-action-card]':'[data-action-card]'))).toHaveCount(hpRows.length);
  for(const source of hp.sources)for(const link of source.links){const card=page.locator('main .exam-discovery-sources article').filter({has:page.getByRole('heading',{name:hi?source.hi:source.name,exact:true})});await expect(card).toHaveCount(1);const anchor=card.locator('a[href='+JSON.stringify(link.url)+']');await expect(anchor).toHaveCount(1);await expect(anchor).toContainText(hi?link.hi:link.en);await expect(anchor).toHaveAttribute('href',link.url);await expect(anchor).toHaveAttribute('target','_blank');await expect(anchor).toHaveAttribute('rel','noopener noreferrer');}
  await page.locator('main .exam-discovery-nav a[href="'+answerPath+'"]').click();
  await expect(page).toHaveURL(new RegExp(answerPath+'$'));await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://sarkarpe.com'+answerPath);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,follow');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  const rows=page.locator('main '+(hi?'[data-hi-action-card]':'[data-action-card]'));
  await expect(rows).toHaveCount(answerKeyNotices(actionNotices).length);
  for(const card of await rows.all())await expect(card).toHaveAttribute('data-kind','answer-key');
  const latest=rows.locator('a[href="/updates/ugc-net-2026-dec-provisional-key/"]');
  await expect(latest).toHaveCount(1);await expect(page.locator('[data-notice-table-switch] a[href="/updates/ugc-net-2026-dec-provisional-key/"]')).toBeHidden();
  await expect(latest).toBeVisible();await expect(page.locator('main')).toContainText(hi?'अंतिम':'final');
  await latest.click();await expect(page).toHaveURL(/\/updates\/ugc-net-2026-dec-provisional-key\/$/);
  await expect(page.getByRole('link',{name:'Open official source'})).toHaveAttribute('href',/^https:\/\/nta\.gov\.in\//);
 }
 await context.close();
});
test('home search discovers new routes without changing old result filters',async({page})=>{
 await page.goto('/');await page.locator('#portal-search-input').fill('HPRCA');
 await expect(page.locator('[data-portal-results] a[href="/state/himachal-pradesh/"]')).toBeVisible();
 await page.locator('#portal-search-input').fill('answer key');
 await expect(page.locator('[data-portal-results] a[href="/answer-keys/"]')).toBeVisible();
});