import test from 'node:test';
import assert from 'node:assert/strict';
import {PDFDocument,PDFName,PDFString,PDFArray,StandardFonts,degrees} from 'pdf-lib';
import {loadOrganizerFiles,validatePlan,exportOrganized} from '../src/lib/pdf-organizer.ts';
async function specimen(widths,rotation=0){
 const doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica);
 for(const w of widths){const page=doc.addPage([w,300]);page.setRotation(degrees(rotation));page.drawText('Synthetic page '+w,{font,size:12,x:20,y:30})}
 return doc;
}
const file=async(doc,name='sample.pdf')=>new File([await doc.save({useObjectStreams:true})],name,{type:'application/pdf'});
const streams=(doc)=>doc.getPages().map(page=>{const content=page.node.Contents();return (content instanceof PDFArray?content.asArray():[content]).map(ref=>Buffer.from(doc.context.lookup(ref).getContents()).toString('hex'))});
test('multi-file plan preserves page content, order, dimensions and relative rotation',async()=>{
 const a=await specimen([210,220]),b=await specimen([310],90);
 const files=[await file(a),await file(b)];
 const inspected=await loadOrganizerFiles(files);
 assert.deepEqual(inspected.details.map(d=>[d.file,d.page,d.width,d.height,d.rotation]),[[0,0,210,300,0],[0,1,220,300,0],[1,0,310,300,90]]);
 const result=await PDFDocument.load(await exportOrganized(files,[{file:1,page:0,turn:90},{file:0,page:1,turn:270}]));
 assert.deepEqual(result.getPages().map(p=>[p.getWidth(),p.getHeight(),p.getRotation().angle]),[[310,300,180],[220,300,270]]);
 assert.deepEqual(streams(result),[streams(b)[0],streams(a)[1]]);
 assert.equal(a.getPageCount(),2);assert.equal(b.getPage(0).getRotation().angle,90);
});
test('invalid plans, bounds and explicit removal of every page are rejected',async()=>{
 const input=[await file(await specimen([210,220]))],{details}=await loadOrganizerFiles(input);
 for(const plan of [[],[{file:0,page:2,turn:0}],[{file:1,page:0,turn:0}],[{file:0,page:0,turn:45}],[{file:0,page:0,turn:0},{file:0,page:0,turn:90}],[null]])assert.throws(()=>validatePlan(details,plan));
 await assert.rejects(()=>loadOrganizerFiles([]));
 await assert.rejects(()=>loadOrganizerFiles(Array(11).fill(input[0])),/up to 10/);
 await assert.rejects(()=>loadOrganizerFiles([new File(['%PDF- nonsense'],'broken.pdf')]),/damaged|unsupported/);
 const large=await specimen(Array(121).fill(210));
 await assert.rejects(()=>loadOrganizerFiles([new File([], 'empty.pdf')]),/up to 10/);
 const largeFile=await file(large);
 await assert.rejects(()=>loadOrganizerFiles([largeFile]),/120 input pages/);
});
test('detects protected/signature/interactive/special structures in parsed objects',async()=>{
 for(const kind of ['signature','action','annotation','form','encrypted','bookmark','escaped']){
  const doc=await specimen([200]);
  if(kind==='signature')doc.catalog.set(PDFName.of('Perms'),doc.context.register(doc.context.obj({Type:PDFName.of('Sig'),ByteRange:[0,12,24,36]})));
  else if(kind==='action')doc.catalog.set(PDFName.of('OpenAction'),doc.context.register(doc.context.obj({Type:PDFName.of('Action'),S:PDFName.of('JavaScript'),JS:PDFString.of('void 0')})));
  else if(kind==='annotation')doc.getPage(0).node.set(PDFName.of('Annots'),doc.context.obj([doc.context.register(doc.context.obj({Type:PDFName.of('Annot'),Subtype:PDFName.of('Link')}))]));
  else if(kind==='form')doc.getForm().createTextField('synthetic');
  else if(kind==='encrypted')doc.context.trailerInfo.Encrypt=doc.context.register(doc.context.obj({Filter:PDFName.of('Standard')}));
  else if(kind==='bookmark')doc.catalog.set(PDFName.of('Outlines'),doc.context.register(doc.context.obj({Count:1})));
  else doc.catalog.set(PDFName.of('Open#41ction'),doc.context.register(doc.context.obj({S:PDFName.of('JavaScript')})));
  const input=await file(doc);await assert.rejects(()=>loadOrganizerFiles([input]),/ordinary unsigned|damaged, encrypted or unsupported/,kind);
 }
});
