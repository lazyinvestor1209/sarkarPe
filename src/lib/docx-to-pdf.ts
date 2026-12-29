// Browser-only, deliberately limited OOXML conversion. No HTML execution, remote
// resources, macros, network requests, or new dependencies. Reflows supported
// body content to readable A4 pages; not a Microsoft Word rendering engine.
import {PDFDocument,StandardFonts,rgb,type PDFFont,type PDFPage} from 'pdf-lib';

const MB=1_000_000, MAX_ZIP=10*MB, MAX_EXPANDED=30*MB, MAX_ENTRIES=256,
 MAX_XML=2*MB, MAX_IMAGE=6*MB, MAX_PIXELS=8_000_000, MAX_PAGES=100;
const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const R='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const A='http://schemas.openxmlformats.org/drawingml/2006/main';
const WP='http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing';
const PR='http://schemas.openxmlformats.org/package/2006/relationships';
const CT='http://schemas.openxmlformats.org/package/2006/content-types';
const MAIN='application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml';
const fail=(message:string):never=>{throw new Error('DOCX: '+message)};
const abort=(signal:AbortSignal)=>{if(signal.aborted)fail('Processing cancelled.')};
const yieldUI=()=>new Promise<void>(resolve=>setTimeout(resolve,0));
const decoder=new TextDecoder('utf-8',{fatal:true});
const kids=(e:Element)=>Array.from(e.children);
const is=(e:Element,ns:string,name:string)=>e.namespaceURI===ns&&e.localName===name;
const direct=(e:Element,ns:string,name:string)=>kids(e).find(x=>is(x,ns,name));
const descendants=(e:Element,ns:string,name:string)=>Array.from(e.getElementsByTagNameNS(ns,name));
const xml=(bytes:Uint8Array,kind:string)=>{
 if(bytes.length>MAX_XML)fail('XML part exceeds the 2 MB limit.');
 let source:string;
 try{source=decoder.decode(bytes)}catch{fail('Unsupported XML text encoding. Save as a standard DOCX.')}
 if(/<!DOCTYPE|<!ENTITY/i.test(source))fail('DTD/entity declarations are not supported.');
 const doc=new DOMParser().parseFromString(source,'application/xml');
 if(doc.querySelector('parsererror'))fail('Invalid '+kind+' XML.');
 return doc.documentElement;
};
const CRC_TABLE=Uint32Array.from({length:256},(_,i)=>{
 let c=i;for(let n=0;n<8;n++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0;
});
function crc32(bytes:Uint8Array){
 let c=0xffffffff;for(const b of bytes)c=CRC_TABLE[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;
}
type Entry={name:string,flags:number,method:number,crc:number,compressed:number,size:number,offset:number};
class Package {
 private view:DataView;
 private records=new Map<string,Entry>();
 private cdOffset=0;
 constructor(private bytes:Uint8Array){
  if(bytes.length<22||bytes.length>MAX_ZIP)fail('Choose a valid DOCX up to 10 MB.');
  const v=this.view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  let e=-1;
  for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--){
   if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===bytes.length){e=i;break;}
  }
  if(e<0)fail('Invalid ZIP package.');
  const n=v.getUint16(e+10,true),cdSize=v.getUint32(e+12,true);
  this.cdOffset=v.getUint32(e+16,true);
  if(v.getUint16(e+4,true)||v.getUint16(e+6,true)||v.getUint16(e+8,true)!==n||
     n<1||n>MAX_ENTRIES||this.cdOffset+cdSize!==e)fail('Unsupported ZIP64, multi-part or oversized package.');
  let i=this.cdOffset,total=0;
  for(let j=0;j<n;j++){
   if(i+46>e||v.getUint32(i,true)!==0x02014b50)fail('Damaged ZIP directory.');
   const flags=v.getUint16(i+8,true),method=v.getUint16(i+10,true),crc=v.getUint32(i+16,true),
    compressed=v.getUint32(i+20,true),size=v.getUint32(i+24,true),length=v.getUint16(i+28,true),
    extra=v.getUint16(i+30,true),comment=v.getUint16(i+32,true),offset=v.getUint32(i+42,true);
   if(v.getUint16(i+34,true)||length<1||length>300||i+46+length+extra+comment>e||
      flags&~0x080e||![0,8].includes(method))fail('Encrypted or unsupported ZIP entry.');
   let name:string;try{name=decoder.decode(bytes.subarray(i+46,i+46+length))}catch{fail('Invalid ZIP file name.')}
   if(name.startsWith('/')||name.includes('\\')||name.includes(':')||name.includes('\0')||
     name.split('/').some(s=>s==='..'||s==='.')||this.records.has(name)||offset>=this.cdOffset)
     fail('Unsafe or duplicate ZIP entry.');
   if(/(?:^|\/)(?:vba[^/]*|activeX|embeddings|customXml)(?:\/|$)/i.test(name))fail('Macros, embedded objects or custom XML are not supported.');
   total+=size;
   if(total>MAX_EXPANDED||size>MAX_EXPANDED||compressed>MAX_ZIP)fail('Expanded ZIP exceeds the 30 MB safety limit.');
   this.records.set(name,{name,flags,method,crc,compressed,size,offset});
   i+=46+length+extra+comment;
  }
  if(i!==e)fail('Damaged ZIP directory length.');
 }
 has(name:string){return this.records.has(name)}
 names(){return Array.from(this.records.keys())}
 async read(name:string,limit:number,signal:AbortSignal){
  abort(signal);const entry=this.records.get(name);if(!entry)fail('Required document part is missing.');
  const {offset:o,flags,method,compressed,size,crc}=entry,v=this.view;
  if(size>limit||o+30>this.cdOffset||v.getUint32(o,true)!==0x04034b50||
     v.getUint16(o+6,true)!==flags||v.getUint16(o+8,true)!==method)fail('Invalid or oversized ZIP part.');
  const nameLength=v.getUint16(o+26,true),start=o+30+nameLength+v.getUint16(o+28,true);
  if(nameLength>300||start+compressed>this.cdOffset||
     decoder.decode(this.bytes.subarray(o+30,o+30+nameLength))!==name)fail('ZIP entry header mismatch.');
  const packed=this.bytes.subarray(start,start+compressed);let out:Uint8Array;
  if(method===0){if(compressed!==size)fail('Stored ZIP length mismatch.');out=packed.slice();}
  else{
   if(typeof DecompressionStream==='undefined')fail('Use a recent browser that supports ZIP decompression.');
   // Stream into bounded chunks, never trust the central directory's size.
   const data=new Blob([packed.slice()]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
   const buffer=new Uint8Array(size);let length=0;
   try{
    while(true){
     abort(signal);const chunk=await data.read();if(chunk.done)break;
     if(length+chunk.value.length>size)fail('ZIP expanded beyond its declared size.');
     buffer.set(chunk.value,length);length+=chunk.value.length;
    }
   }finally{await data.cancel().catch(()=>{});data.releaseLock()}
   if(length!==size)fail('ZIP decompression length mismatch.');out=buffer;
  }
  if(crc32(out)!==crc)fail('ZIP integrity check failed.');
  return out;
 }
}
type PrintRun={text:string,bold:boolean,italic:boolean};
type Flow={kind:'text',runs:PrintRun[]}|{kind:'image',id:string}|{kind:'page'}|{kind:'table',rows:PrintRun[][][]};
const flag=(props:Element|undefined,name:string)=>{
 const el=props&&direct(props,W,name);return !!el&&!['0','false','off'].includes(el.getAttributeNS(W,'val')||'');
};
// A style may hide a run (even when no direct rPr exists) or number a
// paragraph. Inspect used/default styles and all their inheritance/linked
// variants before extracting any body data. Unused styles cannot expose text.
function enabled(el:Element){return !['0','false','off'].includes((el.getAttributeNS(W,'val')||'').toLowerCase())}
function checkVisibilityAndNumbering(root:Element){
 if(['vanish','webHidden','specVanish'].some(n=>descendants(root,W,n).some(enabled)))fail('Hidden text is not supported, including inherited styles.');
 if(descendants(root,W,'numPr').length)fail('Numbered lists and bullets are not supported, including inherited styles.');
}
async function checkStyles(pack:Package,document:Element,signal:AbortSignal){
 checkVisibilityAndNumbering(document);
 const byId=new Map<string,Element[]>(),pending=new Set<string>();
 // Check both standard Word style variants, not external/custom style parts.
 for(const path of ['word/styles.xml','word/stylesWithEffects.xml']){
  if(!pack.has(path))continue;
  const root=xml(await pack.read(path,MAX_XML,signal),'styles');
  if(!is(root,W,'styles'))fail('Invalid Word styles.');
  for(const node of kids(root)){
   if(is(node,W,'docDefaults'))checkVisibilityAndNumbering(node);
   if(!is(node,W,'style'))continue;
   const id=node.getAttributeNS(W,'styleId');if(!id)fail('Invalid style identifier.');
   const variants=byId.get(id)||[];variants.push(node);byId.set(id,variants);
   const defaultStyle=node.getAttributeNS(W,'default');
   if(defaultStyle!==null&&!['0','false','off'].includes(defaultStyle.toLowerCase()))pending.add(id);
  }
 }
 for(const tag of ['pStyle','rStyle','tblStyle'])for(const node of descendants(document,W,tag)){
  const id=node.getAttributeNS(W,'val');if(!id)fail('Invalid style reference.');pending.add(id);
 }
 const seen=new Set<string>();
 while(pending.size){
  abort(signal);const id=pending.values().next().value!;pending.delete(id);
  if(seen.has(id))continue;seen.add(id);
  const variants=byId.get(id);if(!variants?.length)fail('A referenced Word style is missing. Save a simpler DOCX.');
  for(const node of variants){
   checkVisibilityAndNumbering(node);
   // Conditional (table) formatting and nested style references are covered.
   for(const tag of ['basedOn','link','pStyle','rStyle','tblStyle']){
    for(const ref of descendants(node,W,tag)){
     const target=ref.getAttributeNS(W,'val');if(!target)fail('Invalid inherited style reference.');
     if(!seen.has(target))pending.add(target);
    }
   }
  }
 }
}
function paragraph(p:Element):Flow[]{
 const flow:Flow[]=[];let runs:PrintRun[]=[];
 const flush=()=>{if(runs.length){flow.push({kind:'text',runs});runs=[];}};
 const props=direct(p,W,'pPr');
 if(props&&descendants(props,W,'numPr').length)fail('Numbered lists and bullets are not supported in this basic converter.');
 for(const r of kids(p)){
  if(is(r,W,'pPr')||is(r,W,'bookmarkStart')||is(r,W,'bookmarkEnd')||is(r,W,'proofErr'))continue;
  if(!is(r,W,'r'))fail('Unsupported paragraph content (links, fields, comments or tracked changes).');
  const rp=direct(r,W,'rPr');
  if(flag(rp,'vanish')||flag(rp,'webHidden')||flag(rp,'specVanish'))fail('Hidden text is not supported.');
  const style={bold:flag(rp,'b'),italic:flag(rp,'i')};
  for(const c of kids(r)){
   if(is(c,W,'rPr'))continue;
   if(is(c,W,'t'))runs.push({...style,text:c.textContent||''});
   else if(is(c,W,'tab'))runs.push({...style,text:'    '});
   else if(is(c,W,'br')||is(c,W,'cr')){
    const kind=c.getAttributeNS(W,'type')||'textWrapping';
    if(kind==='page'){flush();flow.push({kind:'page'});}
    else if(kind==='textWrapping')runs.push({...style,text:'\n'});
    else fail('Column breaks are not supported.');
   }else if(is(c,W,'lastRenderedPageBreak'))continue;
   else if(is(c,W,'drawing')){
    flush();
    if(!direct(c,WP,'inline')||descendants(c,WP,'anchor').length)fail('Floating graphics are not supported.');
    const pictures=descendants(c,A,'blip');
    const id=pictures.length===1&&pictures[0].getAttributeNS(R,'embed');
    if(!id||pictures[0].hasAttributeNS(R,'link'))fail('Only embedded JPG or PNG pictures are supported.');
    flow.push({kind:'image',id});
   }else fail('Unsupported drawing, field, note or embedded content.');
  }
 }
 flush();return flow.length?flow:[{kind:'text',runs:[]}];
}
function simpleTable(t:Element):Flow{
 const rows:PrintRun[][][]=[];
 for(const tr of kids(t)){
  if(is(tr,W,'tblPr')||is(tr,W,'tblGrid'))continue;
  if(!is(tr,W,'tr'))fail('Unsupported table structure.');
  const cells:PrintRun[][]=[];
  for(const tc of kids(tr)){
   if(is(tc,W,'trPr'))continue;
   if(!is(tc,W,'tc'))fail('Unsupported table row.');
   const prop=direct(tc,W,'tcPr');
   if(prop&&kids(prop).some(x=>['gridSpan','vMerge','hMerge'].includes(x.localName)))fail('Merged table cells are not supported.');
   const result:PrintRun[]=[];
   for(const p of kids(tc)){
    if(is(p,W,'tcPr'))continue;
    if(!is(p,W,'p'))fail('Nested tables and embedded table objects are not supported.');
    const f=paragraph(p);
    if(f.some(x=>x.kind!=='text'))fail('Images or page breaks inside tables are not supported.');
    if(result.length)result.push({bold:false,italic:false,text:'\n'});
    for(const block of f)if(block.kind==='text')result.push(...block.runs);
   }
   cells.push(result);
  }
  if(!cells.length||cells.length>6||rows.length&&rows[0].length!==cells.length)fail('Only rectangular tables with up to six columns are supported.');
  rows.push(cells);if(rows.length>200)fail('Tables may have at most 200 rows.');
 }
 if(!rows.length)fail('Empty tables are not supported.');
 return {kind:'table',rows};
}
function imageKind(bytes:Uint8Array){
 if(bytes.length<24)fail('Invalid embedded picture.');
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 let width=0,height=0,kind:'png'|'jpg';
 if([137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n)&&String.fromCharCode(...bytes.slice(12,16))==='IHDR'){
  kind='png';width=v.getUint32(16);height=v.getUint32(20);
 }else if(bytes[0]===255&&bytes[1]===216){
  kind='jpg';let i=2;
  while(i+3<bytes.length){if(bytes[i++]!==255)break;while(bytes[i]===255)i++;
   const marker=bytes[i++];if(marker===217||marker===218)break;
   if(marker===216||marker===1||(marker>=208&&marker<=215))continue;
   if(i+2>bytes.length)break;const len=v.getUint16(i);if(len<2||i+len>bytes.length)break;
   if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)&&len>=7){height=v.getUint16(i+3);width=v.getUint16(i+5);break;}
   i+=len;
  }
 }else fail('Only embedded JPG or PNG pictures are supported.');
 if(!width||!height||width*height>MAX_PIXELS||width>8000||height>8000)fail('Embedded picture exceeds 8 megapixels or is invalid.');
 return {kind,width,height};
}
const PAGE_W=595.28,PAGE_H=841.89,MARGIN=48,FONT_SIZE=11,LINE=16;
type Piece={text:string,font:PDFFont,width:number};
export async function convertDocx(file:File,signal:AbortSignal){
 abort(signal);if(!/\.docx$/i.test(file.name)||file.size>MAX_ZIP||file.size<1)fail('Choose one .docx file (not .doc or .docm), up to 10 MB.');
 const pack=new Package(new Uint8Array(await file.arrayBuffer()));
 const types=xml(await pack.read('[Content_Types].xml',MAX_XML,signal),'content types');
 if(!is(types,CT,'Types')||!kids(types).some(e=>is(e,CT,'Override')&&e.getAttribute('PartName')==='/word/document.xml'&&e.getAttribute('ContentType')===MAIN))fail('Choose a standard, non-macro .docx document.');
 if(kids(types).some(e=>/macroEnabled|vbaProject/i.test(e.getAttribute('ContentType')||'')))fail('Macro-enabled documents are not supported.');
 // Reject every external relationship, even when unused. Never follow a URL.
 const images=new Map<string,string>();
 for(const part of pack.names().filter(n=>n.endsWith('.rels'))){
  const root=xml(await pack.read(part,256_000,signal),'relationships');
  if(!is(root,PR,'Relationships'))fail('Invalid relationships.');
  for(const e of kids(root)){
   if(!is(e,PR,'Relationship')||e.getAttribute('TargetMode')==='External')fail('External links and remote resources are not supported.');
   if(part==='word/_rels/document.xml.rels'){
    const type=(e.getAttribute('Type')||'').split('/').pop();
    if(type==='styles'&&e.getAttribute('Target')!=='styles.xml'||
       type==='stylesWithEffects'&&e.getAttribute('Target')!=='stylesWithEffects.xml')fail('Nonstandard Word style parts are not supported.');
   }
   if(part==='word/_rels/document.xml.rels'&&(e.getAttribute('Type')||'').endsWith('/image')){
    const id=e.getAttribute('Id'),target=e.getAttribute('Target')||'';
    if(!id||images.has(id)||!/^media\/[A-Za-z0-9_-]+\.(png|jpe?g)$/i.test(target))fail('Unsupported image relationship.');
    images.set(id,'word/'+target);
   }
  }
 }
 const root=xml(await pack.read('word/document.xml',MAX_XML,signal),'document'),body=direct(root,W,'body');
 if(!body||!is(root,W,'document'))fail('Invalid Word document body.');
 await checkStyles(pack,root,signal);
 const flow:Flow[]=[];
 for(const e of kids(body)){
  if(is(e,W,'p'))flow.push(...paragraph(e));
  else if(is(e,W,'tbl'))flow.push(simpleTable(e));
  else if(is(e,W,'sectPr')){
   if(kids(e).some(x=>['headerReference','footerReference'].includes(x.localName)))fail('Headers and footers are not supported.');
  }else fail('Unsupported document body content.');
  if(flow.length>2000)fail('Document has too many content blocks.');
 }
 if(descendants(root,W,'sectPr').some(s=>kids(s).some(x=>['headerReference','footerReference'].includes(x.localName))))fail('Headers and footers are not supported.');
 if(!flow.some(x=>x.kind==='image'||x.kind==='table'||x.kind==='text'&&x.runs.some(r=>r.text.trim())))fail('No supported text, table or picture found.');
 const doc=await PDFDocument.create();
 doc.setTitle('SarkarPe prepared document');doc.setAuthor('');doc.setCreator('SarkarPe document tools');
 const fonts=await Promise.all([StandardFonts.Helvetica,StandardFonts.HelveticaBold,StandardFonts.HelveticaOblique,StandardFonts.HelveticaBoldOblique].map(f=>doc.embedFont(f)));
 let page:PDFPage,y=PAGE_H-MARGIN;
 const next=()=>{if(doc.getPageCount()>=MAX_PAGES)fail('Output would exceed 100 pages.');page=doc.addPage([PAGE_W,PAGE_H]);y=PAGE_H-MARGIN;};
 next();
 const ensure=(height:number)=>{if(height>PAGE_H-2*MARGIN)fail('A row or content block is too large to fit an A4 page.');if(y-height<MARGIN)next();};
 let chars=0;
 function lines(runs:PrintRun[],maxWidth:number,size:number):Piece[][]{
  if(runs.reduce((n,r)=>n+r.text.length,0)>20_000)fail('One paragraph or table cell exceeds 20,000 characters.');
  const result:Piece[][]=[[]];let width=0;
  const newline=()=>{result.push([]);width=0;};
  for(const r of runs){
   const font=fonts[(r.bold?1:0)+(r.italic?2:0)];
   chars+=r.text.length;if(chars>250_000)fail('Document text exceeds 250,000 characters.');
   // PDF standard Helvetica uses WinAnsi. Reject unsupported scripts instead
   // of substituting missing glyphs or rasterising unreadable text.
   const clean=r.text.replace(/\r\n?/g,'\n').replace(/\t/g,'    ');
   if(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(clean))fail('Unsupported control characters.');
   for(const token of clean.split(/(\n| +)/)){
    if(!token)continue;if(token==='\n'){newline();continue;}
    let w:number;
    try{w=font.widthOfTextAtSize(token,size)}catch{fail('Some characters are not supported by the built-in Latin-script font. This converter cannot convert Hindi or other unsupported scripts.')}
    if(w>maxWidth){for(const ch of token){const cw=font.widthOfTextAtSize(ch,size);if(width+cw>maxWidth&&width) newline();result[result.length-1].push({text:ch,font,width:cw});width+=cw;}}
    else {if(width+w>maxWidth&&width)newline();result[result.length-1].push({text:token,font,width:w});width+=w;}
   }
  }
  return result;
 }
 function print(line:Piece[],left:number,baseline:number,size:number){
  for(const item of line){page.drawText(item.text,{x:left,y:baseline,size,font:item.font,color:rgb(.09,.15,.22)});left+=item.width;}
 }
 const embedded=new Map<string,Awaited<ReturnType<typeof doc.embedPng>>>();let decodedPixels=0;
 const deadline=performance.now()+25000;
 for(const block of flow){
  abort(signal);await yieldUI();abort(signal);if(performance.now()>deadline)fail('Conversion took too long. Try a smaller file.');
  if(block.kind==='page'){next();continue;}
  if(block.kind==='text'){
   for(const line of lines(block.runs,PAGE_W-2*MARGIN,FONT_SIZE)){ensure(LINE);print(line,MARGIN,y-FONT_SIZE,FONT_SIZE);y-=LINE;}
   y-=5;continue;
  }
  if(block.kind==='image'){
   const path=images.get(block.id);if(!path)fail('Embedded picture relationship is missing.');
   let picture=embedded.get(path);
   if(!picture){
    if(embedded.size>=30)fail('At most 30 embedded pictures are supported.');
    const bytes=await pack.read(path,MAX_IMAGE,signal),info=imageKind(bytes);
    decodedPixels+=info.width*info.height;if(decodedPixels>24_000_000)fail('Combined embedded pictures exceed 24 megapixels.');
    // Decode with the browser and re-encode bounded pixels, never hand
    // compressed untrusted PNG streams directly to the PDF parser.
    let bitmap:ImageBitmap;
    try{bitmap=await createImageBitmap(new Blob([bytes.slice()],{type:info.kind==='png'?'image/png':'image/jpeg'}))}
    catch{fail('Browser could not decode an embedded picture.')}
    try{
     abort(signal);if(bitmap.width*bitmap.height>MAX_PIXELS||bitmap.width>8000||bitmap.height>8000)fail('Decoded image exceeds safety limits.');
     const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
     try{
      const ctx=canvas.getContext('2d');if(!ctx)fail('Canvas is unavailable.');
      ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0);
      const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(v=>v&&v.type==='image/jpeg'?resolve(v):reject(new Error('DOCX: Picture encoding failed.')),'image/jpeg',.94));
      abort(signal);picture=await doc.embedJpg(await blob.arrayBuffer());embedded.set(path,picture);
     }finally{canvas.width=canvas.height=1;}
    }finally{bitmap.close()}
   }
   const scale=Math.min(1,(PAGE_W-2*MARGIN)/picture.width,(PAGE_H-2*MARGIN-12)/picture.height);
   const w=picture.width*scale,h=picture.height*scale;ensure(h+8);
   page.drawImage(picture,{x:MARGIN,y:y-h,width:w,height:h});y-=h+8;continue;
  }
  const width=(PAGE_W-2*MARGIN)/block.rows[0].length,cellSize=10,cellLine=14;
  for(const row of block.rows){
   abort(signal);const cells=row.map(r=>lines(r,width-12,cellSize));
   const height=12+cellLine*Math.max(...cells.map(c=>c.length));
   ensure(height);
   for(let i=0;i<cells.length;i++){
    const x=MARGIN+i*width;
    page.drawRectangle({x,y:y-height,width,height,borderColor:rgb(.7,.75,.8),borderWidth:.6});
    cells[i].forEach((line,j)=>print(line,x+6,y-6-cellSize-j*cellLine,cellSize));
   }
   y-=height;
  }
  y-=8;
 }
 abort(signal);const bytes=await doc.save({useObjectStreams:false});abort(signal);
 if(bytes.length>30*MB)fail('Output exceeds 30 MB. Try a smaller document.');
 const pages=doc.getPageCount();
 return {blob:new Blob([new Uint8Array(bytes)],{type:'application/pdf'}),size:pages+' '+(pages===1?'page':'pages')+' · basic A4 conversion',ext:'pdf'};
}
