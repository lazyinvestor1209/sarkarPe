import {test,expect} from '@playwright/test';
import {actionDetails} from '../../src/data/action-details.ts';
import {actionNotices} from '../../src/data/action-notices.ts';
const ids=['acc-cee-2027-admit-card','cmat-2027-correction','swayam-2026-imb26-city','ugc-net-2026-dec-provisional-key','upsc-16-2026','cuet-pg-2027-application','upsc-cbi-dsp-ldce-2027','upsc-15-2026-assistant-legislative-counsel','goa-gssc-05-2026-light-driver','goa-gssc-06-2026-food-safety-officer','goa-gssc-06-2026-veterinary-assistant','goa-gssc-2027-jan-cbt2'];
for(const width of [320,390,1440])test('reviewed details have useful content, official links and noindex without overflow '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 for(const id of ids){
  await page.goto('/');const card=page.locator('#action-'+id);
  await expect(card.locator('a[href="/updates/'+id+'/"]')).toBeVisible();
  const original=actionNotices.find(n=>n.id===id).sourceUrl;
  await expect(card.locator('a')).toHaveCount(1);
  await expect(card.locator('.source-action')).toHaveCount(0);
  const response=await page.goto('/updates/'+id+'/');expect(response.status()).toBe(200);
  await expect(page.locator('h1')).toHaveCount(1);await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,follow');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://sarkarpe.com/updates/'+id+'/');
  await expect(page.getByRole('heading',{name:'Your next-step checklist'})).toBeVisible();await expect(page.locator('#overview')).toBeVisible();await expect(page.locator('[aria-labelledby="overview"] time')).toHaveCount(0);await expect(page.locator('.notice-byline time')).toHaveAttribute('datetime',/^20\d\d-\d\d-\d\d$/);await expect(page.locator('[data-detail-status]')).toHaveAttribute('data-checked',/^20\d\d-\d\d-\d\d$/);
  await expect(page.getByRole('link',{name:'Open official source'})).toHaveAttribute('href',original);await expect(page.getByRole('link',{name:'Open official source'})).toHaveAttribute('rel','noopener noreferrer');
  const article=page.locator('article.notice-article');
  await expect(article).toHaveCount(1);await expect(page.locator('.notice-detail-sidebar,.notice-detail-tools,.notice-detail-panel')).toHaveCount(0);
  const facts=article.locator('[aria-labelledby="notice-facts"] .notice-facts>div');
  const detail=actionDetails[id];await expect(facts).toHaveCount(detail.facts.length);
  for(const [i,[label,value]] of detail.facts.entries()){await expect(facts.nth(i).locator('dt')).toHaveText(label);await expect(facts.nth(i).locator('dd')).toHaveText(value);}
  await expect(article.locator('[aria-labelledby="notice-facts"] .detail-context')).toHaveText(detail.context);
  await expect(article.locator('.detail-steps li')).toHaveText(detail.checklist);
  await expect(article.locator('[aria-labelledby="limits"] p').first()).toHaveText(detail.limitations);
  await expect(article.locator('.notice-original-links .detail-source-ref')).toHaveText(detail.reference);
  const related=article.locator('.notice-related-list a');
  const paths=await related.evaluateAll(els=>els.map(el=>el.getAttribute('href')));
  expect(paths.length).toBeGreaterThanOrEqual(3);expect(paths.length).toBeLessThanOrEqual(5);expect(new Set(paths).size).toBe(paths.length);expect(paths).not.toContain('/updates/'+id+'/');
  for(const path of paths)expect(ids).toContain(path.split('/')[2]);
  expect(await article.locator('#overview').evaluate(e=>e.getBoundingClientRect().top),id+' width '+width+' key information top').toBeLessThan(800);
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

const jobs=['upsc-16-2026','upsc-cbi-dsp-ldce-2027','upsc-15-2026-assistant-legislative-counsel','goa-gssc-05-2026-light-driver','goa-gssc-06-2026-food-safety-officer','goa-gssc-06-2026-veterinary-assistant'];
for(const width of [320,390,1440])test('compact jobs list is full width and the whole card opens its verified details '+width,async({page})=>{
 await page.setViewportSize({width,height:900});await page.goto('/jobs/');
 const list=page.locator('.action-job-list'),cards=list.locator('[data-action-card]:visible');
 await expect(cards).toHaveCount(6);expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
 const bounds=await cards.evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,width:r.width,top:r.top,bottom:r.bottom}}));
 for(let i=1;i<bounds.length;i++){expect(Math.abs(bounds[i].x-bounds[0].x)).toBeLessThan(2);expect(Math.abs(bounds[i].width-bounds[0].width)).toBeLessThan(2);expect(bounds[i].top).toBeGreaterThanOrEqual(bounds[i-1].bottom);}
 for(const id of jobs){const row=page.locator('#action-'+id);await expect(row.getByRole('link',{name:/View application dates|Check application status|View archived details|View recruitment details/})).toHaveAttribute('href','/updates/'+id+'/');await expect(row.locator('a')).toHaveCount(1);}
 const first=page.locator('#action-upsc-16-2026');await first.scrollIntoViewIfNeeded();
 const rect=await first.locator('h3').boundingBox();await page.mouse.click(rect.x+rect.width/2,rect.y+rect.height/2);
 await expect(page).toHaveURL(/\/updates\/upsc-16-2026\/$/);
 await expect(page.getByText('Level 8.',{exact:false})).toBeVisible();
 const overview=await page.locator('[aria-labelledby="overview"]').boundingBox(),facts=await page.locator('[aria-labelledby="notice-facts"]').boundingBox(),source=await page.locator('.notice-original-links').boundingBox();
 expect(overview.y+overview.height).toBeLessThanOrEqual(facts.y+1);
 expect(facts.y+facts.height).toBeLessThanOrEqual(source.y+1);
 expect(Math.abs(facts.x-source.x)).toBeLessThan(2);
 await page.getByRole('link',{name:'Back to Government jobs'}).click();
 const toggle=page.getByRole('button',{name:'Filters',exact:true});await expect(toggle).toHaveAttribute('aria-expanded','false');
 await expect(page.locator('#job-filter-panel')).toBeHidden();await toggle.click();await expect(toggle).toHaveAttribute('aria-expanded','true');
 await page.locator('#action-region').selectOption('Goa');await expect(cards).toHaveCount(3);
 await page.locator('#action-education').selectOption('class12');await expect(cards).toHaveCount(1);
 await toggle.click();await expect(page.locator('#job-filter-panel')).toBeHidden();await expect(cards).toHaveCount(1);
 await cards.first().getByRole('link',{name:/View application dates|Check application status|View archived details|View recruitment details/}).focus();await page.keyboard.press('Enter');
 await expect(page).toHaveURL(/\/updates\/goa-gssc-06-2026-veterinary-assistant\/$/);
 await expect(page.getByText('Level 4;', {exact:false})).toBeVisible();
});

