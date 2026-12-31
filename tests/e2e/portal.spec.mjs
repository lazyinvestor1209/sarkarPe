import {test,expect} from '@playwright/test';
for(const width of [320,390,1440])test('compact bilingual portal quick access and local search '+width,async({page},testInfo)=>{
 await page.setViewportSize({width,height:900});
 const external=[],nonGet=[];page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4321')&&!r.url().startsWith('data:')&&!r.url().startsWith('blob:'))external.push(r.url());if(r.method()!=='GET')nonGet.push(r.method())});
 for(const hi of [false,true]){
  await page.goto(hi?'/hi/':'/');
  const overview=page.locator('.portal-overview');
  await expect(overview).toBeVisible();await expect(overview.locator('.portal-digest-link')).toHaveCount(3);
  await expect(overview.locator('.portal-digest-link').first().locator('time')).toHaveAttribute('datetime',/^20\d\d-\d\d-\d\d$/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  if(hi){const font=await page.evaluate(async()=>{const faces=await document.fonts.load('400 16px "Noto Sans Devanagari Local"','सरकारी नौकरियाँ');await document.fonts.ready;const style=getComputedStyle(document.body);return {loaded:faces.some(f=>f.status==='loaded'),family:style.fontFamily,bodyLine:parseFloat(style.lineHeight)/parseFloat(style.fontSize),headingTracking:getComputedStyle(document.querySelector('h1')).letterSpacing,fontURLs:performance.getEntriesByType('resource').filter(e=>e.name.includes('noto-sans-devanagari-wght.8021eedd.woff2')).map(e=>e.name)}});expect(font.loaded).toBe(true);expect(font.family).toContain('Noto Sans Devanagari Local');expect(font.bodyLine).toBeGreaterThanOrEqual(1.6);expect(font.headingTracking).toBe('normal');expect(font.fontURLs.every(url=>url.startsWith('http://127.0.0.1:4321/'))).toBe(true);}
  else{expect(await page.evaluate(()=>performance.getEntriesByType('resource').filter(e=>e.name.includes('noto-sans-devanagari-wght.8021eedd.woff2')).length)).toBe(0);}
  const rect=await overview.locator('.portal-digest-link').first().boundingBox();expect(rect.y,'first digest for '+(hi?'Hindi':'English')+' width '+width).toBeLessThan(650);
  const deadlineDisclosure=page.locator('details.deadline-panel'),filterDisclosure=page.locator('details.home-filter-disclosure');
  await expect(deadlineDisclosure).not.toHaveAttribute('open','');await expect(filterDisclosure).not.toHaveAttribute('open','');
  if(width<=640){
   const strip=await overview.locator('.portal-quick-grid').evaluate(el=>{const r=el.getBoundingClientRect(),first=el.children[0].getBoundingClientRect(),second=el.children[1].getBoundingClientRect();return {height:r.height,scrollable:el.scrollWidth>el.clientWidth,twoVisible:first.left>=r.left&&second.right<=r.right+1};});
   expect(strip.height).toBeLessThan(100);expect(strip.scrollable).toBe(true);expect(strip.twoVisible).toBe(true);
  }
  const top=await page.locator(hi?'[data-hi-action-card]':'[data-action-card]').first().evaluate(el=>Math.round(el.getBoundingClientRect().top+scrollY));
  expect(top,'first full notice '+(hi?'hi':'en')+' '+width).toBeLessThan(width>640?1000:1500);
  const closed=await deadlineDisclosure.boundingBox();expect(closed.height).toBeLessThanOrEqual(65);
  await deadlineDisclosure.locator('summary').focus();await page.keyboard.press('Enter');await expect(deadlineDisclosure).toHaveAttribute('open','');
  const density=await page.evaluate(()=>{
   const rect=s=>document.querySelector(s).getBoundingClientRect();
   const deadline=document.querySelector('.deadline-panel ul'),a=rect('.masthead .brand'),b=rect('.masthead .locale-head-actions');
   return {hero:Math.round(rect('.home-hero').height),digestTop:Math.round(rect('.portal-digest-link').top),deadline:Math.round(rect('.deadline-panel').height),deadlineScroll:deadline.scrollWidth>deadline.clientWidth,overlap:a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom,navTarget:Math.min(...[...document.querySelectorAll('.nav-inner>a')].map(e=>e.getBoundingClientRect().height))};
  });
  console.log('Portal density',width,hi?'hi':'en',JSON.stringify({...density,firstNoticeTop:top,closedDeadlineHeight:closed.height}));
  expect(density.hero).toBeLessThan(width>640?190:245);
  expect(density.deadline).toBeLessThan(width>640?300:330);
  expect(density.deadlineScroll).toBe(true);expect(density.overlap).toBe(false);expect(density.navTarget).toBeGreaterThanOrEqual(44);
  await deadlineDisclosure.locator('summary').click();await expect(deadlineDisclosure).not.toHaveAttribute('open','');
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await page.screenshot({path:testInfo.outputPath((hi?'hindi':'english')+'-home-'+width+'.png')});
  await expect(overview.locator('.portal-quick-link').nth(1)).toHaveAttribute('href',hi?'/hi/tools/':'/tools/');
  await overview.locator('.portal-quick-link[href="#'+(hi?'hi-deadlines-title':'deadline-heading')+'"]').click();
  await expect(deadlineDisclosure).toHaveAttribute('open','');await deadlineDisclosure.locator('summary').click();
  await expect(overview.locator('.portal-quick-link[href="'+(hi?'/hi/jobs/':'/jobs/')+'"]')).toBeVisible();
  const search=page.locator('#portal-search-input');await expect(search).toBeVisible();
  await search.fill(hi?'भर्ती विज्ञापन':'upsc 16');
  const id=hi?'hi-action-upsc-16-2026':'action-upsc-16-2026';
  const link=overview.locator('[data-portal-results] a[href="#'+id+'"]');await expect(link).toBeVisible();
  const boardQuery=page.locator(hi?'#hi-action-query':'#action-query');
  await filterDisclosure.locator('summary').click();await expect(filterDisclosure).toHaveAttribute('open','');
  await boardQuery.fill('nonexistent-xyz');
  await expect(filterDisclosure.locator(hi?'[data-hi-filter-active]':'[data-filter-active]')).toBeVisible();await expect(page.locator('#'+id)).toBeHidden();
  await link.click();await expect(page).toHaveURL(new RegExp('#'+id+'$'));await expect(page.locator('#'+id)).toBeVisible();
  await expect(filterDisclosure.locator(hi?'[data-hi-filter-active]':'[data-filter-active]')).toBeHidden();
  await search.fill('zz-no-real-result');await expect(overview.locator('[data-portal-item]:visible')).toHaveCount(0);
  await expect(overview.locator('[data-portal-status]')).toContainText(hi?'कुछ नहीं मिला':'No matching');
  await search.fill(hi?'Word':'pdf to word');
  await expect(overview.locator('[data-portal-results] a[href="/tools/pdf-to-word/"]')).toBeVisible();
  const local=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])));expect(local).toEqual({'sarkarpe-language-v1':'en'});
  let js=await page.evaluate(()=>performance.getEntriesByType('resource').filter(e=>/\.js(?:\?|$)/.test(e.name)).reduce((n,e)=>n+e.transferSize,0));expect(js).toBeLessThan(40000);
  if(hi){await page.goto('/hi/jobs/');await page.evaluate(()=>document.fonts.ready);await expect(page.locator('.action-job-card').first()).toBeVisible();await page.screenshot({path:testInfo.outputPath('hindi-jobs-'+width+'.png')});}
 }
 expect(external).toEqual([]);expect(nonGet).toEqual([]);
});
test('quick links still work without JavaScript, including the latest answer-key anchor',async({browser})=>{
 const ctx=await browser.newContext({baseURL:'http://127.0.0.1:4321',javaScriptEnabled:false,viewport:{width:390,height:844}});const page=await ctx.newPage();
 await page.goto('/');await expect(page.locator('.portal-quick-grid')).toBeVisible();await expect(page.locator('[data-portal-search]')).toBeHidden();
 const deadlines=page.locator('details.deadline-panel');await expect(deadlines).not.toHaveAttribute('open','');await deadlines.locator('summary').click();await expect(deadlines.locator('ul')).toBeVisible();
 const filters=page.locator('details.home-filter-disclosure');await filters.locator('summary').click();await expect(filters.locator('.action-overview')).toBeVisible();await expect(filters.locator('form')).toBeHidden();
 const link=page.getByRole('link',{name:/Latest answer key/});const href=await link.getAttribute('href');expect(href).toMatch(/^#action-/);await link.click();await expect(page.locator(href)).toBeVisible();await ctx.close();
});
test('job card calls to action reflect known dates, never masquerade as an application',async({page})=>{
 await page.goto('/jobs/');const card=page.locator('#action-upsc-16-2026');await expect(card.locator('.job-stretched-link')).toHaveAttribute('href','/updates/upsc-16-2026/');
 const label=await card.locator('[data-job-cta]').textContent();expect(label).toMatch(/View application dates|Check application status|View archived details|View recruitment details/);
 await expect(card.locator('a')).toHaveCount(1);await expect(card.locator('.job-source-link')).toHaveCount(0);
 await expect(page.getByRole('link',{name:/^Apply Online$/})).toHaveCount(0);
 expect((await page.locator('script[type="application/ld+json"]').allTextContents()).join(' ')).not.toContain('JobPosting');
 await card.locator('.job-stretched-link').click();await expect(page).toHaveURL(/\/updates\/upsc-16-2026\/$/);
 const source=page.getByRole('link',{name:'Open official source'});await expect(source).toHaveAttribute('target','_blank');await expect(source).toHaveAttribute('rel','noopener noreferrer');
 await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,follow');
});
