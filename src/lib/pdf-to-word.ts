// Editable text-only PDF → DOCX. No viewer, scripting, OCR, remote URLs,
// rendering or font download. PDF.js is pinned and loaded only on conversion.
import {getDocument,PDFWorker,version,OPS,AnnotationMode,type PDFDocumentLoadingTask} from 'pdfjs-dist';
import workerAsset from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
const LIMIT=10_000_000,MAX_PAGES=50,MAX_CHARS=250_000,MAX_ITEMS=120_000;
const MIME='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const fail=(message:string):never=>{throw new Error('PDF to Word: '+message)};
const check=(signal:AbortSignal)=>{if(signal.aborted)fail('Processing cancelled.')};
const CRC_TABLE=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function crc32(data:Uint8Array){let c=0xffffffff;for(const b of data)c=CRC_TABLE[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
const utf8=new TextEncoder();
// Fixed package parts only. Stored ZIP, UTF-8, CRC and central directory.
// The resulting document contains only escaped text, no source attachments,
// links, macros, objects, XML entities, personal metadata or external relations.
function docxZip(parts:Record<string,string>){
 const pieces:Uint8Array[]=[],central:Uint8Array[]=[];let offset=0,cdLength=0;
 for(const [path,xml] of Object.entries(parts)){
  const name=utf8.encode(path),data=utf8.encode(xml),crc=crc32(data);
  const h=new Uint8Array(30),v=new DataView(h.buffer);
  v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,33,true);
  v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);
  const c=new Uint8Array(46),d=new DataView(c.buffer);
  d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(8,0x800,true);d.setUint16(14,33,true);
  d.setUint32(16,crc,true);d.setUint32(20,data.length,true);d.setUint32(24,data.length,true);d.setUint16(28,name.length,true);d.setUint32(42,offset,true);
  pieces.push(h,name,data);central.push(c,name);offset+=h.length+name.length+data.length;cdLength+=c.length+name.length;
 }
 const end=new Uint8Array(22),v=new DataView(end.buffer),count=Object.keys(parts).length;
 v.setUint32(0,0x06054b50,true);v.setUint16(8,count,true);v.setUint16(10,count,true);v.setUint32(12,cdLength,true);v.setUint32(16,offset,true);
 return new Blob([...pieces,...central,end],{type:MIME});
}
function escapeXml(text:string){
 // Refuse corrupt/ambiguous glyph mappings and invalid XML characters instead
 // of substituting or silently dropping text from the editable file.
 for(const c of text){
  const n=c.codePointAt(0)!;
  if(n===0xfffd||n===0xfffe||n===0xffff||n<32&&![9,10,13].includes(n)||n>=0xd800&&n<=0xdfff)
    fail('The source text contains unsupported or unreadable characters. Check the original PDF.');
 }
 return text.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]!));
}
function makeDocx(pages:string[][]){
 const prolog='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 const body=pages.map(lines=>lines.map(line=>'<w:p><w:r><w:t xml:space="preserve">'+escapeXml(line)+'</w:t></w:r></w:p>').join('')).join('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
 return docxZip({
  '[Content_Types].xml':prolog+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
  '_rels/.rels':prolog+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
  'word/document.xml':prolog+'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+body+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080"/></w:sectPr></w:body></w:document>'
 });
}
const unsafeRaw=/\/(?:Encrypt|AcroForm|XFA|OpenAction|AA|JavaScript|JS|Launch|RichMedia|EmbeddedFile|EmbeddedFiles|Filespec|ByteRange|Sig|DocMDP|FieldMDP|Perms|DSS|OCProperties|OCG|OCMD|Redact)(?=[\s<>\[\]()/%]|$)/;
const nonempty=(value:unknown)=>value instanceof Map||value instanceof Set?value.size>0:Array.isArray(value)?value.length>0:!!value;
/** Only the source text layer is converted; reading order may differ from visual order. */
export async function pdfToWord(file:File,signal:AbortSignal){
 check(signal);
 if(!/\.pdf$/i.test(file.name)||file.size<8||file.size>LIMIT)fail('Choose one PDF, up to 10 MB.');
 if(version!=='6.5.438')fail('The reviewed PDF reader version is unavailable.');
 const bytes=new Uint8Array(await file.arrayBuffer());check(signal);
 if(String.fromCharCode(...bytes.slice(0,5))!=='%PDF-')fail('Choose a valid PDF.');
 // Reject any visible protected or interactive structure before PDF.js starts.
 if(unsafeRaw.test(new TextDecoder('latin1').decode(bytes)))fail('Encrypted, signed, interactive or layered PDFs are not supported.');
 if(typeof Worker==='undefined')fail('Use a recent browser with local worker support.');
 const absolute=new URL(workerAsset,location.href);
 if(absolute.origin!==location.origin||!['http:','https:'].includes(absolute.protocol))fail('The local reader worker is unavailable.');
 // Explicit Worker avoids PDF.js falling back to a fake worker on the main
 // thread. No blob worker, viewer, browser navigation, or external assets.
 const nativeWorker=new Worker(absolute.href,{type:'module'});
 let pdfWorker:PDFWorker|undefined,task:PDFDocumentLoadingTask|undefined,closed=false;
 const close=()=>{if(closed)return;closed=true;nativeWorker.terminate();pdfWorker?.destroy();if(task)void task.destroy().catch(()=>{});};
 let stop:(reason:Error)=>void=()=>{};
 const stopped=new Promise<never>((_,reject)=>{stop=reject;});
 const cancel=()=>{close();stop(new Error('PDF to Word: Processing cancelled.'));};
 const workerError=()=>{close();stop(new Error('PDF to Word: The local PDF reader failed.'));};
 signal.addEventListener('abort',cancel,{once:true});nativeWorker.addEventListener('error',workerError,{once:true});
 const timeout=setTimeout(()=>{close();stop(new Error('PDF to Word: Conversion exceeded the 25-second limit. Try a smaller file.'));},25000);
 if(signal.aborted)cancel();
 let phase='worker initialisation';
 const work=async()=>{
  check(signal);
  pdfWorker=PDFWorker.create({port:nativeWorker});
  phase='document initialisation';
  task=getDocument({data:bytes,worker:pdfWorker,disableRange:true,disableStream:true,disableAutoFetch:true,
   useWorkerFetch:false,useWasm:false,stopAtErrors:true,disableFontFace:true,useSystemFonts:false,enableXfa:false,
   isEvalSupported:false,enableScripting:false,isOffscreenCanvasSupported:false,isImageDecoderSupported:false,maxImageSize:0});
  task.onPassword=()=>{close();stop(new Error('PDF to Word: Password-protected or encrypted PDFs are not supported.'));};
  phase='document loading';
  const pdf=await task.promise;check(signal);
  if(pdf.numPages<1||pdf.numPages>MAX_PAGES)fail('Select a PDF with 1 to 50 pages.');
  phase='document metadata';
  const metadata=await pdf.getMetadata(),info=metadata.info as Record<string,unknown>;
  if(info.EncryptFilterName||info.IsAcroFormPresent||info.IsXFAPresent||info.IsSignaturesPresent||info.IsCollectionPresent||pdf.isPureXfa)
   fail('Encrypted, signed, form or protected PDFs are not supported.');
  // Query parsed structures (also catches content hidden in object streams).
  // Do not invoke any returned action, use a viewer, or fetch attachment data.
  phase='interactive content check';
  if(nonempty(await pdf.getJSActions())||nonempty(await pdf.getOpenAction())||
     nonempty(await pdf.getFieldObjects())||nonempty(await pdf.getAttachments()))
   fail('Interactive PDF actions, forms or attachments are not supported.');
  phase='optional layers check';
  const layers=await pdf.getOptionalContentConfig({intent:'display'});
  // PDF.js 6 exposes optional-content groups through its map iterator.
  // Inspect one entry rather than relying on getOrder (which may be empty).
  if(!layers[Symbol.iterator]().next().done)fail('Layered or hidden-content PDFs are not supported.');
  const pages:string[][]=[];let characters=0,items=0;
  for(let i=1;i<=pdf.numPages;i++){
   phase='page loading';
   check(signal);const page=await pdf.getPage(i);
   phase='page annotation check';
   if(nonempty(await page.getJSActions())||(await page.getAnnotations({intent:'any'})).length)
    fail('Interactive or annotated PDFs are not supported.');
   // Detect PDF render-mode concealment where the parser can expose it.
   // Visual covering/redaction outside annotations is not reliably detectable,
   // hence the mandatory full text preview and separate opt-in to download.
   phase='page drawing safety check';
   const ops=await page.getOperatorList({intent:'display',annotationMode:AnnotationMode.DISABLE});
   if(ops.fnArray.length>120_000)fail('A page has too many drawing operations.');
   for(let j=0;j<ops.fnArray.length;j++){
    const fn=ops.fnArray[j],args=ops.argsArray[j];
    if(fn===OPS.setTextRenderingMode&&Number(args?.[0])>=3)
     fail('Invisible or clipped text rendering is not supported.');
    if(fn===OPS.setGState&&Array.isArray(args?.[0])&&args[0].some((pair:unknown)=>Array.isArray(pair)&&['ca','CA'].includes(pair[0])&&pair[1]===0))
     fail('Transparent text or graphics are not supported.');
   }
   let line='',lines:string[]=[],lastY:number|undefined,lastRight:number|undefined,lastSize=0;
   const flush=()=>{if(line.trim())lines.push(line.trimEnd());line='';lastY=lastRight=undefined;lastSize=0;};
   phase='page text extraction';
   const reader=page.streamTextContent({includeMarkedContent:false}).getReader();
   try{
    while(true){
     check(signal);const chunk=await reader.read();if(chunk.done)break;
     for(const item of chunk.value.items){
      if(++items>MAX_ITEMS)fail('Too many text blocks. Try a smaller PDF.');
      if(typeof item.str!=='string')continue;
      const text=item.str.replace(/\r\n?/g,'\n');escapeXml(text);
      characters+=text.length;if(characters>MAX_CHARS)fail('Extracted text exceeds 250,000 characters.');
      const [a,b,c,d,x,y]=item.transform as number[],size=Math.max(Math.abs(d),Math.abs(a),Math.abs(b),Math.abs(c),1);
      // Preserve PDF text-layer order. Basic line breaks via baseline and
      // hasEOL; no claim of document columns/table reconstruction.
      if(lastY!==undefined&&Math.abs(y-lastY)>Math.max(2,lastSize*.35))flush();
      if(line&&lastRight!==undefined&&x-lastRight>Math.max(1,size*.12)&&!line.endsWith(' ')&&!text.startsWith(' '))line+=' ';
      line+=text;lastY=y;lastRight=x+item.width;lastSize=size;
      if(item.hasEOL)flush();
     }
    }
   }finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
   flush();page.cleanup();
   if(!lines.some(x=>x.trim()))fail('A page has no extractable text. Scans, image-only or blank pages require OCR or manual handling; no partial file was returned.');
   pages.push(lines);
  }
  phase='editable document creation';
  check(signal);const blob=makeDocx(pages);
  if(blob.size>6_000_000)fail('Output exceeds 6 MB. Try a smaller PDF.');
  const count=pages.length;
  return {blob,ext:'docx',size:count+' source '+(count===1?'page':'pages')+' · editable text only',previewText:pages.map((lines,i)=>'Source page '+(i+1)+'\n'+lines.join('\n')).join('\n\n')};
 };
 try{return await Promise.race([work(),stopped]);}
 catch(e){if(e instanceof Error&&e.message.startsWith('PDF to Word: '))throw e;fail('Unable to safely extract the text during '+phase+'. Use a valid, supported unencrypted PDF.');}
 finally{clearTimeout(timeout);signal.removeEventListener('abort',cancel);nativeWorker.removeEventListener('error',workerError);close();}
}
