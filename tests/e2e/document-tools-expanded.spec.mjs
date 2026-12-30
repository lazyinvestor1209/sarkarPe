import {test,expect} from '@playwright/test';
import {PDFDocument,PDFName,PDFString,StandardFonts,PDFArray} from 'pdf-lib';
import {readFile} from 'node:fs/promises';

async function specimen(){
 const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica);
 for(let i=0;i<35;i++){
  const page=pdf.addPage([420,595]);
  page.drawText('Independent test document page '+(i+1),{x:20,y:500,size:13,font});
 }
 return pdf.save({useObjectStreams:false});
}
const asFile=(buffer,name,mimeType)=>({name,mimeType,buffer:Buffer.from(buffer)});
async function downloaded(page){
 const event=page.waitForEvent('download');
 await page.locator('#download-output').click();
 return readFile(await (await event).path());
}
function contentStreams(pdf){
 return pdf.getPages().map(page=>{
  const c=page.node.Contents();
  const refs=c instanceof PDFArray?c.asArray():[c];
  return refs.map(ref=>Buffer.from(pdf.context.lookup(ref).getContents()).toString('base64'));
 });
}
async function checkPrivate(page){
 const external=[];
 page.on('request',req=>{const u=new URL(req.url());if(!['blob:','data:'].includes(u.protocol)&&(u.origin!=='http://127.0.0.1:4321'||req.method()!=='GET'))external.push(req.method()+' '+u.origin)});
 return external;
}
for(const width of [390,1440]){
 test('structural PDF compression saves actual smaller PDF, rejects unsafe and impossible targets '+width,async({page})=>{
  await page.setViewportSize({width,height:900});const external=await checkPrivate(page);
  const bytes=await specimen(),source=await PDFDocument.load(bytes,{updateMetadata:false}),comp=await source.save({useObjectStreams:true,addDefaultPage:false,updateFieldAppearances:false});
  const kb=Math.ceil(comp.length/1000)+1;expect(kb*1000).toBeLessThan(bytes.length);
  await page.goto('/tools/compress-pdf/');
  await expect(page.getByRole('heading',{name:'Free PDF Compressor to KB'})).toBeVisible();
  await page.locator('#file-input').setInputFiles(asFile(bytes,'test.pdf','application/pdf'));
  await page.locator('#max-kb').fill(String(kb));await page.locator('#run-tool').click();
  await expect(page.locator('#tool-output')).toBeVisible({timeout:30000});
  const output=await downloaded(page),parsed=await PDFDocument.load(output);
  expect(output.length).toBeLessThanOrEqual(kb*1000);
  expect(output.length).toBeLessThan(bytes.length);
  expect(parsed.getPageCount()).toBe(35);
  expect(contentStreams(parsed)).toEqual(contentStreams(await PDFDocument.load(bytes)));
  // Already-small output is byte-for-byte identical to the input, not rewritten.
  await page.locator('#max-kb').fill('30000');await page.locator('#run-tool').click();
  await expect(page.locator('#tool-output')).toBeVisible({timeout:30000});
  expect(await downloaded(page)).toEqual(Buffer.from(bytes));
  await page.locator('#max-kb').fill('1');await page.locator('#run-tool').click();
  await expect(page.locator('#tool-status')).toContainText('cannot reach that size',{timeout:30000});
  await expect(page.locator('#tool-output')).toBeHidden();
  const protectedPdf=await PDFDocument.load(bytes),sig=protectedPdf.context.obj({Type:PDFName.of('Sig'),ByteRange:[0,100,200,300]});
  protectedPdf.catalog.set(PDFName.of('Perms'),protectedPdf.context.register(sig));
  const protectedBytes=await protectedPdf.save({useObjectStreams:true});
  await page.locator('#file-input').setInputFiles(asFile(protectedBytes,'signed-synthetic.pdf','application/pdf'));
  await page.locator('#max-kb').fill('30000');await page.locator('#run-tool').click();
  await expect(page.locator('#tool-status')).toContainText('signature, form, interactive or protection',{timeout:30000});
  await expect(page.locator('#tool-output')).toBeHidden();
  // Interactive actions and annotations may exist without an AcroForm.
  // Test parsed object-stream metadata as well as form and encryption refusal.
  for(const kind of ['opening-script','annotation','form','encryption-marker']){
   const sample=await PDFDocument.load(bytes,{updateMetadata:false});
   if(kind==='opening-script'){
    const action=sample.context.obj({Type:PDFName.of('Action'),S:PDFName.of('JavaScript'),JS:PDFString.of('void 0')});
    sample.catalog.set(PDFName.of('OpenAction'),sample.context.register(action));
   }else if(kind==='annotation'){
    const link=sample.context.obj({Type:PDFName.of('Annot'),Subtype:PDFName.of('Link'),Rect:[10,10,40,30],A:{S:PDFName.of('URI'),URI:PDFString.of('https://example.invalid/')}});
    sample.getPage(0).node.set(PDFName.of('Annots'),sample.context.obj([sample.context.register(link)]));
   }else if(kind==='form'){
    const form=sample.getForm(),field=form.createTextField('fixture');field.setText('synthetic only');field.addToPage(sample.getPage(0),{x:10,y:10,width:100,height:20});
   }else{sample.context.trailerInfo.Encrypt=sample.context.register(sample.context.obj({Filter:PDFName.of('Standard')}))}
   const rejected=await sample.save({useObjectStreams:true});
   await page.locator('#file-input').setInputFiles(asFile(rejected,kind+'.pdf','application/pdf'));
   await page.locator('#max-kb').fill('30000');await page.locator('#run-tool').click();
   await expect(page.locator('#tool-status')).toContainText(kind==='encryption-marker'?/encrypted|protection/:/signature, form, interactive or protection/,{timeout:30000});
   await expect(page.locator('#tool-output')).toBeHidden();
  }
  // Clear aborts a real pending worker locally and makes the form usable again.
  await page.evaluate(()=>{const Original=window.Worker;window.__compressionTerminated=false;window.Worker=class extends Original{postMessage(...args){setTimeout(()=>{if(!this.__stopped)super.postMessage(...args)},700)}terminate(){this.__stopped=true;window.__compressionTerminated=true;return super.terminate()}}});
  await page.locator('#file-input').setInputFiles(asFile(bytes,'test.pdf','application/pdf'));
  await page.locator('#run-tool').click();await expect(page.locator('#tool-status')).toContainText('Processing');
  await page.locator('#reset-tool').click();expect(await page.evaluate(()=>window.__compressionTerminated)).toBe(true);
  await expect(page.locator('#file-input')).toHaveValue('');
  await expect(page.locator('#tool-output')).toBeHidden();
  await expect(page.locator('#run-tool')).toBeEnabled();
  await page.goto('/tools/');await page.goBack();
  await expect(page.locator('#file-input')).toHaveValue('');
  await expect(page.locator('#tool-output')).toBeHidden();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  expect(external).toEqual([]);
 });
 test('join photo and signature with exact dimensions and placement '+width,async({page})=>{
  await page.setViewportSize({width,height:900});const external=await checkPrivate(page);
  await page.goto('/tools/join-photo-signature/');
  const pictures=await page.evaluate(()=>{
   const picture=(w,h,color)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,w,h);return c.toDataURL('image/png').split(',')[1]};
   return [picture(60,80,'#e42222'),picture(160,40,'#2255dd')];
  });
  await page.locator('#file-input').setInputFiles(asFile(Buffer.from(pictures[0],'base64'),'photo.png','image/png'));
  await page.locator('#signature-input').setInputFiles(asFile(Buffer.from(pictures[1],'base64'),'signature.png','image/png'));
  await page.locator('#img-width').fill('200');await page.locator('#img-height').fill('300');
  await page.locator('#format').selectOption('image/png');await page.locator('#max-kb').fill('20');
  await page.locator('#run-tool').click();await expect(page.locator('#tool-output')).toBeVisible();
  const dimensions=await page.locator('#output-preview').evaluate(async img=>{
   await img.decode();const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);return [c.width,c.height,[...ctx.getImageData(100,100,1,1).data],[...ctx.getImageData(100,260,1,1).data]];
  });expect(dimensions).toEqual([200,300,[228,34,34,255],[34,85,221,255]]);
  expect((await downloaded(page)).length).toBeLessThanOrEqual(20000);
  await page.locator('#reset-tool').click();await expect(page.locator('#file-input')).toHaveValue('');await expect(page.locator('#signature-input')).toHaveValue('');
  await expect(page.locator('#tool-output')).toBeHidden();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  expect(external).toEqual([]);
 });
}
