import {test,expect} from '@playwright/test';
import {PDFDocument,PDFName,PDFString,StandardFonts,PDFArray,degrees,rgb} from 'pdf-lib';
import {readFile} from 'node:fs/promises';

async function sample(widths,rotation=0){
 const doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica);
 for(const width of widths){const p=doc.addPage([width,300]);p.setRotation(degrees(rotation));p.drawText('Synthetic sample '+width,{font,size:12,x:20,y:30})}
 return doc;
}
const input=async(doc,name)=>({name,mimeType:'application/pdf',buffer:Buffer.from(await doc.save({useObjectStreams:true}))});
const stream=(doc,i)=>{const v=doc.getPage(i).node.Contents();return (v instanceof PDFArray?v.asArray():[v]).map(ref=>Buffer.from(doc.context.lookup(ref).getContents()).toString('hex'))}
for(const width of [320,390,1440])test('organizer edits actual local multi-file PDF at '+width,async({page})=>{
 await page.setViewportSize({width,height:900});const foreign=[];
 page.on('request',r=>{const u=new URL(r.url());if(!['blob:','data:'].includes(u.protocol)&&(u.origin!=='http://127.0.0.1:4321'||r.method()!=='GET'))foreign.push(r.method()+' '+u.origin)});
 await page.goto('/tools/organize-pdf/');const a=await sample([210,220]),b=await sample([320],90);
 await page.locator('#organizer-files').setInputFiles([await input(a,'a.pdf'),await input(b,'b.pdf')]);
 await expect(page.locator('#organizer-pages li')).toHaveCount(3,{timeout:30000});
 await expect(page.locator('#organizer-count')).toContainText('3 of 3');
 const row=(id)=>page.locator('[data-page-id="'+id+'"]');
 // Keyboard and mouse provide the exact same deterministic ordering.
 const up=row('1:0').getByRole('button',{name:'Move output page 3 up'});await up.focus();await page.keyboard.press('Enter');
 await row('1:0').getByRole('button',{name:'Move output page 2 up'}).click();
 await row('1:0').getByRole('button',{name:'Rotate output page 1 clockwise'}).click();
 await row('0:0').getByRole('button',{name:'Remove output page 2'}).click();
 await expect(page.locator('#organizer-count')).toContainText('2 of 3');
 await page.locator('#organizer-export').click();await expect(page.locator('#organizer-output')).toBeVisible({timeout:30000});
 const pending=page.waitForEvent('download');await page.locator('#organizer-download').click();
 const doc=await PDFDocument.load(await readFile(await (await pending).path()));
 expect(doc.getPages().map(p=>[p.getWidth(),p.getRotation().angle])).toEqual([[320,180],[220,0]]);
 expect([stream(doc,0),stream(doc,1)]).toEqual([stream(b,0),stream(a,1)]);
 await page.locator('#organizer-restore').click();await expect(page.locator('#organizer-output')).toBeHidden();await expect(page.locator('#organizer-pages li')).toHaveCount(3);
 await page.locator('#organizer-rotate-all').click();await expect(row('0:0')).toContainText('90°');await expect(row('1:0')).toContainText('180°');
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
 await expect(page.locator('#organizer-files')).toHaveValue('');await expect(page.locator('#organizer-download')).not.toHaveAttribute('href',/.+/);await expect(page.locator('#organizer-pages li')).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);expect(foreign).toEqual([]);
});
test('rejects special PDFs and terminates delayed local work',async({page})=>{
 await page.goto('/tools/organize-pdf/');
 const bad=await sample([300]);bad.catalog.set(PDFName.of('OpenAction'),bad.context.register(bad.context.obj({S:PDFName.of('JavaScript'),JS:PDFString.of('void 0')})));
 await page.locator('#organizer-files').setInputFiles(await input(bad,'special.pdf'));await expect(page.locator('#organizer-status')).toContainText(/ordinary unsigned|damaged, encrypted or unsupported/,{timeout:30000});
 await expect(page.locator('#organizer-export')).toBeDisabled();
 const good=await input(await sample([210,220]),'valid.pdf');await page.locator('#organizer-files').setInputFiles(good);await expect(page.locator('#organizer-pages li')).toHaveCount(2);
 await page.evaluate(()=>{const Original=window.Worker;window.__organizerTerminated=false;window.Worker=class extends Original{postMessage(...args){setTimeout(()=>{if(!this.__stopped)super.postMessage(...args)},800)}terminate(){this.__stopped=true;window.__organizerTerminated=true;return super.terminate()}}});
 await page.locator('#organizer-export').click();await expect(page.locator('#organizer-status')).toContainText('Preparing');
 await page.locator('#organizer-clear').click();expect(await page.evaluate(()=>window.__organizerTerminated)).toBe(true);
 await page.waitForTimeout(950);await expect(page.locator('#organizer-download')).not.toHaveAttribute('href',/.+/);await expect(page.locator('#organizer-files')).toHaveValue('');
});

