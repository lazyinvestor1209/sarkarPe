import {test,expect} from '@playwright/test';
import {PDFDocument} from 'pdf-lib';
import fs from 'node:fs/promises';
const routes=['/','/jobs/','/results/','/admit-cards/','/schemes/','/policy/','/tools/','/tools/image-editor/','/tools/resize-image/','/tools/compress-image/','/tools/signature/','/tools/image-to-pdf/','/tools/word-to-pdf/','/tools/pdf-to-word/','/tools/merge-pdf/','/tools/split-pdf/','/tools/compress-pdf/','/tools/join-photo-signature/','/tools/organize-pdf/','/about/','/contact/','/privacy/','/terms/'];
for(const width of [320,390,1440]){
 test('all static routes, disclosure and responsive width '+width,async ({page})=>{
  await page.setViewportSize({width,height:900});
  for(const route of routes){
   const response=await page.goto(route);
   expect(response.status()).toBe(200);await expect(page.locator('h1')).toHaveCount(1);
   await expect(page.locator('.utility')).toContainText('Not affiliated');
   await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://sarkarpe.com'+route);
   await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,follow');
   const dims=await page.evaluate(()=>({width:document.documentElement.scrollWidth,offenders:[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>innerWidth+1&&e.closest('.nav-inner')===null}).map(e=>e.tagName+'.'+(typeof e.className==='string'?e.className:'')).slice(0,12)}));expect(dims.width, route+' '+JSON.stringify(dims)).toBeLessThanOrEqual(width+1);
   expect(await page.locator('a[href^="http:"]').count()).toBe(0);
  }
 });
}
test('every discovered free tool has matching visible label and metadata, without opening indexing',async({page})=>{
 await page.goto('/tools/');
 const cards=await page.locator('.tools-grid .tool-card').evaluateAll(links=>links.map(a=>({href:a.getAttribute('href'),label:a.querySelector('h2').textContent.trim()})));
 expect(cards.length).toBeGreaterThanOrEqual(16);
 expect(new Set(cards.map(c=>c.href)).size).toBe(cards.length);
 const titles=new Set(),descriptions=new Set();
 for(const card of cards){
  expect(card.label).toMatch(/^Free /);
  await page.goto(card.href);await expect(page.locator('h1')).toHaveText(/^Free /);
  const title=await page.title();expect(title).toMatch(/^Free /);expect(title).not.toMatch(/Free Free/i);
  const desc=await page.locator('meta[name=description]').getAttribute('content');expect(desc).toMatch(/\bfree\b/i);
  titles.add(title);descriptions.add(desc);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content',title);
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content',desc);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://sarkarpe.com'+card.href);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,follow');
 }
 expect(titles.size).toBe(cards.length);expect(descriptions.size).toBe(cards.length);
 await page.goto('/');const home=await page.locator('.home-tools .tool-card').evaluateAll(links=>links.map(a=>({href:a.getAttribute('href'),label:a.querySelector('h3').textContent.trim()})));
 expect(home).toEqual(cards);
});
test('official source search and navigation',async({page})=>{
 await page.goto('/');
 await expect(page.locator('#search-status')).toContainText('10 official source references');
 await page.locator('#source-search').fill('SSC');
 await expect(page.locator('#source-results article:visible')).toHaveCount(1);
 await expect(page.locator('#source-results article:visible a')).toHaveAttribute('href','https://ssc.gov.in/home/notice-board');
 await page.locator('#source-search').fill('not-a-real-source-zzz');
 await expect(page.locator('#no-results')).toBeVisible();
 await page.locator('#source-search').fill('');
 await expect(page.locator('#source-results article:visible')).toHaveCount(10);
 await page.getByRole('link',{name:'Explore government jobs'}).click();
 await expect(page).toHaveURL(/\/jobs\/$/);
});
async function png(page,width=640,height=480){
 return Buffer.from(await page.evaluate(({width,height})=>{
  const c=document.createElement('canvas');c.width=width;c.height=height;const ctx=c.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);ctx.fillStyle='#163b66';ctx.fillRect(10,10,width/2,height/2);
  return c.toDataURL('image/png').split(',')[1];
 },{width,height}),'base64');
}
async function readDownload(page){
 const event=page.waitForEvent('download');await page.locator('#download-output').click();const file=await event;return fs.readFile(await file.path());
}
test('resize and compress exact size and private output',async({page})=>{
 let external=[],posts=[];page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4321')&&!r.url().startsWith('blob:')&&!r.url().startsWith('data:'))external.push(r.url());if(r.method()!=='GET')posts.push(r.method())});
 await page.goto('/tools/signature/');
 await page.locator('#file-input').setInputFiles({name:'test.png',mimeType:'image/png',buffer:await png(page)});
 await page.locator('#run-tool').click();
 await expect(page.locator('#tool-output')).toBeVisible();await expect(page.locator('#output-details')).toContainText('140 × 60 px');
 const size=await page.locator('#output-preview').evaluate(img=>[img.naturalWidth,img.naturalHeight]);expect(size).toEqual([140,60]);
 const bytes=await readDownload(page);expect(bytes.length).toBeLessThanOrEqual(20000);expect(bytes[0]).toBe(255);expect(bytes[1]).toBe(216);
 await page.locator('#reset-tool').click();await expect(page.locator('#tool-output')).toBeHidden();
 await page.locator('#file-input').setInputFiles({name:'wrong.png',mimeType:'image/png',buffer:Buffer.from('not an image')});
 await page.locator('#run-tool').click();await expect(page.locator('#tool-output')).toBeHidden();await expect(page.locator('#tool-status')).toHaveClass(/error/);
 expect(posts).toEqual([]);expect(external).toEqual([]);
});
async function pdf(pageCount){const doc=await PDFDocument.create();for(let i=0;i<pageCount;i++)doc.addPage([200+i,300]);return Buffer.from(await doc.save({useObjectStreams:false}));}
test('image to PDF, PDF merge and extract produce real page counts',async({page})=>{
 let posts=[];page.on('request',r=>{if(r.method()!=='GET')posts.push(r.method())});
 await page.goto('/tools/image-to-pdf/');
 await expect(page).toHaveTitle('Free JPG to PDF Converter | SarkarPe');
 await expect(page.getByRole('heading',{name:'Free JPG to PDF Converter',exact:true})).toBeVisible();
 const pic=await png(page);
 await page.locator('#file-input').setInputFiles([{name:'a.png',mimeType:'image/png',buffer:pic},{name:'b.png',mimeType:'image/png',buffer:pic}]);await page.locator('#run-tool').click();await expect(page.locator('#output-details')).toContainText('2 pages',{timeout:30000});
 let out=await PDFDocument.load(await readDownload(page));expect(out.getPageCount()).toBe(2);
 await page.goto('/tools/merge-pdf/');
 await page.locator('#file-input').setInputFiles([{name:'first.pdf',mimeType:'application/pdf',buffer:await pdf(2)},{name:'second.pdf',mimeType:'application/pdf',buffer:await pdf(1)}]);await page.locator('#run-tool').click();await expect(page.locator('#output-details')).toContainText('3 pages',{timeout:30000});
 out=await PDFDocument.load(await readDownload(page));expect(out.getPageCount()).toBe(3);
 await page.goto('/tools/split-pdf/');
 await page.locator('#file-input').setInputFiles({name:'pages.pdf',mimeType:'application/pdf',buffer:await pdf(3)});await page.locator('#page-range').fill('3,1');await page.locator('#run-tool').click();await expect(page.locator('#output-details')).toContainText('2 pages',{timeout:30000});
 out=await PDFDocument.load(await readDownload(page));expect(out.getPageCount()).toBe(2);expect(out.getPage(0).getWidth()).toBe(202);expect(out.getPage(1).getWidth()).toBe(200);
 await page.locator('#page-range').fill('1-99');await page.locator('#run-tool').click();await expect(page.locator('#tool-status')).toContainText('outside');await expect(page.locator('#tool-output')).toBeHidden();expect(posts).toEqual([]);
});
test('homepage preview screenshots and performance budget',async({page},testInfo)=>{
 await page.setViewportSize({width:1440,height:1060});await page.goto('/');await page.screenshot({path:testInfo.outputPath('desktop-home.png'),fullPage:true});
 let js=await page.evaluate(()=>performance.getEntriesByType('resource').filter(e=>e.name.endsWith('.js')).reduce((n,e)=>n+e.transferSize,0));expect(js).toBeLessThan(40000);
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:testInfo.outputPath('mobile-home.png'),fullPage:true});
});

