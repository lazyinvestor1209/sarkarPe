import {test,expect} from '@playwright/test';
for(const width of [320,390,1440])test('notice dates, lifecycle badges and internal detail navigation '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.clock.setFixedTime(new Date('2026-12-31T07:00:00Z'));
 await page.goto('/jobs/');
 const job=page.locator('#action-upsc-16-2026');
 await expect(job.getByText('Application start',{exact:true})).toBeVisible();await expect(job.getByText('Application deadline',{exact:true})).toBeVisible();
 await expect(job.getByText(/Junior Scientific Officer: Level 8/)).toHaveCount(0);
 const jobDetail=await page.request.get('/updates/upsc-16-2026/');expect(await jobDetail.text()).toContain('Junior Scientific Officer: Level 8');
 await expect(job.locator('.notice-badge-closing')).toBeHidden();
 const closing=page.locator('#action-upsc-15-2026-assistant-legislative-counsel');
 await expect(closing.locator('.notice-badge-closing')).toBeVisible();
 const uncertain=page.locator('#action-goa-gssc-06-2026-food-safety-officer');
 await expect(uncertain.locator('.notice-badge-closing,.notice-badge-deadlineSoon')).toHaveCount(2);
 await expect(uncertain.locator('.notice-badge-closing')).toBeHidden();await expect(uncertain.locator('.notice-badge-deadlineSoon')).toBeHidden();
 await page.goto('/admit-cards/');
 const acc=page.locator('#action-acc-cee-2027-admit-card');
 await expect(acc.locator('.notice-badge-examSoon')).toBeVisible();await expect(acc.getByText('Exam date',{exact:true})).toBeVisible();
 await expect(acc.getByText('Application deadline',{exact:true})).toHaveCount(0);
 await acc.locator('a.action-detail-link').click();await expect(page.locator('.notice-badge-examSoon')).toBeVisible();
 await expect(page.getByRole('link',{name:/Original PDF/})).toHaveAttribute('href','https://nta.ac.in/Download/Notice/Notice_20261228203515.pdf#page=1');
 await expect(page.getByRole('link',{name:/Official website/})).toHaveAttribute('href','https://www.nta.gov.in/exams/acc-cee/');
 await page.goto('/hi/admit-cards/');const hi=page.locator('#hi-action-acc-cee-2027-admit-card');
 await expect(hi.locator('.notice-badge-examSoon')).toHaveText('परीक्षा जल्द है');await expect(hi.getByText('परीक्षा की तारीख',{exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
 await page.goto('/results/');await expect(page.locator('[data-kind="answer-key"] .notice-badge-new')).toBeHidden();await expect(page.locator('[data-status="directory"] [data-lifecycle]')).toHaveCount(0);
});
test('dynamic dates use IST and remove attention by cutoff/last exam while preserving old source warnings',async({page})=>{
 await page.clock.setFixedTime(new Date('2026-12-31T07:00:00Z'));await page.goto('/');const cmat=page.locator('#action-cmat-2027-correction');
 await expect(cmat.locator('.notice-badge-closing')).toBeVisible();await expect(cmat.locator('.notice-badge-examCycle')).toBeVisible();
 await page.clock.setFixedTime(new Date('2026-12-31T18:20:00Z'));await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
 await expect(cmat.locator('.notice-badge-closing')).toBeHidden();await expect(cmat.locator('.notice-badge-examCycle')).toBeVisible();
 await page.clock.setFixedTime(new Date('2027-01-09T07:00:00Z'));await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
 await expect(cmat.locator('.notice-badge-examCycle')).toBeHidden();await expect(cmat.locator('.notice-badge-stale')).toBeVisible();
 await page.clock.setFixedTime(new Date('2027-02-12T07:00:00Z'));await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
 await expect(cmat.locator('.notice-badges')).toBeHidden();
});

test('detail DOM refresh respects an exact noon opening boundary (synthetic fixture only)',async({page})=>{
 await page.clock.setFixedTime(new Date('2027-01-07T06:29:00Z'));await page.goto('/updates/upsc-16-2026/');
 const status=page.locator('[data-detail-status]');
 await status.evaluate(el=>{Object.assign(el.dataset,{checked:'2027-01-07',start:'2027-01-07',startTime:'12:00',deadline:'2027-02-05',cutoff:'23:59',timing:'window'});window.dispatchEvent(new Event('pageshow'));});
 await expect(status).toHaveText('Upcoming window');
 await page.clock.setFixedTime(new Date('2027-01-07T06:30:00Z'));await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
 await expect(status).toHaveText('Within stated dates — verify time');
});
