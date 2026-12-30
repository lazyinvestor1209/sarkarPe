import {test,expect} from '@playwright/test';
import fs from 'node:fs/promises';
const mime={jpg:'image/jpeg',png:'image/png',webp:'image/webp'};
async function fixture(page,type='png'){
 const data=await page.evaluate(async mime=>{const c=document.createElement('canvas');c.width=40;c.height=24;const x=c.getContext('2d');x.fillStyle='#123456';x.fillRect(20,0,20,24);const b=await new Promise(r=>c.toBlob(r,mime,.95));return {type:b.type,bytes:Array.from(new Uint8Array(await b.arrayBuffer()))};},mime[type]);
 expect(data.type).toBe(mime[type]);return Buffer.from(data.bytes);
}
async function choose(page,buffer,type='png',name='sample.'+type){await page.locator('#converter-file').setInputFiles({name,mimeType:mime[type],buffer});}
async function result(page){const event=page.waitForEvent('download');await page.locator('#converter-download').click();const download=await event;return {bytes:await fs.readFile(await download.path()),name:download.suggestedFilename()};}
async function inspectPreview(page){
 return page.locator('#converter-preview').evaluate(async img=>{await img.decode();const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const x=c.getContext('2d');x.drawImage(img,0,0);return {size:[c.width,c.height],pixel:[...x.getImageData(2,2,1,1).data]};});
}
function webpAnimation(bytes){
 const chunk=Buffer.alloc(14);chunk.write('ANIM');chunk.writeUInt32LE(6,4);
 const output=Buffer.concat([bytes.subarray(0,12),chunk,bytes.subarray(12)]);output.writeUInt32LE(output.length-8,4);return output;
}
function pngAnimation(bytes){
 const chunk=Buffer.alloc(20);chunk.writeUInt32BE(8,0);chunk.write('acTL',4);chunk.writeUInt32BE(2,8); // invalid/unchecked CRC still fail closed
 return Buffer.concat([bytes.subarray(0,33),chunk,bytes.subarray(33)]);
}
for(const width of [320,390,1440])test('convert actual WebP to JPG with explicit white fill, private download '+width,async({page})=>{
 const external=[],posts=[];page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4321')&&!r.url().startsWith('blob:')&&!r.url().startsWith('data:'))external.push(r.url());if(r.method()!=='GET')posts.push(r.method())});
 await page.setViewportSize({width,height:850});await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/tools/');
 await page.getByRole('link',{name:/Free Image Format Converter/}).click();await expect(page).toHaveURL(/\/tools\/image-converter\/$/);
 await expect(page).toHaveTitle('Free WebP to JPG & Image Format Converter | SarkarPe');
 await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://sarkarpe.com/tools/image-converter/');
 await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,follow');
 await choose(page,await fixture(page,'webp'),'webp');
 await page.locator('#converter-run').focus();await page.keyboard.press('Enter');
 await expect(page.locator('#converter-details')).toContainText('WEBP → JPG · 40 × 24 px');
 const out=await result(page);expect(out.name).toBe('sarkarpe-converted.jpg');expect([...out.bytes.subarray(0,3)]).toEqual([255,216,255]);
 const preview=await inspectPreview(page);expect(preview.size).toEqual([40,24]);expect(preview.pixel.slice(0,3).every(x=>x>235)).toBeTruthy();expect(preview.pixel[3]).toBe(255);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
 await page.locator('#converter-reset').click();await expect(page.locator('#converter-output')).toBeHidden();await expect(page.locator('#converter-file')).toHaveValue('');await expect(page.locator('#converter-download')).not.toHaveAttribute('href',/.+/);
 expect(external).toEqual([]);expect(posts).toEqual([]);expect(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])))).toEqual({'sarkarpe-language-v1':'en'});
});
test('actual PNG→JPG black fill, JPG→PNG and WebP encoding; output type and dimensions verified',async({page,context})=>{
 await page.goto('/tools/image-converter/');
 await choose(page,await fixture(page),'png');await page.locator('#converter-background').selectOption('#000000');await page.locator('#converter-run').click();
 await expect(page.locator('#converter-details')).toContainText('PNG → JPG');let image=await result(page);expect(image.bytes[0]).toBe(255);expect((await inspectPreview(page)).pixel.slice(0,3).every(x=>x<20)).toBeTruthy();
 await choose(page,image.bytes,'jpg');await page.locator('#converter-format').selectOption('image/png');await expect(page.locator('#converter-quality-options')).toBeHidden();await expect(page.locator('#converter-jpeg-options')).toBeHidden();await page.locator('#converter-run').click();
 await expect(page.locator('#converter-details')).toContainText('JPG → PNG');image=await result(page);expect([...image.bytes.subarray(0,8)]).toEqual([137,80,78,71,13,10,26,10]);expect((await inspectPreview(page)).size).toEqual([40,24]);
 await expect(page.locator('#format-webp')).toBeEnabled();
 await choose(page,await fixture(page),'png');await page.locator('#converter-format').selectOption('image/webp');await page.locator('#converter-quality').evaluate(el=>{el.value='75';el.dispatchEvent(new Event('input',{bubbles:true}));});await expect(page.locator('#converter-quality-value')).toHaveText('75%');
 await context.setOffline(true);await page.locator('#converter-run').click();await expect(page.locator('#converter-details')).toContainText('PNG → WEBP');image=await result(page);expect(image.bytes.subarray(0,4).toString()).toBe('RIFF');expect(image.bytes.subarray(8,12).toString()).toBe('WEBP');expect((await inspectPreview(page)).pixel[3]).toBe(0);
 await choose(page,image.bytes,'webp');await page.locator('#converter-format').selectOption('image/png');await page.locator('#converter-run').click();await expect(page.locator('#converter-details')).toContainText('WEBP → PNG');expect((await inspectPreview(page)).pixel[3]).toBe(0);
 await choose(page,await fixture(page,'jpg'),'jpg');await page.locator('#converter-format').selectOption('image/webp');await page.locator('#converter-run').click();await expect(page.locator('#converter-details')).toContainText('JPG → WEBP');expect((await result(page)).bytes.subarray(8,12).toString()).toBe('WEBP');
});
test('reject unsupported, animated, malformed, same-format and oversized input without stale output',async({page})=>{
 await page.goto('/tools/image-converter/');const png=await fixture(page),webp=await fixture(page,'webp');
 const huge=Buffer.from(png);huge.writeUInt32BE(50_000,16);
 for(const [bytes,type,message] of [[webpAnimation(webp),'webp','Animated WebP'],[pngAnimation(png),'png','Animated PNG'],[Buffer.from('<svg/>'),'png','supported still'],[huge,'png','4096 pixels'],[Buffer.alloc(15_000_001),'png','15 MB'],[webp.subarray(0,webp.length-1),'webp','Damaged WebP']]){
  await choose(page,bytes,type);await page.locator('#converter-run').click();await expect(page.locator('#converter-status')).toContainText(message);await expect(page.locator('#converter-status')).toHaveClass(/error/);await expect(page.locator('#converter-output')).toBeHidden();await expect(page.locator('#converter-download')).not.toHaveAttribute('href',/.+/);
 }
 await choose(page,png,'png');await page.locator('#converter-format').selectOption('image/png');await page.locator('#converter-run').click();await expect(page.locator('#converter-status')).toContainText('different output format');
});
test('native WebP fallback and cancellation do not generate mislabeled files',async({page})=>{
 await page.addInitScript(()=>{const actual=HTMLCanvasElement.prototype.toBlob;HTMLCanvasElement.prototype.toBlob=function(cb,type,quality){return actual.call(this,cb,type==='image/webp'?'image/png':type,quality);};});
 await page.goto('/tools/image-converter/');await expect(page.locator('#format-webp')).toContainText('not supported');await expect(page.locator('#format-webp')).toBeDisabled();
 const png=await fixture(page);await page.evaluate(()=>{const actual=File.prototype.arrayBuffer;File.prototype.arrayBuffer=async function(){await new Promise(r=>setTimeout(r,650));return actual.call(this)};});
 await choose(page,png);await page.locator('#converter-run').click();await expect(page.locator('#converter-status')).toContainText('Converting');
 await page.locator('#converter-reset').click();await expect(page.locator('#converter-file')).toHaveValue('');await page.waitForTimeout(850);await expect(page.locator('#converter-output')).toBeHidden();
 await choose(page,png);await page.locator('#converter-run').click();await expect(page.locator('#converter-status')).toContainText('Converting');await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));await expect(page.locator('#converter-file')).toHaveValue('');await page.waitForTimeout(850);await expect(page.locator('#converter-output')).toBeHidden();
 await choose(page,png);await page.locator('#converter-run').click();await expect(page.locator('#converter-details')).toContainText('PNG → JPG');
});

