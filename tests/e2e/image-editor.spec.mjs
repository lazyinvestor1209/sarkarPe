import {test,expect} from '@playwright/test';
import fs from 'node:fs/promises';
const imageFile=async page=>({name:'local-only.png',mimeType:'image/png',buffer:Buffer.from(await page.evaluate(()=>{
 const c=document.createElement('canvas');c.width=8;c.height=4;const x=c.getContext('2d');x.fillStyle='#ff0000';x.fillRect(0,0,4,4);x.fillStyle='#0000ff';x.fillRect(4,0,4,4);return c.toDataURL('image/png').split(',')[1];
}),'base64')});
async function pixels(page,coordinates,bytes){
 return page.evaluate(async({coordinates,bytes})=>{
  const c=bytes?document.createElement('canvas'):document.querySelector('#editor-preview');
  let bmp;if(bytes){bmp=await createImageBitmap(new Blob([Uint8Array.from(bytes)]));c.width=bmp.width;c.height=bmp.height;c.getContext('2d').drawImage(bmp,0,0);bmp.close()}
  const ctx=c.getContext('2d');return {size:[c.width,c.height],pixels:coordinates.map(([x,y])=>Array.from(ctx.getImageData(x,y,1,1).data))};
 },{coordinates,bytes:bytes?[...bytes]:null});
}
async function exportPng(page){await page.locator('#editor-generate').click();await expect(page.locator('#editor-output')).toBeVisible();const e=page.waitForEvent('download');await page.locator('#editor-download').click();const d=await e;return fs.readFile(await d.path())}
const red=[255,0,0,255],blue=[0,0,255,255],white=[255,255,255,255];
for(const width of [320,390,1440]){
 test('local image editor crop/rotate/flip/background exact output and privacy '+width,async({page})=>{
  test.setTimeout(60000);await page.setViewportSize({width,height:900});const outbound=[];
  page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4321')&&!r.url().startsWith('blob:')&&!r.url().startsWith('data:')||r.method()!=='GET')outbound.push(r.url())});
  await page.goto('/tools/');await page.getByRole('link',{name:/Free Image Editor/}).click();
  await expect(page).toHaveTitle('Free Image Editor – Crop, Rotate, Resize & Custom Canvas | SarkarPe');
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,follow');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://sarkarpe.com/tools/image-editor/');
  await page.locator('#editor-file').setInputFiles(await imageFile(page));await expect(page.locator('#editor-status')).toContainText('Preview ready');
  await expect(page.locator('#editor-original-box')).toBeVisible();
  expect(await pixels(page,[[1,1],[6,1]])).toEqual({size:[8,4],pixels:[red,blue]});
  await page.getByLabel('Flip horizontally').check();await expect.poll(async()=>await pixels(page,[[1,1],[6,1]])).toEqual({size:[8,4],pixels:[blue,red]});
  const flip=await exportPng(page);expect(await pixels(page,[[1,1],[6,1]],flip)).toEqual({size:[8,4],pixels:[blue,red]});
  await page.getByLabel('Flip horizontally').uncheck();await expect(page.locator('#editor-output')).toBeHidden();await expect(page.locator('#editor-download')).not.toHaveAttribute('href',/.+/);
  await page.getByLabel('Rotate clockwise').selectOption('90');await page.getByRole('button',{name:'Use cropped and rotated size'}).click();
  await expect.poll(async()=>await pixels(page,[[1,1],[1,6]])).toEqual({size:[4,8],pixels:[red,blue]});
  expect(await pixels(page,[[1,1],[1,6]],await exportPng(page))).toEqual({size:[4,8],pixels:[red,blue]});
  await page.getByLabel('Rotate clockwise').selectOption('0');await page.locator('#editor-width').fill('4');await page.locator('#editor-height').fill('4');await page.getByLabel('Fit mode').selectOption('cover');
  await page.locator('#editor-x').fill('0');await expect.poll(async()=>await pixels(page,[[1,1]])).toEqual({size:[4,4],pixels:[red]});
  await page.locator('#editor-x').fill('100');await expect.poll(async()=>await pixels(page,[[1,1]])).toEqual({size:[4,4],pixels:[blue]});
  expect(await pixels(page,[[1,1]],await exportPng(page))).toEqual({size:[4,4],pixels:[blue]});
  await page.getByLabel('Fit mode').selectOption('contain');await page.locator('#editor-x').fill('50');await page.locator('#editor-right').fill('50');
  await expect.poll(async()=>await pixels(page,[[1,1],[3,3]])).toEqual({size:[4,4],pixels:[red,red]});
  await page.locator('#editor-right').fill('0');await page.locator('#editor-width').fill('8');await page.locator('#editor-height').fill('8');
  await expect.poll(async()=>await pixels(page,[[1,0],[1,3]])).toEqual({size:[8,8],pixels:[white,red]});
  await page.getByLabel('Transparent background (PNG only)').check();
  expect(await pixels(page,[[1,0],[1,3]],await exportPng(page))).toEqual({size:[8,8],pixels:[[0,0,0,0],red]});
  await page.getByRole('button',{name:'Create blank canvas'}).click();await page.locator('#editor-width').fill('20');await page.locator('#editor-height').fill('10');await page.getByLabel('Transparent background (PNG only)').uncheck();await page.locator('#editor-background').fill('#00ff00');
  await expect(page.locator('#editor-original-box')).toBeHidden();await expect.poll(async()=>await pixels(page,[[5,5]])).toEqual({size:[20,10],pixels:[[0,255,0,255]]});
  const blank=await exportPng(page);expect(await pixels(page,[[5,5]],blank)).toEqual({size:[20,10],pixels:[[0,255,0,255]]});
  await page.getByLabel('Output format').selectOption('image/jpeg');await expect(page.getByLabel('Transparent background (PNG only)')).toBeDisabled();await expect(page.locator('#editor-output')).toBeHidden();
  await page.locator('#editor-generate').click();await expect(page.locator('#editor-output')).toBeVisible();const event=page.waitForEvent('download');await page.locator('#editor-download').click();const jpeg=await fs.readFile(await (await event).path());expect([jpeg[0],jpeg[1]]).toEqual([255,216]);expect((await pixels(page,[[5,5]],jpeg)).size).toEqual([20,10]);
  await page.locator('#editor-width').fill('4096');await page.locator('#editor-height').fill('4096');await expect(page.locator('#editor-status')).toContainText('16 megapixels');await expect(page.locator('#editor-generate')).toBeDisabled();
  await page.getByRole('button',{name:'Clear editor'}).click();await expect(page.locator('#editor-workspace')).toBeHidden();await expect(page.locator('#editor-output')).toBeHidden();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  expect(outbound).toEqual([]);
 });
}
test('image editor invalid input and delayed local work never restores selection or stale download',async({page})=>{
 await page.goto('/tools/image-editor/');
 await page.locator('#editor-file').setInputFiles({name:'fake.png',mimeType:'image/png',buffer:Buffer.from('NOT AN IMAGE')});await expect(page.locator('#editor-status')).toHaveClass(/error/);await expect(page.locator('#editor-generate')).toBeDisabled();
 await page.evaluate(()=>{const actual=window.createImageBitmap.bind(window);window.createImageBitmap=async(...args)=>{await new Promise(r=>setTimeout(r,700));return actual(...args)}});
 await page.locator('#editor-file').setInputFiles(await imageFile(page));await expect(page.locator('#editor-status')).toContainText('decoding');
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
 await page.waitForTimeout(900);await expect(page.locator('#editor-file')).toHaveValue('');await expect(page.locator('#editor-workspace')).toBeHidden();
 await page.getByRole('button',{name:'Create blank canvas'}).click();await expect(page.locator('#editor-status')).toContainText('Preview ready');
 await page.evaluate(()=>{const actual=HTMLCanvasElement.prototype.toBlob;HTMLCanvasElement.prototype.toBlob=function(cb,...args){return actual.call(this,b=>setTimeout(()=>cb(b),700),...args)}});
 await page.locator('#editor-generate').click();await expect(page.locator('#editor-status')).toContainText('Preparing');await page.getByRole('button',{name:'Clear editor'}).click();
 await page.waitForTimeout(900);await expect(page.locator('#editor-download')).not.toHaveAttribute('href',/.+/);await expect(page.locator('#editor-output')).toBeHidden();
 await page.getByRole('button',{name:'Create blank canvas'}).click();await expect(page.locator('#editor-generate')).toBeEnabled();
});


test('image editor is discoverable through the bilingual shared finder and directory',async({page})=>{
 for(const [route,query] of [['/','image editor'],['/hi/','इमेज एडिटर']]){
  await page.goto(route);await page.locator('#portal-search-input').fill(query);
  const result=page.locator('[data-portal-results] a[href="/tools/image-editor/"]');await expect(result).toBeVisible();
  if(route==='/hi/')await expect(result).toContainText('(English)');
 }
 await page.goto('/hi/tools/');await expect(page.locator('a[href="/tools/image-editor/"]')).toContainText('मुफ़्त इमेज एडिटर');await expect(page.locator('a[href="/tools/image-editor/"]')).toContainText('English');
});