test('pagehide clears selection and invalidates delayed local work',async({page})=>{
 await page.goto('/tools/signature/');
 await page.locator('#file-input').setInputFiles({name:'before.png',mimeType:'image/png',buffer:await png(page)});
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
 expect(await page.locator('#file-input').evaluate(input=>input.files.length)).toBe(0);
 await expect(page.locator('#tool-output')).toBeHidden();
 // Force a delayed image-decode promise, simulate BFCache while processing,
 // then resolve it and confirm no stale output is shown or downloadable.
 await page.evaluate(()=>{
  const actual=window.createImageBitmap.bind(window);
  window.createImageBitmap=async (...args)=>{await new Promise(r=>setTimeout(r,700));return actual(...args)};
 });
 await page.locator('#file-input').setInputFiles({name:'delayed.png',mimeType:'image/png',buffer:await png(page)});
 await page.locator('#run-tool').click();
 await expect(page.locator('#tool-status')).toContainText('Processing');
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
 expect(await page.locator('#file-input').evaluate(input=>input.files.length)).toBe(0);
 await page.waitForTimeout(1000);await expect(page.locator('#tool-output')).toBeHidden();
 await expect(page.locator('#download-output')).not.toHaveAttribute('href',/.+/);
 await page.goto('/tools/merge-pdf/');
 // Track the actual worker without collecting any document data.
 await page.evaluate(()=>{window.__workerTerminated=false;const Original=window.Worker;window.Worker=class extends Original{terminate(){window.__workerTerminated=true;return super.terminate();}}});
 await page.locator('#file-input').setInputFiles([{name:'a.pdf',mimeType:'application/pdf',buffer:await pdf(2)},{name:'b.pdf',mimeType:'application/pdf',buffer:await pdf(1)}]);
 await page.locator('#run-tool').click();
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
 expect(await page.locator('#file-input').evaluate(input=>input.files.length)).toBe(0);
 await expect(page.locator('#tool-output')).toBeHidden();
 expect(await page.evaluate(()=>window.__workerTerminated)).toBe(true);
});