for(const width of [320,390,1440])test('single local visual page preview renders real pixels, reflects rotation and clears at '+width,async({page})=>{
 await page.setViewportSize({width,height:900});const foreign=[];
 page.on('request',r=>{const u=new URL(r.url());if(!['blob:','data:'].includes(u.protocol)&&(u.origin!=='http://127.0.0.1:4321'||r.method()!=='GET'))foreign.push(r.method()+' '+u.origin)});
 await page.goto('/tools/organize-pdf/');
 const doc=await PDFDocument.create(),p=doc.addPage([200,300]);
 p.drawRectangle({x:20,y:20,width:80,height:70,color:rgb(1,0,0)});
 const raw=await input(doc,'preview.pdf');
 await page.locator('#organizer-files').setInputFiles(raw);
 const row=page.locator('[data-page-id="0:0"]'),panel=page.locator('#organizer-preview'),canvas=panel.locator('canvas');
 await expect(row).toBeVisible({timeout:30000});
 await row.getByRole('button',{name:'Preview output page 1'}).click();
 await expect(canvas).toBeVisible({timeout:30000});await expect(panel.getByText(/preview ready/)).toBeVisible();
 const inspect=()=>canvas.evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let red=0;for(let i=0;i<d.length;i+=4)if(d[i]>220&&d[i+1]<30&&d[i+2]<30)red++;return {w:c.width,h:c.height,red};});
 const first=await inspect();expect(first.w).toBeLessThan(first.h);expect(first.h).toBeLessThanOrEqual(768);expect(first.red).toBeGreaterThan(1000);
 await panel.getByRole('button',{name:'Close preview'}).click();
 await expect(panel).toBeHidden();await expect(canvas).toHaveCount(0);await expect(row.getByRole('button',{name:'Preview output page 1'})).toBeFocused();
 await row.getByRole('button',{name:'Rotate output page 1 clockwise'}).click();await row.getByRole('button',{name:'Preview output page 1'}).click();
 await expect(canvas).toBeVisible({timeout:30000});const rotated=await inspect();expect(rotated.w).toBe(first.h);expect(rotated.h).toBe(first.w);expect(rotated.red).toBeGreaterThan(1000);
 await expect(panel.getByText(/90°/)).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.locator('#organizer-restore').click();await expect(panel).toBeHidden();await expect(canvas).toHaveCount(0);
 await row.getByRole('button',{name:'Preview output page 1'}).click();await expect(canvas).toBeVisible({timeout:30000});
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
 await expect(panel).toBeHidden();await expect(canvas).toHaveCount(0);await expect(page.locator('#organizer-files')).toHaveValue('');
 expect(foreign).toEqual([]);
});
test('closing a pending visual preview terminates the local worker and prevents late display',async({page})=>{
 await page.goto('/tools/organize-pdf/');
 await page.locator('#organizer-files').setInputFiles(await input(await sample([210,220]),'valid.pdf'));
 await expect(page.locator('#organizer-pages li')).toHaveCount(2,{timeout:30000});
 await page.evaluate(()=>{const Original=window.Worker;window.__previewStarted=false;window.__previewTerminated=false;window.Worker=class extends Original{constructor(...args){super(...args);window.__previewStarted=true}postMessage(...args){setTimeout(()=>{if(!this.__stopped)super.postMessage(...args)},800)}terminate(){this.__stopped=true;window.__previewTerminated=true;return super.terminate()}}});
 await page.getByRole('button',{name:'Preview output page 1'}).click();
 await expect.poll(()=>page.evaluate(()=>window.__previewStarted)).toBe(true);
 await page.getByRole('button',{name:'Close preview'}).click();
 await expect.poll(()=>page.evaluate(()=>window.__previewTerminated)).toBe(true);
 await expect(page.locator('#organizer-preview')).toBeHidden();await expect(page.locator('#organizer-preview canvas')).toHaveCount(0);
 await page.waitForTimeout(900);await expect(page.locator('#organizer-preview canvas')).toHaveCount(0);
 await expect(page.locator('#organizer-export')).toBeEnabled();
});