test('optional maximum edge and KB ceiling are actual output constraints, not filename promises',async({page})=>{
 await page.goto('/tools/image-converter/');await choose(page,await fixture(page,'webp'),'webp');await page.locator('#converter-max-edge').fill('20');await page.locator('#converter-max-kb').fill('2');await page.locator('#converter-run').click();await expect(page.locator('#converter-details')).toContainText('20 × 12 px');expect((await result(page)).bytes.length).toBeLessThanOrEqual(2000);
 const noise=await page.evaluate(async()=>{const c=document.createElement('canvas');c.width=320;c.height=240;const x=c.getContext('2d'),data=x.createImageData(320,240);let seed=42;for(let i=0;i<data.data.length;i+=4){for(let j=0;j<3;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data.data[i+j]=seed>>>24}data.data[i+3]=255;}x.putImageData(data,0,0);return Array.from(new Uint8Array(await(await new Promise(r=>c.toBlob(r,'image/jpeg',.95))).arrayBuffer()));});
 await choose(page,Buffer.from(noise),'jpg');await page.locator('#converter-format').selectOption('image/png');await page.locator('#converter-max-edge').fill('');await page.locator('#converter-max-kb').fill('1');await page.locator('#converter-run').click();await expect(page.locator('#converter-status')).toContainText('PNG cannot reach this KB limit');await expect(page.locator('#converter-output')).toBeHidden();
});