test('owner-approved support contact is accessible and privacy notice explains email',async({page})=>{
 await page.goto('/contact/');
 await expect(page.getByRole('link',{name:'visionorbitmedia@gmail.com'})).toHaveAttribute('href','mailto:visionorbitmedia@gmail.com');
 await expect(page.locator('a[href^="mailto:"]')).toHaveCount(1);
 await expect(page.locator('main')).not.toContainText('not yet been configured');
 await expect(page.locator('main')).toContainText('Do not send candidate information');
 await page.getByRole('link',{name:'Privacy policy'}).click();
 await expect(page.locator('main')).toContainText('Support correspondence');
 await expect(page.locator('main')).toContainText('email address and message');
});

test('practical guides are original static reading content with official source links',async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
 const page=await context.newPage();
 for(const route of ['/jobs/','/results/','/admit-cards/','/schemes/','/policy/',...routes.filter(r=>r.startsWith('/tools/')&&r!=='/tools/')]){
  await page.goto(route);
  const guide=page.locator('.editorial-guide');
  await expect(guide).toHaveCount(1);
  expect((await guide.innerText()).split(/\s+/).length).toBeGreaterThan(130);
  await expect(guide.getByRole('link',{name:'Report a correction or technical issue.'})).toHaveAttribute('href','/contact/');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  if(!route.startsWith('/tools/')){
   const sourceLinks=guide.locator('a[target="_blank"]');
   expect(await sourceLinks.count()).toBeGreaterThan(1);
   for(const link of await sourceLinks.all()){
    expect(await link.getAttribute('href')).toMatch(/^https:\/\//);
    await expect(link).toHaveAttribute('rel','noopener noreferrer');
   }
  }
 }
 await context.close();
});

test('free document tools have visible labels and distinct metadata',async({page})=>{
 await page.goto('/tools/');
 await expect(page.getByRole('heading',{name:'Free PDF & Image Tools',exact:true})).toBeVisible();
 await expect(page).toHaveTitle('Free PDF & Image Tools | SarkarPe');
 for(const route of routes.filter(r=>r.startsWith('/tools/')&&r!=='/tools/')){
  await page.goto(route);
  await expect(page).toHaveTitle(/^Free .+ \| SarkarPe$/);
  await expect(page.locator('.page-title .eyebrow')).toContainText('FREE');
  await expect(page.locator('.page-title p')).toContainText('No file uploads.');
 }
});

// Fixed brand metadata is present in static HTML, not injected by JavaScript.
test('site name schema is root-only and localized metadata preserves noindex',async({browser})=>{
 const context=await browser.newContext({baseURL:'http://127.0.0.1:4321',javaScriptEnabled:false});
 const page=await context.newPage();const external=[];
 page.on('request',request=>{if(!request.url().startsWith('http://127.0.0.1:4321/')&&!request.url().startsWith('data:'))external.push(request.url())});
 for(const route of ['/','/hi/','/jobs/','/tools/qr-code-generator/','/government-services/aadhaar-mobile-update/','/hi/privacy/']){
  const response=await page.goto(route);expect(response.status()).toBe(200);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://sarkarpe.com'+route);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,follow');
  await expect(page.locator('meta[property="og:site_name"]')).toHaveCount(1);
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute('content','SarkarPe');
  await expect(page.locator('meta[property="og:locale"]')).toHaveCount(1);
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content',route.startsWith('/hi/')?'hi_IN':'en_IN');
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content','https://sarkarpe.com'+route);
  await expect(page.locator('link[rel=icon]')).toHaveAttribute('href','/favicon.svg');
  const schema=page.locator('head script[type="application/ld+json"]');
  await expect(schema).toHaveCount(route==='/'?1:0);
  if(route==='/')expect(JSON.parse(await schema.textContent())).toEqual({'@context':'https://schema.org','@type':'WebSite',name:'SarkarPe',url:'https://sarkarpe.com/'});
 }
 expect(external).toEqual([]);await context.close();
});
