import {test,expect} from '@playwright/test';
import fs from 'node:fs/promises';
async function fixtures(page){
 const data=await page.evaluate(()=>{
  function make(w,h,margin,color,transparent=false){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');if(!transparent){x.fillStyle='#fff';x.fillRect(0,0,w,h)}x.fillStyle=color;x.fillRect(margin,margin,w-2*margin,h-2*margin);return c.toDataURL('image/png').split(',')[1];}
  return [make(100,100,20,'#e42222'),make(120,80,20,'#2255dd'),make(60,100,0,'#e42222',true)];
 });
 return data.map((s,i)=>({name:'fixture-'+i+'.png',mimeType:'image/png',buffer:Buffer.from(s,'base64')}));
}
async function setEdge(page,id,value){await page.locator(id).evaluate((el,n)=>{el.value=String(n);el.dispatchEvent(new Event('input',{bubbles:true}));},value);}
async function previewPixel(page,kind,which,x,y){return page.locator('[data-crop="'+kind+'"] [data-crop-'+which+']').evaluate((c,[x,y])=>[c.width,c.height,...c.getContext('2d').getImageData(Math.min(c.width-1,Math.floor(c.width*x)),Math.min(c.height-1,Math.floor(c.height*y)),1,1).data],[x,y]);}
async function pixels(page,points){return page.locator('#output-preview').evaluate(async(img,points)=>{await img.decode();const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const x=c.getContext('2d');x.drawImage(img,0,0);return [c.width,c.height,...points.map(([a,b])=>[...x.getImageData(a,b,1,1).data])]},points);}
for(const width of [320,390,1440])test('crop preview, optional trim, exact output and privacy '+width,async({page})=>{
 await page.setViewportSize({width,height:900});const network=[];page.on('request',r=>{if(r.method()!=='GET'||!r.url().startsWith('http://127.0.0.1:4321')&&!r.url().startsWith('blob:')&&!r.url().startsWith('data:'))network.push(r.url())});
 await page.goto('/tools/join-photo-signature/');const [photo,signature,narrow]=await fixtures(page);
 await page.evaluate(()=>{const create=window.createImageBitmap,close=ImageBitmap.prototype.close,tracked=new WeakSet();window.__previewBitmapCounts={active:0,max:0};window.createImageBitmap=async(...args)=>{const bitmap=await create(...args);tracked.add(bitmap);window.__previewBitmapCounts.active++;window.__previewBitmapCounts.max=Math.max(window.__previewBitmapCounts.max,window.__previewBitmapCounts.active);return bitmap};ImageBitmap.prototype.close=function(){if(tracked.has(this)){tracked.delete(this);window.__previewBitmapCounts.active--;}return close.call(this)}});
 await page.locator('#file-input').setInputFiles(photo);await page.locator('#signature-input').setInputFiles(signature);
 await expect(page.locator('[data-crop="photo"]')).toBeVisible();await expect(page.locator('[data-crop="signature"]')).toBeVisible();
 await expect(page.locator('#photo-crop-mode')).toHaveValue('contain');
 await page.locator('#img-width').fill('240');await page.locator('#img-height').fill('320');await page.locator('#format').selectOption('image/png');await page.locator('#max-kb').fill('20');
 expect(await page.evaluate(()=>window.__previewBitmapCounts)).toEqual({active:0,max:1});
 expect(await previewPixel(page,'photo','preview',.05,.05)).toEqual([190,190,255,255,255,255]);
 await page.locator('#img-height').fill('0');await expect(page.locator('[data-crop="photo"] [data-crop-status]')).toContainText('valid output dimensions');expect(await previewPixel(page,'photo','source',0,0)).toEqual([1,1,0,0,0,0]);await page.locator('#img-height').fill('320');
 await page.locator('#run-tool').click();await expect(page.locator('#tool-output')).toBeVisible();
 expect(await pixels(page,[[10,10],[120,120]])).toEqual([240,320,[255,255,255,255],[228,34,34,255]]);
 await page.locator('#photo-crop-mode').selectOption('crop');
 for(const side of ['left','right','top','bottom'])await setEdge(page,'#photo-crop-'+side,20);
 // Keyboard interaction moves an edge, then back to the exact visible value.
 await page.locator('#photo-crop-left').focus();await page.keyboard.press('ArrowRight');await expect(page.locator('#photo-crop-left')).toHaveValue('21');await page.keyboard.press('ArrowLeft');await expect(page.locator('#photo-crop-left')).toHaveValue('20');
 await expect(page.locator('[data-crop="photo"] [data-crop-status]')).toContainText('outlined area');await expect(page.locator('#tool-output')).toBeHidden();
 expect(await previewPixel(page,'photo','preview',.05,.05)).toEqual([190,190,228,34,34,255]);
 const originalOutside=await previewPixel(page,'photo','source',.05,.05);expect(originalOutside[2]).toBeLessThan(200);
 await page.locator('[data-trim-suggest]').click();await expect(page.locator('[data-trim-apply]')).toBeVisible();
 await expect(page.locator('#signature-crop-mode')).toHaveValue('contain'); // suggestion alone has not cropped
 await page.locator('[data-trim-apply]').click();await expect(page.locator('#signature-crop-mode')).toHaveValue('crop');
 await page.locator('#signature-crop-mode').selectOption('fill');
 expect(await previewPixel(page,'signature','preview',.5,.5)).toEqual([240,80,34,85,221,255]);
 await page.locator('#run-tool').click();await expect(page.locator('#tool-output')).toBeVisible();
 expect(await pixels(page,[[10,10],[120,120],[120,280]])).toEqual([240,320,[228,34,34,255],[228,34,34,255],[34,85,221,255]]);
 const event=page.waitForEvent('download');await page.locator('#download-output').click();const file=await event;expect((await fs.readFile(await file.path())).length).toBeLessThanOrEqual(20000);
 await page.locator('#file-input').setInputFiles(narrow);await expect(page.locator('#photo-crop-mode')).toHaveValue('contain');await expect(page.locator('[data-crop="photo"]')).toBeVisible();
 await page.locator('#join-background').selectOption('transparent');await page.locator('#run-tool').click();await expect(page.locator('#tool-output')).toBeVisible();expect(await pixels(page,[[1,100],[120,100]])).toEqual([240,320,[0,0,0,0],[228,34,34,255]]);
 await page.locator('#format').selectOption('image/jpeg');await expect(page.locator('#join-background')).toHaveValue('white');await page.locator('#run-tool').click();await expect(page.locator('#tool-output')).toBeVisible();const jpeg=await pixels(page,[[1,100]]);expect(jpeg[2].every(n=>n>=245)).toBe(true);
 await page.locator('#reset-tool').click();await expect(page.locator('[data-crop="photo"]')).toBeHidden();await expect(page.locator('[data-crop="signature"]')).toBeHidden();await expect(page.locator('#tool-output')).toBeHidden();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);expect(network).toEqual([]);
});
test('clear and navigation discard async previews and in-flight composition',async({page})=>{
 await page.goto('/tools/join-photo-signature/');const [photo,signature]=await fixtures(page);
 await page.evaluate(()=>{const original=window.createImageBitmap;window.createImageBitmap=async(...args)=>{await new Promise(r=>setTimeout(r,400));return original(...args)}});
 await page.locator('#file-input').setInputFiles(photo);await page.locator('#reset-tool').click();await page.waitForTimeout(600);
 await expect(page.locator('[data-crop="photo"]')).toBeHidden();await expect(page.locator('#file-input')).toHaveValue('');
 await page.locator('#file-input').setInputFiles(photo);await page.locator('#signature-input').setInputFiles(signature);await expect(page.locator('[data-crop="signature"]')).toBeVisible();
 await page.locator('#run-tool').click();await expect(page.locator('#tool-status')).toContainText('Processing');await page.locator('#reset-tool').click();
 await page.waitForTimeout(600);await expect(page.locator('#tool-output')).toBeHidden();await expect(page.locator('[data-crop="signature"]')).toBeHidden();await expect(page.locator('#run-tool')).toBeEnabled();
 await page.goto('/tools/');await page.goBack();await expect(page.locator('#file-input')).toHaveValue('');await expect(page.locator('[data-crop="photo"]')).toBeHidden();
});
