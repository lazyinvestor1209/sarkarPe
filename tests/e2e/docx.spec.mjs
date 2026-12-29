import {test,expect} from '@playwright/test';
import {PDFDocument,PDFName,PDFArray,PDFRawStream,decodePDFRawStream} from 'pdf-lib';
import {deflateRawSync} from 'node:zlib';
import fs from 'node:fs/promises';

// Synthetic standards-compliant OOXML package; stored and raw-deflated entries.
// Independently compute ZIP CRC32 and header offsets; no file from a learner.
function crc32(bytes){let c=0xffffffff;for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;}return (c^0xffffffff)>>>0;}
function zip(parts,{oversize=false,badCrc=false,encrypted=false}={}){
 const locals=[],centrals=[];let offset=0,index=0;
 for(const [name,data] of Object.entries(parts)){
  const n=Buffer.from(name),plain=Buffer.from(data),packed=index++%2?deflateRawSync(plain):plain,method=index%2?0:8;
  const crc=(crc32(plain)+(badCrc&&name==='word/document.xml'?1:0))>>>0;
  const size=oversize&&name==='word/document.xml'?31_000_000:plain.length,flags=encrypted?1:0;
  const l=Buffer.alloc(30);l.writeUInt32LE(0x04034b50);l.writeUInt16LE(20,4);l.writeUInt16LE(flags,6);l.writeUInt16LE(method,8);l.writeUInt32LE(crc,14);l.writeUInt32LE(packed.length,18);l.writeUInt32LE(size,22);l.writeUInt16LE(n.length,26);
  locals.push(l,n,packed);
  const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(flags,8);c.writeUInt16LE(method,10);c.writeUInt32LE(crc,16);c.writeUInt32LE(packed.length,20);c.writeUInt32LE(size,24);c.writeUInt16LE(n.length,28);c.writeUInt32LE(offset,42);centrals.push(c,n);offset+=l.length+n.length+packed.length;
 }
 const central=Buffer.concat(centrals),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50);e.writeUInt16LE(Object.keys(parts).length,8);e.writeUInt16LE(Object.keys(parts).length,10);e.writeUInt32LE(central.length,12);e.writeUInt32LE(offset,16);
 return Buffer.concat([...locals,central,e]);
}
const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main',R='http://schemas.openxmlformats.org/officeDocument/2006/relationships',A='http://schemas.openxmlformats.org/drawingml/2006/main',WP='http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing',PR='http://schemas.openxmlformats.org/package/2006/relationships';
const paragraph=(text)=>'<w:p><w:r><w:t>'+text+'</w:t></w:r></w:p>';
const table='<w:tbl><w:tblPr/><w:tblGrid><w:gridCol/><w:gridCol/></w:tblGrid><w:tr><w:tc>'+paragraph('Alpha')+'</w:tc><w:tc>'+paragraph('Beta')+'</w:tc></w:tr></w:tbl>';
const picture='<w:p><w:r><w:drawing><wp:inline><a:graphic><a:graphicData><a:blip r:embed="rId1"/></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
function parts(body,{image,external=false,macro=false,dtd=false,styles,styleEffects}={}){
 const p={
  '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
  '_rels/.rels':'<Relationships xmlns="'+PR+'"><Relationship Id="rId1" Type="'+R+'/officeDocument" Target="word/document.xml"/></Relationships>',
  'word/document.xml':(dtd?'<!DOCTYPE w:document [<!ENTITY bad "test">]>':'')+'<w:document xmlns:w="'+W+'" xmlns:r="'+R+'" xmlns:a="'+A+'" xmlns:wp="'+WP+'"><w:body>'+body+'<w:sectPr/></w:body></w:document>',
  'word/_rels/document.xml.rels':'<Relationships xmlns="'+PR+'">'+(styles?'<Relationship Id="rStyles" Type="'+R+'/styles" Target="styles.xml"/>':'')+(styleEffects?'<Relationship Id="rEffects" Type="http://schemas.microsoft.com/office/2007/relationships/stylesWithEffects" Target="stylesWithEffects.xml"/>':'')+(image?'<Relationship Id="rId1" Type="'+R+'/image" Target="media/image1.png"/>':'')+(external?'<Relationship Id="rId2" Type="'+R+'/hyperlink" TargetMode="External" Target="https://example.invalid/tracking"/>':'')+'</Relationships>'
 };
 if(styles)p['[Content_Types].xml']=p['[Content_Types].xml'].replace('</Types>','<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>');
 if(styleEffects)p['[Content_Types].xml']=p['[Content_Types].xml'].replace('</Types>','<Override PartName="/word/stylesWithEffects.xml" ContentType="application/vnd.ms-word.stylesWithEffects+xml"/></Types>');
 if(styles)p['word/styles.xml']='<w:styles xmlns:w="'+W+'">'+styles+'</w:styles>';
 if(styleEffects)p['word/stylesWithEffects.xml']='<w:styles xmlns:w="'+W+'">'+styleEffects+'</w:styles>';
 if(image)p['word/media/image1.png']=image;if(macro)p['word/vbaProject.bin']=Buffer.from([1,2,3]);return p;
}
const mime='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
async function select(page,buffer,name='sample.docx'){await page.locator('#file-input').setInputFiles({name,mimeType:mime,buffer});}
async function sampleImage(page){
 return Buffer.from(await page.evaluate(()=>{let c=document.createElement('canvas');c.width=40;c.height=30;let x=c.getContext('2d');x.fillStyle='#123456';x.fillRect(0,0,40,30);return c.toDataURL('image/png').split(',')[1]}),'base64');
}
async function download(page){
 const event=page.waitForEvent('download');await page.locator('#download-output').click();return fs.readFile(await (await event).path());
}
function inspect(doc,page){
 const array=page.node.Contents();
 const objects=array instanceof PDFArray?array.asArray():[array];
 const streams=objects.map(o=>doc.context.lookup(o)).filter(o=>o instanceof PDFRawStream);
 const content=streams.map(o=>Buffer.from(decodePDFRawStream(o).decode()).toString('latin1')).join('\n');
 return {content,text:[...content.matchAll(/<([0-9A-Fa-f]+)>\s*Tj/g)].map(x=>Buffer.from(x[1],'hex').toString('latin1')).join('')};
}
for(const width of [320,390,1440])test('DOCX real A4 output, text/table/image, private preview '+width,async({page})=>{
 await page.setViewportSize({width,height:850});let external=[],posts=[];
 page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4321')&&!r.url().startsWith('blob:')&&!r.url().startsWith('data:'))external.push(r.url());if(r.method()!=='GET')posts.push(r.method());});
 await page.goto('/tools/');
 await page.getByRole('link',{name:/Word to PDF \(DOCX\)/}).click();
 await expect(page).toHaveURL(/\/tools\/word-to-pdf\/$/);
 await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://sarkarpe.com/tools/word-to-pdf/');
 await expect(page.locator('.intro')).toContainText('Hindi');await expect(page.locator('.intro')).toContainText('layout');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
 const sample=zip(parts('<w:p><w:r><w:rPr><w:b/></w:rPr><w:t>First heading</w:t></w:r><w:r><w:t xml:space="preserve"> with text.</w:t></w:r></w:p>'+table+picture+'<w:p><w:r><w:br w:type="page"/></w:r></w:p>'+paragraph('Second page'),{image:await sampleImage(page)}));
 await select(page,sample);await page.locator('#run-tool').focus();await page.keyboard.press('Enter');
 await expect(page.locator('#output-details')).toContainText('2 pages',{timeout:30000});
 const href=await page.locator('#download-output').getAttribute('href');expect(href).toMatch(/^blob:/);
 await expect(page.getByRole('link',{name:'Open PDF preview'})).toHaveAttribute('href',href);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
 const doc=await PDFDocument.load(await download(page));expect(doc.getPageCount()).toBe(2);
 expect(doc.getPage(0).getWidth()).toBeCloseTo(595.28,1);expect(doc.getPage(0).getHeight()).toBeCloseTo(841.89,1);
 const first=inspect(doc,doc.getPage(0)),second=inspect(doc,doc.getPage(1));
 expect(first.text).toContain('First heading with text.');expect(first.text).toContain('Alpha');expect(first.text).toContain('Beta');
 expect(first.content).toMatch(/\/[^\s]+\s+Do/);expect(second.text).toContain('Second page');
 const pics=doc.context.enumerateIndirectObjects().filter(([,o])=>o instanceof PDFRawStream&&o.dict.get(PDFName.of('Subtype'))?.toString()==='/Image');
 expect(pics).toHaveLength(1);expect(posts).toEqual([]);expect(external).toEqual([]);
 await page.locator('#reset-tool').click();await expect(page.locator('#tool-output')).toBeHidden();
 await expect(page.locator('#pdf-preview')).not.toHaveAttribute('href',/.+/);
});
test('reject legacy documents, macros, external relationships, non-Latin text, unsafe ZIP and XML',async({page})=>{
 await page.goto('/tools/word-to-pdf/');const requests=[];page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4321')&&!r.url().startsWith('blob:'))requests.push(r.url())});
 const valid=parts(paragraph('Plain text'));
 const rejects=[
  [Buffer.from('not a document'),'bad.docx','valid DOCX'],
  [zip(valid),'legacy.doc','not .doc'],
  [zip(parts(paragraph('Macro'),{macro:true})),'macro.docx','Macros'],
  [zip(parts(paragraph('Remote'),{external:true})),'remote.docx','External links'],
  [zip(parts(paragraph('हिन्दी'))),'script.docx','Latin-script'],
  [zip(valid,{oversize:true}),'huge.docx','Expanded ZIP'],
  [zip(valid,{badCrc:true}),'crc.docx','integrity check'],
  [zip(valid,{encrypted:true}),'encrypted.docx','Encrypted'],
  [zip(parts(paragraph('XML'),{dtd:true})),'dtd.docx','DTD'],
  [zip(parts('<w:p><w:hyperlink><w:r><w:t>Link</w:t></w:r></w:hyperlink></w:p>')),'hyperlink.docx','Unsupported paragraph'],
  [zip(parts('<w:p><w:r><w:rPr><w:vanish/></w:rPr><w:t>Secret</w:t></w:r></w:p>')),'hidden.docx','Hidden text'],
  [zip(parts('<w:p><w:pPr><w:pStyle w:val="Child"/></w:pPr><w:r><w:t>Secret</w:t></w:r></w:p>',{styles:'<w:style w:styleId="Child" w:type="paragraph"><w:basedOn w:val="Parent"/></w:style><w:style w:styleId="Parent" w:type="paragraph"><w:rPr><w:vanish/></w:rPr></w:style>'})),'hidden-style.docx','Hidden text'],
  [zip(parts('<w:p><w:r><w:rPr><w:rStyle w:val="Hidden"/></w:rPr><w:t>Secret</w:t></w:r></w:p>',{styleEffects:'<w:style w:type="character" w:styleId="Hidden"><w:rPr><w:webHidden w:val="1"/></w:rPr></w:style>'})),'hidden-character.docx','Hidden text'],
  [zip(parts(paragraph('Secret'),{styles:'<w:docDefaults><w:rPrDefault><w:rPr><w:specVanish/></w:rPr></w:rPrDefault></w:docDefaults>'})),'hidden-default.docx','Hidden text'],
  [zip(parts(paragraph('Secret'),{styles:'<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:rPr><w:vanish/></w:rPr></w:style>'})),'hidden-default-style.docx','Hidden text'],
  [zip(parts('<w:p><w:pPr><w:pStyle w:val="List"/></w:pPr><w:r><w:t>Semantic list item</w:t></w:r></w:p>',{styles:'<w:style w:type="paragraph" w:styleId="List"><w:basedOn w:val="Parent"/></w:style><w:style w:type="paragraph" w:styleId="Parent"><w:pPr><w:numPr><w:numId w:val="1"/></w:numPr></w:pPr></w:style>'})),'numbered-style.docx','Numbered lists'],
  [zip(parts('<w:tbl><w:tblPr><w:tblStyle w:val="Conditional"/></w:tblPr><w:tr><w:tc>'+paragraph('Secret')+'</w:tc></w:tr></w:tbl>',{styles:'<w:style w:type="table" w:styleId="Conditional"><w:tblStylePr w:type="firstRow"><w:rPr><w:vanish/></w:rPr></w:tblStylePr></w:style>'})),'conditional-style.docx','Hidden text']
 ];
 for(const [bytes,name,reason] of rejects){
  await select(page,bytes,name);await page.locator('#run-tool').click();
  await expect(page.locator('#tool-status')).toContainText(reason,{timeout:30000});
  await expect(page.locator('#tool-status')).toHaveClass(/error/);await expect(page.locator('#tool-output')).toBeHidden();
  await expect(page.locator('#download-output')).not.toHaveAttribute('href',/.+/);
 }
 // A referenced style explicitly disabling hidden text is safe; an unused
 // built-in list style does not make an otherwise simple document a list.
 await select(page,zip(parts('<w:p><w:pPr><w:pStyle w:val="Visible"/></w:pPr><w:r><w:t>Visible style</w:t></w:r></w:p>',{styles:'<w:style w:type="paragraph" w:styleId="Visible"><w:rPr><w:vanish w:val="0"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Unused"><w:pPr><w:numPr><w:numId w:val="1"/></w:numPr></w:pPr></w:style>'})));
 await page.locator('#run-tool').click();await expect(page.locator('#output-details')).toContainText('1 page',{timeout:30000});
 const visible=await PDFDocument.load(await download(page));expect(inspect(visible,visible.getPage(0)).text).toBe('Visible style');
 expect(requests).toEqual([]);
});
test('clear and BFCache cancel delayed DOCX without stale output; subsequent conversion succeeds',async({page})=>{
 await page.goto('/tools/word-to-pdf/');
 await page.evaluate(()=>{const actual=File.prototype.arrayBuffer;File.prototype.arrayBuffer=async function(){await new Promise(r=>setTimeout(r,650));return actual.call(this)}});
 const file=zip(parts(paragraph('Cancelled content')));
 await select(page,file);await page.locator('#run-tool').click();await expect(page.locator('#tool-status')).toContainText('Processing');
 await page.locator('#reset-tool').click();await expect(page.locator('#file-input')).toHaveValue('');
 await page.waitForTimeout(850);await expect(page.locator('#tool-output')).toBeHidden();
 await select(page,file);await page.locator('#run-tool').click();await expect(page.locator('#tool-status')).toContainText('Processing');
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
 await expect(page.locator('#file-input')).toHaveValue('');await page.waitForTimeout(850);await expect(page.locator('#tool-output')).toBeHidden();
 await expect(page.locator('#pdf-preview')).not.toHaveAttribute('href',/.+/);
 await select(page,zip(parts(paragraph('Fresh output'))));await page.locator('#run-tool').click();
 await expect(page.locator('#output-details')).toContainText('1 page',{timeout:30000});
 const doc=await PDFDocument.load(await download(page));expect(inspect(doc,doc.getPage(0)).text).toBe('Fresh output');
});
