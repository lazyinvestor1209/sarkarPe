import {test,expect} from '@playwright/test';
import {PDFDocument,PDFName,PDFString,StandardFonts,setTextRenderingMode,TextRenderingMode} from 'pdf-lib';
import fs from 'node:fs/promises';
async function fixture({blank=false,script=false,annot=false,form=false,hidden=false,encrypt=false,layer=false}={}){
 const doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica);
 const first=doc.addPage([400,600]);
 if(hidden)first.pushOperators(setTextRenderingMode(TextRenderingMode.Invisible));
 if(!blank)first.drawText('First page: A & B < C',{font,size:13,x:30,y:520});
 if(hidden)first.pushOperators(setTextRenderingMode(TextRenderingMode.Fill));
 const second=doc.addPage([400,600]);second.drawText('Second page: editable words',{font,size:14,x:30,y:520});
 if(script)doc.catalog.set(PDFName.of('OpenAction'),doc.context.register(doc.context.obj({Type:PDFName.of('Action'),S:PDFName.of('JavaScript'),JS:PDFString.of('void 0')})));
 if(annot)first.node.set(PDFName.of('Annots'),doc.context.obj([doc.context.register(doc.context.obj({Type:PDFName.of('Annot'),Subtype:PDFName.of('Redact'),Rect:[30,500,180,540]}))]));
 if(form)doc.getForm().createTextField('synthetic').addToPage(first,{x:30,y:300,width:100,height:20});
 if(layer){const group=doc.context.register(doc.context.obj({Type:PDFName.of('OCG'),Name:PDFString.of('synthetic-layer')}));doc.catalog.set(PDFName.of('OCProperties'),doc.context.register(doc.context.obj({OCGs:[group],D:{Name:PDFString.of('synthetic-default'),Order:[],ON:[group]}})));}
 if(encrypt)doc.context.trailerInfo.Encrypt=doc.context.register(doc.context.obj({Filter:PDFName.of('Standard')}));
 return Buffer.from(await doc.save({useObjectStreams:true}));
}
const select=(page,bytes)=>page.locator('#file-input').setInputFiles({name:'example.pdf',mimeType:'application/pdf',buffer:bytes});
function unpackDocx(bytes){
 const parts={};let pos=0,central=0;
 while(pos+4<=bytes.length&&bytes.readUInt32LE(pos)===0x04034b50){
  expect(bytes.readUInt16LE(pos+8)).toBe(0);const size=bytes.readUInt32LE(pos+18),len=bytes.readUInt16LE(pos+26),extra=bytes.readUInt16LE(pos+28);
  const name=bytes.subarray(pos+30,pos+30+len).toString('utf8'),start=pos+30+len+extra;
  parts[name]=bytes.subarray(start,start+size).toString('utf8');pos=start+size;
 }
 central=pos;expect(bytes.readUInt32LE(central)).toBe(0x02014b50);
 const end=bytes.length-22;expect(bytes.readUInt32LE(end)).toBe(0x06054b50);
 expect(bytes.readUInt16LE(end+10)).toBe(Object.keys(parts).length);expect(bytes.readUInt32LE(end+16)).toBe(central);
 return parts;
}
const monitor=(page)=>{const external=[],posts=[];page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4321')&&!r.url().startsWith('blob:')&&!r.url().startsWith('data:'))external.push(r.url());if(r.method()!=='GET')posts.push(r.method())});return {external,posts};};
async function download(page){const event=page.waitForEvent('download');await page.locator('#download-output').click();const file=await event;expect(file.suggestedFilename()).toMatch(/\.docx$/);return fs.readFile(await file.path());}
for(const width of [320,390,1440])test('PDF to Word real edited-text DOCX with explicit download consent '+width,async({page})=>{
 await page.setViewportSize({width,height:900});const requests=monitor(page);
 await page.goto('/tools/');await page.getByRole('link',{name:/PDF to Word Converter/}).click();await expect(page).toHaveURL(/\/tools\/pdf-to-word\/$/);
 await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://sarkarpe.com/tools/pdf-to-word/');
 await expect(page.locator('.intro').first()).toContainText('Do not use redacted or confidential PDFs');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
 await select(page,await fixture());await page.locator('#run-tool').focus();await page.keyboard.press('Enter');
 await expect(page.locator('#output-details')).toContainText('2 source pages',{timeout:30000});
 const full=await page.locator('#extracted-text').inputValue();expect(full).toContain('First page: A & B < C');expect(full).toContain('Second page: editable words');
 expect(await page.locator('#confirm-extracted').isChecked()).toBe(false);
 await expect(page.locator('#download-output')).toBeHidden();await expect(page.locator('#download-output')).not.toHaveAttribute('href',/.+/);
 await page.locator('#confirm-extracted').focus();await page.keyboard.press('Space');
 await expect(page.getByRole('link',{name:'Download Word DOCX'})).toBeVisible();await expect(page.locator('#download-output')).toHaveAttribute('href',/^blob:/);
 const parts=unpackDocx(await download(page));expect(Object.keys(parts)).toEqual(['[Content_Types].xml','_rels/.rels','word/document.xml']);
 const xml=parts['word/document.xml'];expect(xml).toContain('First page: A &amp; B &lt; C');expect(xml).toContain('Second page: editable words');expect(xml.match(/<w:br w:type="page"\/>/g)).toHaveLength(1);
 const parsed=await page.evaluate(s=>{const x=new DOMParser().parseFromString(s,'application/xml');return [x.querySelector('parsererror')===null,...Array.from(x.getElementsByTagNameNS('http://schemas.openxmlformats.org/wordprocessingml/2006/main','t')).map(t=>t.textContent)]},xml);
 expect(parsed).toEqual([true,'First page: A & B < C','Second page: editable words']);
 await page.locator('#confirm-extracted').uncheck();await expect(page.locator('#download-output')).toBeHidden();await expect(page.locator('#download-output')).not.toHaveAttribute('href',/.+/);
 await page.locator('#reset-tool').click();await expect(page.locator('#extracted-text')).toHaveValue('');await expect(page.locator('#tool-output')).toBeHidden();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
 expect(requests.external).toEqual([]);expect(requests.posts).toEqual([]);
});
test('refuse missing text, protected/interactive and concealed content without partial DOCX',async({page})=>{
 await page.goto('/tools/pdf-to-word/');const requests=monitor(page);
 for(const [options,message] of [[{blank:true},/no extractable text/],[{script:true},/interactive/i],[{annot:true},/annotated|interactive/i],[{form:true},/form|interactive/i],[{encrypt:true},/encrypted|protected/i],[{hidden:true},/Invisible|clipped/i],[{layer:true},/layered|interactive/i]]){
  await select(page,await fixture(options));await page.locator('#run-tool').click();
  await expect(page.locator('#tool-status')).toContainText(message,{timeout:30000});
  await expect(page.locator('#tool-status')).toHaveClass(/error/);await expect(page.locator('#tool-output')).toBeHidden();await expect(page.locator('#extracted-text')).toHaveValue('');await expect(page.locator('#download-output')).not.toHaveAttribute('href',/.+/);
 }
 expect(requests.external).toEqual([]);expect(requests.posts).toEqual([]);
});
test('PDF to Word cancellation and pagehide clear source, text and pending download',async({page})=>{
 await page.goto('/tools/pdf-to-word/');
 await page.evaluate(()=>{const actual=File.prototype.arrayBuffer;File.prototype.arrayBuffer=async function(){await new Promise(r=>setTimeout(r,700));return actual.call(this)};window.__pdfWordStops=0;const Original=window.Worker;window.Worker=class extends Original{terminate(){window.__pdfWordStops++;return super.terminate()}};});
 const bytes=await fixture();await select(page,bytes);await page.locator('#run-tool').click();await expect(page.locator('#tool-status')).toContainText('Processing');
 await page.locator('#reset-tool').click();await expect(page.locator('#file-input')).toHaveValue('');await page.waitForTimeout(850);await expect(page.locator('#tool-output')).toBeHidden();
 await select(page,bytes);await page.locator('#run-tool').click();await expect(page.locator('#output-details')).toContainText('2 source pages',{timeout:30000});
 await page.locator('#confirm-extracted').check();await expect(page.locator('#download-output')).toHaveAttribute('href',/^blob:/);
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
 await expect(page.locator('#file-input')).toHaveValue('');await expect(page.locator('#extracted-text')).toHaveValue('');await expect(page.locator('#download-output')).not.toHaveAttribute('href',/.+/);
 expect(await page.evaluate(()=>window.__pdfWordStops)).toBeGreaterThan(0);
 await select(page,bytes);await page.locator('#run-tool').click();await expect(page.locator('#output-details')).toContainText('2 source pages',{timeout:30000});
 await expect(page.locator('#confirm-extracted')).not.toBeChecked();await expect(page.locator('#download-output')).toBeHidden();
});