test('CMAT correction summary gives specific fields and places the original notice below the details',async({page})=>{
 await page.goto('/updates/cmat-2027-correction/');
 for(const text of ['Locked fields','Choose only one name field','Disability subcategory','Hatti community provision','Fee and payment','Final submission'])await expect(page.getByText(text,{exact:true})).toBeVisible();
 await expect(page.getByText(/All four city preferences/)).toBeVisible();
 await expect(page.getByText(/11 February 2027, computer-based test/)).toBeVisible();
 const panel=page.locator('.notice-original-links');await expect(panel.getByRole('link',{name:'Open official source'})).toHaveAttribute('href','https://nta.ac.in/Download/Notice/Notice_20261228183106.pdf#page=1');
 await expect(panel.getByRole('link',{name:'Supporting official reference'})).toHaveAttribute('href','https://www.nta.gov.in/exams/cmat/');
 expect(await page.locator('.notice-original-links').evaluate(el=>Boolean(document.querySelector('#next-steps').compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
 await expect(page.locator('a[href^="https://cmat.nta.nic.in"]')).toHaveCount(0);
});


test('GSSC CBT-II detail is a useful exam notice, not a new recruitment opening',async({page})=>{
 await page.goto('/updates/goa-gssc-2027-jan-cbt2/');
 await expect(page.getByText(/237 originally advertised positions/)).toBeVisible();
 await expect(page.getByText(/Lower Division Clerk\/Recovery Clerk 203/)).toBeVisible();
 await expect(page.locator('.notice-facts').getByText(/after 24 December 2026/)).toBeVisible();
 await expect(page.getByText(/does not announce a new application window/)).toBeVisible();
 await expect(page.getByRole('link',{name:'Open official source'})).toHaveAttribute('href','https://gssc.goa.gov.in/docs/whats-new/notice-reg-cbt-ii-on-03-01-2027-asst-chemist-range-forest-officer-dpo-ldc-recovery-clerk-deo-junior-asst.pdf#page=1');
});

test('related updates are ordinary working links after the official source in a no-JS article',async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:900}});
 const page=await context.newPage();await page.goto('/updates/acc-cee-2027-admit-card/');
 const list=page.locator('.notice-related-list a');await expect(list).toHaveCount(5);
 const urls=await list.evaluateAll(els=>els.map(el=>el.href));for(const url of urls){const res=await context.request.get(url);expect(res.status()).toBe(200);}
 expect(await list.first().evaluate(el=>Boolean(document.querySelector('#original-links').compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
 await list.first().focus();await page.keyboard.press('Enter');await expect(page).toHaveURL(urls[0]);await context.close();
});
