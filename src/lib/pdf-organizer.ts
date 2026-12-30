import {PDFDocument,PDFArray,PDFDict,PDFName,PDFObject,PDFStream,degrees} from 'pdf-lib';

export const ORGANIZER_LIMITS=Object.freeze({files:10,bytes:30_000_000,pages:120,outputBytes:60_000_000});
export type PageChoice={file:number;page:number;turn:number};
export type PageDetails={file:number;page:number;width:number;height:number;rotation:number};

// Conservative rewrite gate; this is NOT a digital signature verifier or a
// redaction tool. Both raw and parsed names (including #xx escapes) are checked.
const forbidden=new Set(('Sig ByteRange Perms AcroForm DocMDP FieldMDP DSS XFA DocTimeStamp Encrypt OpenAction AA JavaScript JS Launch RichMedia RichMediaContent RichMediaSettings EmbeddedFile EmbeddedFiles Filespec Widget Action Annot Link FileAttachment SubmitForm ImportData ResetForm GoTo GoToR GoToE Rendition Movie Sound Screen 3D Collection URI XFAResources Outlines Threads StructTreeRoot OCProperties').split(' '));
const sensitive='Choose an ordinary unsigned, unencrypted PDF without forms, interactive elements, attachments, bookmarks or special document structures.';
const fail=(message:string):never=>{throw new Error(message)};
function checkStructure(pdf:PDFDocument,bytes:Uint8Array){
 const raw=new TextDecoder('latin1').decode(bytes);
 // Decoding name escapes before checking also covers an older incremental
 // revision not reachable in the final page tree. False positives are safe.
 const names=raw.matchAll(/\/([^\s<>\[\]()/%]+)/g);
 for(const [,v] of names){const decoded=v.replace(/#([0-9a-f]{2})/gi,(_,hex)=>String.fromCharCode(parseInt(hex,16)));if(forbidden.has(decoded))fail(sensitive);}
 const pending=pdf.context.enumerateIndirectObjects().map(([,obj])=>({obj,depth:0})),seen=new Set<PDFObject>();
 function add(obj:PDFObject,depth:number){if(depth>64||pending.length>200_000)fail('The PDF structure exceeds the safe limit.');pending.push({obj,depth})}
 while(pending.length){
  const {obj,depth}=pending.pop()!;if(seen.has(obj))continue;seen.add(obj);if(seen.size>200_000)fail('The PDF structure exceeds the safe limit.');
  if(obj instanceof PDFName){if(forbidden.has(obj.decodeText()))fail(sensitive);continue}
  if(obj instanceof PDFStream){add(obj.dict,depth+1);continue}
  if(obj instanceof PDFDict){for(const [key,value] of obj.entries()){
   const k=key.decodeText();if(forbidden.has(k))fail(sensitive);
   if(k==='Annots'||k==='Names'){
    const resolved=pdf.context.lookup(value);
    if(!(k==='Annots'?resolved instanceof PDFArray&&resolved.size()===0:resolved instanceof PDFDict&&resolved.entries().length===0))fail(sensitive);
   }
   add(value,depth+1);
  }continue}
  if(obj instanceof PDFArray)for(const entry of obj.asArray())add(entry,depth+1);
 }
}
export async function loadOrganizerFiles(files:File[]){
 const lim=ORGANIZER_LIMITS;
 if(!Array.isArray(files)||files.length<1||files.length>lim.files||files.some(f=>!Number.isSafeInteger(f.size)||f.size<5||f.size>lim.bytes)||files.reduce((s,f)=>s+f.size,0)>lim.bytes)fail('Choose up to 10 PDF files and 30 MB total.');
 const docs:PDFDocument[]=[],details:PageDetails[]=[];
 for(const [fileIndex,file] of files.entries()){
  const bytes=new Uint8Array(await file.arrayBuffer());if(String.fromCharCode(...bytes.slice(0,5))!=='%PDF-')fail('Choose valid PDF files.');
  let pdf:PDFDocument;try{pdf=await PDFDocument.load(bytes,{ignoreEncryption:false,updateMetadata:false,throwOnInvalidObject:true})}catch{fail('The PDF is damaged, encrypted or unsupported. Use a trusted unencrypted PDF.')}
  checkStructure(pdf,bytes);
  const count=pdf.getPageCount();if(count<1||details.length+count>lim.pages)fail('Choose at most 120 input pages across all files.');
  for(const [pageIndex,page] of pdf.getPages().entries()){
   const {width,height}=page.getSize(),angle=page.getRotation().angle;
   if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||width>14400||height>14400||!Number.isSafeInteger(angle)||angle%90!==0)fail('The PDF uses unsupported page geometry or rotation.');
   details.push({file:fileIndex,page:pageIndex,width,height,rotation:((angle%360)+360)%360})
  }
  docs.push(pdf);
 }
 return {docs,details};
}
export function validatePlan(details:PageDetails[],plan:PageChoice[]){
 if(!Array.isArray(plan)||plan.length<1||plan.length>ORGANIZER_LIMITS.pages)fail('Keep at least one page in the new document.');
 const valid=new Map(details.map(row=>[row.file+':'+row.page,row])),seen=new Set<string>();
 for(const row of plan){
  if(!row||!Number.isSafeInteger(row.file)||!Number.isSafeInteger(row.page)||![0,90,180,270].includes(row.turn))fail('The page plan is invalid.');
  const id=row.file+':'+row.page;if(seen.has(id)||!valid.has(id))fail('The page plan contains a duplicate or unavailable page.');
  seen.add(id);
 }
}
export async function exportOrganized(files:File[],plan:PageChoice[]){
 const {docs,details}=await loadOrganizerFiles(files);validatePlan(details,plan);
 const out=await PDFDocument.create();out.setTitle('Organized document');out.setAuthor('');out.setCreator('SarkarPe document tools');
 // Copy one per selected source page in requested order. Native page content is
 // retained, not rasterized; document-level structure is deliberately new.
 for(const row of plan){
  const [page]=await out.copyPages(docs[row.file],[row.page]);const old=page.getRotation().angle;
  page.setRotation(degrees(((old+row.turn)%360+360)%360));out.addPage(page)
 }
 const bytes=await out.save({useObjectStreams:true,addDefaultPage:false,updateFieldAppearances:false});if(bytes.byteLength>ORGANIZER_LIMITS.outputBytes)fail('Output exceeds 60 MB. Try fewer or smaller pages.');
 const checked=await PDFDocument.load(bytes,{ignoreEncryption:false,updateMetadata:false,throwOnInvalidObject:true});const pages=checked.getPages();
 if(pages.length!==plan.length||pages.some((page,i)=>{const row=plan[i],source=details.find(x=>x.file===row.file&&x.page===row.page)!;const size=page.getSize();return size.width!==source.width||size.height!==source.height||((page.getRotation().angle%360)+360)%360!==(source.rotation+row.turn)%360}))fail('The PDF output did not match the requested page plan.');
 return bytes;
}
