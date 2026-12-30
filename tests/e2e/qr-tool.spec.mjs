import {test,expect} from '@playwright/test';
import jsQR from 'jsqr';
import {readFile} from 'node:fs/promises';
async function readPng(page){
 const event=page.waitForEvent('download');await page.locator('#qr-download').click();
 const bytes=await readFile(await (await event).path());
 expect(bytes.subarray(0,8)).toEqual(Buffer.from([137,80,78,71,13,10,26,10]));
 const image=await page.evaluate(async data=>{
  const blob=new Blob([Uint8Array.from(atob(data),v=>v.charCodeAt(0))],{type:'image/png'});
  const bitmap=await createImageBitmap(blob),canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
  const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);bitmap.close();const result=ctx.getImageData(0,0,canvas.width,canvas.height);
  const pixels=[];for(let i=0;i<result.data.length;i+=16384)pixels.push(String.fromCharCode(...result.data.subarray(i,i+16384)));
  return {width:result.width,height:result.height,rgba:btoa(pixels.join(''))};
 },bytes.toString('base64'));
 const rgba=new Uint8ClampedArray(Buffer.from(image.rgba,'base64'));
 expect(image.width).toBe(image.height);
 // Four complete white modules, 8 px each, are encoded in the actual PNG.
 let quiet=true;
 for(let y=0;y<image.height;y++)for(let x=0;x<image.width;x++)if(x<32||y<32||x>=image.width-32||y>=image.height-32){const at=(y*image.width+x)*4;quiet&&=rgba[at]===255&&rgba[at+1]===255&&rgba[at+2]===255&&rgba[at+3]===255;}
 expect(quiet).toBe(true);
 const decoded=jsQR(rgba,image.width,image.height,{inversionAttempts:'dontInvert'});
 expect(decoded).not.toBeNull();return decoded.data;
}
for(const width of [320,390,1440]){
 test('QR PNG independently decodes actual URL and Unicode text; no upload '+width,async({page})=>{
  test.setTimeout(60000);
  await page.setViewportSize({width,height:900});const external=[],unsafe=[];
  page.on('request',req=>{const u=new URL(req.url());if(!['blob:','data:'].includes(u.protocol)&&(u.origin!=='http://127.0.0.1:4321'||req.method()!=='GET'))external.push(req.url());if(req.url().includes('private-fixture')||req.url().includes('example.invalid'))unsafe.push(req.url());});
  await page.goto('/tools/qr-code-generator/');
  await expect(page.getByRole('heading',{name:'Free QR Code Generator',exact:true})).toBeVisible();
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,follow');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://sarkarpe.com/tools/qr-code-generator/');
  await expect(page.locator('#qr-generate')).toBeEnabled();
  const url='https://example.invalid/private-fixture?a=1#test';
  await page.getByLabel('Website URL',{exact:true}).fill(url);
  await page.locator('#qr-generate').focus();await page.keyboard.press('Enter');
  await expect(page.locator('#qr-output')).toBeVisible();
  expect(await readPng(page)).toBe(url);
  await expect(page.locator('#qr-encoded')).toHaveText('QR encodes: '+url);
  for(const [input,expected,added] of [
   ['justmockai.com','https://justmockai.com/',true],['www.justmockai.com','https://www.justmockai.com/',true],
   ['https://justmockai.com','https://justmockai.com/',false],['http://justmockai.com','http://justmockai.com/',false],
   ['  EXAMPLE.INVALID/path?q=x#frag  ','https://example.invalid/path?q=x#frag',true],
   ['HTTPS://BÜCHER.example/café?x=1#test','https://xn--bcher-kva.example/caf%C3%A9?x=1#test',false]
  ]){
   await page.locator('#qr-value').fill(input);await expect(page.locator('#qr-encoded')).toBeHidden();
   await page.locator('#qr-generate').click();await expect(page.locator('#qr-output')).toBeVisible();
   await expect(page.locator('#qr-encoded')).toHaveText((added?'HTTPS was added. QR encodes: ':'QR encodes: ')+expected);
   expect(await readPng(page)).toBe(expected);
  }
  await page.locator('#qr-kind').selectOption('text');
  await expect(page.locator('#qr-output')).toBeHidden();
  const unicode='Hello नमस्ते — café ✓';
  await page.getByLabel('Plain text',{exact:true}).fill(unicode);await page.locator('#qr-generate').click();
  await expect(page.locator('#qr-output')).toBeVisible();
  expect(await readPng(page)).toBe(unicode);
  await expect(page.locator('#qr-encoded')).toBeHidden();
  await page.getByLabel('Plain text',{exact:true}).fill('é'.repeat(251));await page.locator('#qr-generate').click();
  await expect(page.locator('#qr-status')).toContainText('500 UTF-8 bytes');
  await expect(page.locator('#qr-output')).toBeHidden();
  await page.locator('#qr-kind').selectOption('url');
  for(const value of ['javascript:alert(1)','data:text/plain,hello','file:///tmp/a','ftp://example.invalid','https://test:password@example.invalid/','//example.invalid','/relative/path','relative/path','https:/example.invalid','https:///example.invalid','https://example.invalid:','https://example.invalid\\\\path','https://%65xample.invalid','https://127.1','https://example.invalid/bad%ZZ','example.invalid /path','https://-bad.example','https://example..invalid']){
   await page.getByLabel('Website URL',{exact:true}).fill(value);await page.locator('#qr-generate').click();
   await expect(page.locator('#qr-status')).toHaveClass(/error/);await expect(page.locator('#qr-output')).toBeHidden();
  }
  await page.getByLabel('Website URL',{exact:true}).fill(url);
  await page.evaluate(()=>{const original=HTMLCanvasElement.prototype.toBlob;HTMLCanvasElement.prototype.toBlob=function(cb,...args){return original.call(this,blob=>setTimeout(()=>cb(blob),700),...args)}});
  await page.locator('#qr-generate').click();await expect(page.locator('#qr-status')).toContainText('Generating');
  await page.getByRole('button',{name:'Clear',exact:true}).click();await expect(page.locator('#qr-value')).toHaveValue('');
  await page.waitForTimeout(1000);await expect(page.locator('#qr-output')).toBeHidden();await expect(page.locator('#qr-encoded')).toBeEmpty();await expect(page.locator('#qr-download')).not.toHaveAttribute('href',/.+/);
  await page.locator('#qr-value').fill(url);await page.locator('#qr-generate').click();
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
  await expect(page.locator('#qr-value')).toHaveValue('');await page.waitForTimeout(1000);await expect(page.locator('#qr-output')).toBeHidden();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  expect(await page.evaluate(()=>[Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])),sessionStorage.length])).toEqual([{'sarkarpe-language-v1':'en'},0]);
  expect(external).toEqual([]);expect(unsafe).toEqual([]);
 });
}
