import {test,expect} from '@playwright/test';
const routes=['/','/hi/','/jobs/','/hi/jobs/','/results/','/hi/results/','/updates/upsc-16-2026/','/tools/','/hi/tools/','/tools/signature/','/tools/image-editor/','/tools/image-converter/','/tools/organize-pdf/','/tools/qr-code-generator/','/tools/age-calculator/','/tools/deadline-planner/','/government-services/','/hi/government-services/','/government-services/aadhaar-mobile-update/','/hi/privacy/','/privacy/'];
for(const width of [320,390,1440])test('shared control, spacing and panel consistency '+width,async({page},testInfo)=>{
 test.setTimeout(120000);await page.setViewportSize({width,height:900});
 for(const route of routes){
  const response=await page.goto(route);expect(response.status(),route).toBe(200);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,follow');
  if(route==='/'||route==='/hi/')await page.locator('details.home-filter-disclosure summary').click();
  for(const toggle of await page.locator('.notice-filter-toggle:visible').all())await toggle.click();
  const sizes=await page.evaluate(()=>{
   const visible=e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0&&getComputedStyle(e).visibility==='visible'&&!e.closest('[hidden]')&&(!e.closest('details:not([open])')||e.tagName==='SUMMARY');
   const dims=e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return {name:e.id||e.className||e.tagName+' '+(e.getAttribute('href')||e.textContent?.trim().slice(0,40)||''),h:r.height,w:r.width,radius:parseFloat(s.borderTopLeftRadius),font:parseFloat(s.fontSize),pad:parseFloat(s.paddingTop),clipped:e.scrollWidth>e.clientWidth+2&&e.tagName!=='SELECT'&&e.tagName!=='INPUT'&&e.tagName!=='TEXTAREA'}};
   const read=s=>[...document.querySelectorAll(s)].filter(visible).map(dims);
   const buttons=read('.button,.download,.preset-row button,.locale-switch>a,.job-detail-label,.service-categories a');
   const fields=read('.field input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),.field select,.field textarea').filter(x=>!document.getElementById(x.name)?.closest('.searchbox'));
   const searches=[...document.querySelectorAll('.searchbox')].filter(visible).map(e=>{const input=e.querySelector('input');return {...dims(e),inputFont:parseFloat(getComputedStyle(input).fontSize),inputHeight:input.getBoundingClientRect().height,inputInside:input.getBoundingClientRect().bottom<=e.getBoundingClientRect().bottom+1&&input.getBoundingClientRect().top>=e.getBoundingClientRect().top-1}});
   const panels=read('.workbench,.sidebar-card,.guide,.source-card,.tool-card,.category-card,.notice-article,.service-card');
   const root=getComputedStyle(document.documentElement),overview=document.querySelector('.notice-article-section[aria-labelledby="overview"] .notice-facts'),fit=overview?.querySelector('.notice-eligibility-fact');
   return {buttons,fields,searches,panels,overflow:document.documentElement.scrollWidth>innerWidth+1,control:root.getPropertyValue('--control-height').trim(),radius:root.getPropertyValue('--control-radius').trim(),panel:root.getPropertyValue('--panel-pad').trim(),compact:root.getPropertyValue('--compact-pad').trim(),card:root.getPropertyValue('--card-pad').trim(),eligibilityWidth:fit?fit.getBoundingClientRect().width/overview.getBoundingClientRect().width:null,articleClear:!overview||[...document.querySelectorAll('.notice-article-section,.notice-facts>div')].every(e=>getComputedStyle(e).boxShadow==='none'&&getComputedStyle(e).borderRadius==='0px')};
  });
  expect(sizes.overflow,route).toBe(false);expect(sizes.control,route).toBe('44px');expect(sizes.radius,route).toBe('10px');
  expect(sizes.panel,route).toBe(width<=640?'14px':'20px');
  for(const control of sizes.buttons){expect(control.h,route+' '+control.name).toBeGreaterThanOrEqual(44);expect(control.radius,route+' '+control.name).toBe(10);expect(control.font,route+' '+control.name).toBe(14);expect(control.clipped,route+' '+control.name).toBe(false);}
  for(const field of sizes.fields){expect(field.h,route+' '+field.name).toBeGreaterThanOrEqual(44);expect(field.radius,route+' '+field.name).toBe(10);expect(field.font,route+' '+field.name).toBe(16);}
  for(const search of sizes.searches){expect(search.h,route).toBeGreaterThanOrEqual(44);expect(search.radius,route).toBe(10);expect(search.inputFont,route).toBe(16);expect(search.inputHeight,route).toBeGreaterThanOrEqual(44);expect(search.inputInside,route).toBe(true);}
  for(const panel of sizes.panels){expect(panel.radius,route+' '+panel.name).toBe(12);expect([parseFloat(sizes.panel),parseFloat(sizes.compact),parseFloat(sizes.card)],route+' '+panel.name).toContain(panel.pad);}
  if(sizes.eligibilityWidth!==null){expect(sizes.eligibilityWidth,route).toBeGreaterThan(.995);expect(sizes.articleClear,route).toBe(true);}
  if(route==='/'||route==='/hi/'){
   await page.locator('#portal-search-input').focus();
   expect(await page.locator('#portal-search-input').evaluate(e=>getComputedStyle(e.parentElement).outlineWidth)).toBe('3px');
  }
  if(width===390&&route==='/tools/qr-code-generator/'){
   await expect(page.locator('#qr-generate')).toBeEnabled();await page.locator('#qr-value').fill('example.invalid');await page.locator('#qr-generate').focus();await page.keyboard.press('Enter');await expect(page.locator('#qr-output')).toBeVisible();await expect(page.locator('#qr-encoded')).toHaveText('HTTPS was added. QR encodes: https://example.invalid/');const download=await page.locator('#qr-download').evaluate(e=>({height:e.getBoundingClientRect().height,radius:getComputedStyle(e).borderTopLeftRadius}));expect(download.height).toBeGreaterThanOrEqual(44);expect(download.radius).toBe('10px');
  }
  if(['/jobs/','/updates/upsc-16-2026/','/tools/signature/','/hi/tools/'].includes(route))await page.screenshot({path:testInfo.outputPath(route.replaceAll('/','-')+width+'.png')});
 }
});
