/// <reference lib="webworker" />
import {PDFDocument} from 'pdf-lib';
import {pageIndices} from './pdf-range';
const MAX_BYTES=30_000_000,MAX_PAGES=200;
const fail=(message:string):never=>{throw new Error(message)};
self.onmessage=async(event:MessageEvent)=>{
 try{
  const {mode,files,range}=event.data as {mode:string;files:File[];range:string};
  if(!Array.isArray(files)||files.length<1||files.length>10||files.reduce((n,f)=>n+f.size,0)>MAX_BYTES)fail('Select up to 10 files and 30 MB total.');
  if(mode==='merge-pdf'&&files.length<2||mode==='split-pdf'&&files.length!==1||!['merge-pdf','split-pdf'].includes(mode))fail('Select the correct number of PDF files.');
  const out=await PDFDocument.create();out.setTitle('SarkarPe prepared document');out.setAuthor('');out.setCreator('SarkarPe document tools');
  let total=0;
  for(const file of files){
   if(file.size<5||file.size>MAX_BYTES)fail('PDF file is empty or too large.');
   const bytes=new Uint8Array(await file.arrayBuffer());
   if(String.fromCharCode(...bytes.slice(0,5))!=='%PDF-')fail('Choose a valid PDF file.');
   let pdf:PDFDocument;
   try{pdf=await PDFDocument.load(bytes,{ignoreEncryption:false,updateMetadata:false})}
   catch{fail('The PDF is damaged, encrypted or unsupported. Use a trusted unencrypted PDF.')}
   const count=pdf.getPageCount();if(count<1||count>MAX_PAGES)fail('Each PDF must have between 1 and 200 pages.');
   const indices=mode==='split-pdf'?pageIndices(range,count):pdf.getPageIndices();
   total+=indices.length;if(total>MAX_PAGES)fail('Combined output exceeds 200 pages.');
   for(const page of await out.copyPages(pdf,indices))out.addPage(page);
  }
  const bytes=await out.save({useObjectStreams:false});if(bytes.byteLength>60_000_000)fail('Output exceeds 60 MB. Use smaller input files.');
  const payload=new Uint8Array(bytes).buffer;
  self.postMessage({ok:true,bytes:payload,pages:total},[payload]);
 }catch(error){
  const msg=error instanceof Error?error.message:'';
  const safe=/^(Select |PDF file|Choose |The PDF|Each PDF|Enter |Use |Page range|Do not repeat|The selected output|Combined output|Output exceeds)/.test(msg);
  self.postMessage({ok:false,message:safe?msg:'The PDF could not be processed safely.'});
 }
};
