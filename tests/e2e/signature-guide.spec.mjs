import { test, expect } from '@playwright/test';
import fs from 'node:fs/promises';

for (const width of [320,390,1440]) {
 test('signature form guidance and actual measured local output '+width,async({page})=>{
  await page.setViewportSize({width,height:900});
  const external=[],posts=[];
  page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4321')&&!r.url().startsWith('blob:')&&!r.url().startsWith('data:'))external.push(r.url());if(r.method()!=='GET')posts.push(r.method())});
  await page.goto('/tools/signature/');
  await expect(page).toHaveTitle('Free Signature Size Helper | SarkarPe');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://sarkarpe.com/tools/signature/');
  const guide=page.getByRole('article',{name:'How to resize a signature in KB for an exam or government form'});
  await expect(guide).toContainText('SSC CGL 2026: live photo and signature are different steps');
  await expect(guide).toContainText('6 cm wide by 2 cm high');
  await expect(guide).toContainText('4 cm by 2 cm');
  await expect(guide).toContainText('not a claim about the 2027 exam');
  await expect(guide).toContainText('10,000 and 20,000 bytes');
  await expect(guide.getByRole('link',{name:'Staff Selection Commission'})).toHaveAttribute('href','https://ssc.gov.in/home/notice-board');
  await expect(page.locator('#img-width')).toHaveValue('140');
  await expect(page.locator('#img-height')).toHaveValue('60');
  await expect(page.locator('#max-kb')).toHaveValue('20');
  const sample=await page.evaluate(()=>{let c=document.createElement('canvas');c.width=350;c.height=100;let ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,350,100);ctx.strokeStyle='black';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(20,65);ctx.lineTo(100,25);ctx.lineTo(160,70);ctx.lineTo(260,30);ctx.stroke();return c.toDataURL('image/png').split(',')[1]});
  await page.locator('#file-input').setInputFiles({name:'synthetic-mark.png',mimeType:'image/png',buffer:Buffer.from(sample,'base64')});
  await page.locator('#img-width').fill('472');await page.locator('#img-height').fill('236');
  await page.locator('#max-kb').fill('20');await page.locator('#format').selectOption('image/jpeg');
  await page.locator('#run-tool').click();
  await expect(page.locator('#tool-output')).toBeVisible();
  await expect(page.locator('#output-details')).toContainText('472 × 236 px');
  const dimensions=await page.locator('#output-preview').evaluate(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight]});
  expect(dimensions).toEqual([472,236]);
  const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#download-output').click()]);
  const bytes=await fs.readFile(await download.path());expect(bytes.length).toBeLessThanOrEqual(20000);
  expect([...bytes.subarray(0,2)]).toEqual([255,216]);
  await expect(page.locator('#output-details')).toContainText('('+bytes.length+' bytes)');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await page.locator('#reset-tool').click();await expect(page.locator('#tool-output')).toBeHidden();
  expect(posts).toEqual([]);expect(external).toEqual([]);
  await page.goto('/hi/tools/');
  const hi=page.getByRole('article',{name:'सरकारी फॉर्म के लिए हस्ताक्षर का आकार'});
  await expect(hi).toContainText('यह 2027 या हर SSC परीक्षा का नियम नहीं है।');
  await expect(hi.getByRole('link')).toHaveAttribute('href','/tools/signature/');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 });
}
