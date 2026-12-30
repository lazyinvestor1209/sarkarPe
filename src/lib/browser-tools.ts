// Browser-only processing. No fetch/upload, no storage, no external analysis.
// Lazy PDF import keeps the homepage and image-only route bundles small.
import {hindiToolStatus,hindiToolSize} from './hindi-tool-status';
import {mountJoinCrop,drawCrop,type JoinChoices} from './join-crop';
const MB=1_000_000, MAX_IMAGE=15*MB, MAX_TOTAL=30*MB, MAX_PIXELS=24_000_000, MAX_DIM=4096, MAX_PAGES=200;
const fail=(message:string):never=>{throw new Error(message)};
const checkAbort=(signal:AbortSignal)=>{if(signal.aborted)fail('Processing cancelled.');};
const safeInteger=(value:string,min:number,max:number,name:string):number|undefined=>{
 if(value.trim()==='')return undefined;
 const n=Number(value);
 if(!Number.isSafeInteger(n)||n<min||n>max)fail(name+' must be a whole number between '+min+' and '+max+'.');
 return n;
};
function imageInfo(bytes:Uint8Array):{width:number;height:number;type:string}{
 if(bytes.length<24)fail('The selected image is invalid.');
 let width=0,height=0,type='';
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if([137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n)&&String.fromCharCode(...bytes.slice(12,16))==='IHDR'){
  width=v.getUint32(16);height=v.getUint32(20);type='image/png';
 }else if(bytes[0]===255&&bytes[1]===216){
  type='image/jpeg';let i=2;
  while(i+3<bytes.length){
   if(bytes[i++]!==255)break;while(bytes[i]===255)i++;
   const marker=bytes[i++];
   if(marker===217||marker===218)break;
   if(marker===216||marker===1||(marker>=208&&marker<=215))continue;
   if(i+2>bytes.length)break;const len=v.getUint16(i);
   if(len<2||i+len>bytes.length)break;
   if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)&&len>=7){
    height=v.getUint16(i+3);width=v.getUint16(i+5);break;
   }i+=len;
  }
 }
 if(!width||!height||!type)fail('Choose a valid JPG or PNG image.');
 if(width*height>MAX_PIXELS||width>12000||height>12000)fail('Image is too large to process safely (24 megapixel limit).');
 return {width,height,type};
}
async function loadBitmap(file:File):Promise<ImageBitmap>{
 if(file.size<1||file.size>MAX_IMAGE)fail('Each image must be between 1 byte and 15 MB.');
 const bytes=new Uint8Array(await file.arrayBuffer()),info=imageInfo(bytes);
 try{return await createImageBitmap(new Blob([bytes],{type:info.type}),{imageOrientation:'from-image'})}
 catch{fail('This browser could not decode the image. Try a supported JPG or PNG.')}
}
function dimensions(img:ImageBitmap,w?:number,h?:number):[number,number]{
 if(w&&h)return [w,h];
 if(w)return [w,Math.max(1,Math.round(w*img.height/img.width))];
 if(h)return [Math.max(1,Math.round(h*img.width/img.height)),h];
 const scale=Math.min(1,MAX_DIM/img.width,MAX_DIM/img.height);
 return [Math.max(1,Math.round(img.width*scale)),Math.max(1,Math.round(img.height*scale))];
}
function fittedCanvas(img:ImageBitmap,w:number,h:number,type:string){
 if(w>MAX_DIM||h>MAX_DIM)fail('Output dimensions exceed 4096 px. Use smaller values.');
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d');if(!ctx)fail('Canvas is not available on this device.');
 if(type==='image/jpeg'){ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);}
 const scale=Math.min(w/img.width,h/img.height), dw=Math.max(1,Math.round(img.width*scale)),dh=Math.max(1,Math.round(img.height*scale));
 ctx.drawImage(img,Math.floor((w-dw)/2),Math.floor((h-dh)/2),dw,dh);
 return canvas;
}
function toBlob(canvas:HTMLCanvasElement,type:string,quality?:number):Promise<Blob>{
 return new Promise((resolve,reject)=>canvas.toBlob(b=>b&&b.type===type?resolve(b):reject(new Error('The browser could not encode this output format.')),type,quality));
}
async function compressCanvas(canvas:HTMLCanvasElement,type:string,target?:number):Promise<Blob|null>{
 let blob=await toBlob(canvas,type,.94);
 if(!target||blob.size<=target)return blob;
 if(type!=='image/jpeg')return null; // PNG is lossless, quality is ignored.
 let low=.12,high=.94,best:Blob|null=null;
 const smallest=await toBlob(canvas,type,low);if(smallest.size>target)return null;best=smallest;
 for(let i=0;i<9;i++){const mid=(low+high)/2,b=await toBlob(canvas,type,mid);if(b.size<=target){low=mid;best=b;}else high=mid;}
 return best;
}
async function processImage(file:File,width: number|undefined,height:number|undefined,target:number|undefined,type:string,signal:AbortSignal){
 // Optional auto-reduction only when no dimension constraint was provided.
 checkAbort(signal);const img=await loadBitmap(file);let [w,h]=dimensions(img,width,height),result:Blob|null=null;
 try{
  checkAbort(signal);
  for(let attempt=0;attempt<12;attempt++){
   checkAbort(signal);const canvas=fittedCanvas(img,w,h,type);
   try{result=await compressCanvas(canvas,type,target)}finally{canvas.width=canvas.height=1;}
   checkAbort(signal);if(result)break;if(width||height||w===1&&h===1)break;
   w=Math.max(1,Math.floor(w*.8));h=Math.max(1,Math.floor(h*.8));
  }
  if(!result||(target&&result.size>target))fail('The selected dimensions or format cannot reach that size limit. Increase the KB limit, choose JPEG or use smaller dimensions.');
  return {blob:result,size:w+' × '+h+' px',ext:type==='image/jpeg'?'jpg':'png'};
 }finally{img.close()}
}
async function joinPhotoSignature(photo:File,signature:File,w:number,h:number,target:number|undefined,type:string,signal:AbortSignal,choices:JoinChoices){
 checkAbort(signal);if(w<1||h<4||w>MAX_DIM||h>MAX_DIM)fail('Choose dimensions with height at least 4 px and no dimension above 4096 px.');
 const photoBitmap=await loadBitmap(photo);let sigBitmap:ImageBitmap|undefined,canvas:HTMLCanvasElement|undefined;
 try{
  checkAbort(signal);sigBitmap=await loadBitmap(signature);checkAbort(signal);
  canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');if(!ctx)fail('Canvas is not available on this device.');
  if(type==='image/jpeg'||!choices.transparent){ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);}
  const top=Math.floor(h*.75);
  drawCrop(ctx,photoBitmap,w,top,0,choices.photo);drawCrop(ctx,sigBitmap,w,h-top,top,choices.signature);
  const blob=await compressCanvas(canvas,type,target);checkAbort(signal);
  if(!blob||target&&blob.size>target)fail('The selected dimensions or format cannot reach that size limit. Increase the KB limit, choose JPEG or use smaller dimensions.');
  return {blob,size:w+' × '+h+' px',ext:type==='image/jpeg'?'jpg':'png'};
 }finally{photoBitmap.close();sigBitmap?.close();if(canvas)canvas.width=canvas.height=1;}
}
async function workerPdf(mode:string,files:File[],range:string,signal:AbortSignal,target?:number){
 checkAbort(signal);
 if(typeof Worker==='undefined')fail('This browser cannot safely process PDF files. Try a recent browser.');
 return new Promise<{blob:Blob;size:string;ext:string}>((resolve,reject)=>{
  const worker=new Worker(new URL('./pdf-worker.ts',import.meta.url),{type:'module'});
  const cancel=()=>{finish();reject(new Error('Processing cancelled.'))};
  const timer=setTimeout(()=>{finish();reject(new Error('PDF processing exceeded the time limit. Try a smaller trusted PDF.'))},25000);
  const finish=()=>{clearTimeout(timer);signal.removeEventListener('abort',cancel);worker.terminate()};
  signal.addEventListener('abort',cancel,{once:true});
  if(signal.aborted){cancel();return;}
  worker.onmessage=e=>{finish();const value=e.data;if(value?.ok&&value.bytes instanceof ArrayBuffer){resolve({blob:new Blob([value.bytes],{type:'application/pdf'}),size:value.pages+' '+(value.pages===1?'page':'pages'),ext:'pdf'});}else reject(new Error(value?.message||'Unable to prepare PDF.'));};
  worker.onerror=()=>{finish();reject(new Error('The PDF could not be processed safely.'));};
  // Transfer File handles within this browser only. No network request carries file data.
  worker.postMessage({mode,files,range,target});
 });
}
async function processPdf(mode:string,files:File[],range:string,signal:AbortSignal,target?:number){
 checkAbort(signal);
 if(!files.length||files.length>10||files.reduce((n,f)=>n+f.size,0)>MAX_TOTAL)fail('Select up to 10 files, with no more than 30 MB total.');
 if(mode==='merge-pdf'&&files.length<2)fail('Select at least two PDF files to merge.');
 if((mode==='split-pdf'||mode==='compress-pdf')&&files.length!==1)fail('Select exactly one PDF.');
 if(mode!=='image-to-pdf')return workerPdf(mode,files,range,signal,target);
 const {PDFDocument}=await import('pdf-lib'); // local build asset only, generated image inputs
 checkAbort(signal);
 const out=await PDFDocument.create();
 out.setTitle('SarkarPe prepared document');out.setAuthor('');out.setSubject('Prepared locally in browser');out.setCreator('SarkarPe document tools');
 let total=0;
 for(const file of files){
   checkAbort(signal);const img=await loadBitmap(file);
   try{
    checkAbort(signal);
    const [w,h]=dimensions(img),canvas=fittedCanvas(img,w,h,'image/jpeg'),blob=await toBlob(canvas,'image/jpeg',.93);canvas.width=canvas.height=1;
    checkAbort(signal);const embedded=await out.embedJpg(await blob.arrayBuffer());
    const page=out.addPage([595.28,841.89]), fit=Math.min((595.28-48)/w,(841.89-48)/h),dw=w*fit,dh=h*fit;
    page.drawImage(embedded,{x:(595.28-dw)/2,y:(841.89-dh)/2,width:dw,height:dh});total++;
   }finally{img.close()}
 }
 checkAbort(signal);const output=await out.save({useObjectStreams:false});checkAbort(signal);
 if(output.byteLength>60*MB)fail('Output exceeds the 60 MB safety limit. Use smaller input files.');
 return {blob:new Blob([new Uint8Array(output)],{type:'application/pdf'}),size:total+' '+(total===1?'page':'pages'),ext:'pdf'};
}
export function startTool(){
 const root=document.querySelector<HTMLElement>('[data-tool]');if(!root)return;
 const mode=root.dataset.tool||'', form=document.querySelector<HTMLFormElement>('#tool-form')!, input=document.querySelector<HTMLInputElement>('#file-input')!;
 const output=document.querySelector<HTMLElement>('#tool-output')!,status=document.querySelector<HTMLElement>('#tool-status')!,details=document.querySelector<HTMLElement>('#output-details')!,preview=document.querySelector<HTMLImageElement>('#output-preview')!,download=document.querySelector<HTMLAnchorElement>('#download-output')!;
 const second=document.querySelector<HTMLInputElement>('#signature-input');
 const pdfPreview=document.querySelector<HTMLAnchorElement>('#pdf-preview');
 const textPreview=document.querySelector<HTMLTextAreaElement>('#extracted-text'),confirmText=document.querySelector<HTMLInputElement>('#confirm-extracted');
 let pendingDocx:Blob|undefined;
 const get=(id:string)=>(document.getElementById(id) as HTMLInputElement|HTMLSelectElement|null)?.value??'';
 let url:string|undefined,busy=false,generation=0,controller:AbortController|undefined;
 const controls=Array.from(form.querySelectorAll<HTMLInputElement|HTMLSelectElement|HTMLButtonElement>('input,select,button'));
 function cancelRun(){generation++;controller?.abort();controller=undefined;busy=false;for(const control of controls)control.disabled=false;}
 function clear(){if(url)URL.revokeObjectURL(url);url=undefined;output.hidden=true;preview.hidden=true;preview.removeAttribute('src');download.removeAttribute('href');pdfPreview?.removeAttribute('href');details.textContent='';pendingDocx=undefined;if(textPreview)textPreview.value='';if(confirmText)confirmText.checked=false;if(mode==='pdf-to-word')download.hidden=true;}
 const crop=mode==='join-photo-signature'?mountJoinCrop(root,loadBitmap,clear):undefined;
 const hi=document.documentElement.lang==='hi';
 function tell(message:string,error=false){status.textContent=hi?hindiToolStatus(message):message;status.classList.toggle('error',error)}
 const initial=()=>tell('Choose '+(second?'a photo and signature':mode.includes('image')||mode==='signature'?'an image or supported files':mode==='word-to-pdf'?'a DOCX file':'PDF file(s)')+' to get started.');
 input.addEventListener('change',()=>{clear();const selected=Array.from(input.files??[]);tell(selected.length?selected.length+' file(s) selected. Ready to process locally.':'Choose a file to get started.');});
 second?.addEventListener('change',()=>{clear();tell(second.files?.length?'Signature selected. Ready to process locally.':'Choose a signature to get started.');});
 for(const button of root.querySelectorAll<HTMLButtonElement>('[data-kb]'))button.addEventListener('click',()=>{const kb=document.querySelector<HTMLInputElement>('#max-kb');if(kb){kb.value=button.dataset.kb||'';clear();tell('Maximum file size set to '+kb.value+' KB.');}});
 form.addEventListener('input',e=>{if(e.target!==input)clear()});
 confirmText?.addEventListener('change',()=>{
  if(url)URL.revokeObjectURL(url);url=undefined;download.removeAttribute('href');download.hidden=true;
  if(confirmText.checked&&pendingDocx){url=URL.createObjectURL(pendingDocx);download.href=url;download.download='sarkarpe-output.docx';download.hidden=false;tell('Download available. Keep and verify your original PDF.');}
  else tell('Review the full extracted text and confirm before downloading.');
 });
 form.addEventListener('reset',()=>{cancelRun();crop?.clear();clear();initial()});
 window.addEventListener('pagehide',()=>{
  cancelRun();
  input.value='';if(second)second.value='';crop?.clear();clear();initial();
 });
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(busy||!form.reportValidity())return;clear();busy=true;
  const run=++generation;controller=new AbortController();const signal=controller.signal;
  const selected=Array.from(input.files??[]);
  const width=get('img-width'),height=get('img-height'),kb=get('max-kb'),format=get('format'),range=get('page-range');
  for(const control of controls)if(control.id!=='reset-tool')control.disabled=true;
  tell('Processing on your device…');
  try{
   let result;
   if(mode==='join-photo-signature'){
    if(selected.length!==1||second?.files?.length!==1)fail('Choose exactly one photograph and one signature.');
    if(!['image/jpeg','image/png'].includes(format))fail('Choose JPEG or PNG.');
    if(selected[0].size+second!.files![0].size>MAX_TOTAL)fail('Select files with no more than 30 MB total.');
    const w=safeInteger(width,1,MAX_DIM,'Width'),h=safeInteger(height,4,MAX_DIM,'Height'),max=safeInteger(kb,1,15000,'Maximum KB');
    if(!w||!h)fail('Enter both output dimensions.');
    await crop!.waitForPreview();checkAbort(signal);
    result=await joinPhotoSignature(selected[0],second!.files![0],w,h,max?max*1000:undefined,format,signal,crop!.snapshot());
   }else if(['resize-image','compress-image','signature'].includes(mode)){
    if(selected.length!==1)fail('Choose exactly one image.');
    if(!['image/jpeg','image/png'].includes(format))fail('Choose JPEG or PNG.');
    const w=safeInteger(width,1,MAX_DIM,'Width'),h=safeInteger(height,1,MAX_DIM,'Height'),max=safeInteger(kb,1,15000,'Maximum KB');
    if(mode==='compress-image'&&!max)fail('Enter a maximum size in KB.');
    result=await processImage(selected[0],w,h,max?max*1000:undefined,format,signal);
   }else if(mode==='word-to-pdf'){
    if(selected.length!==1)fail('Choose exactly one DOCX file.');
    const {convertDocx}=await import('./docx-to-pdf');
    checkAbort(signal);result=await convertDocx(selected[0],signal);
   }else if(mode==='pdf-to-word'){
    if(selected.length!==1)fail('Choose exactly one PDF.');
    const {pdfToWord}=await import('./pdf-to-word');
    checkAbort(signal);result=await pdfToWord(selected[0],signal);
   }else{
    if(!['image-to-pdf','merge-pdf','split-pdf','compress-pdf'].includes(mode))fail('This tool is not available.');
    const max=mode==='compress-pdf'?safeInteger(kb,1,30000,'Maximum KB'):undefined;
    if(mode==='compress-pdf'&&!max)fail('Enter a maximum size in KB.');
    result=await processPdf(mode,selected,range,signal,max?max*1000:undefined);
   }
   if(run!==generation||signal.aborted)return;
   if(mode==='pdf-to-word'&&'previewText' in result&&textPreview){
    pendingDocx=result.blob;textPreview.value=result.previewText;download.hidden=true;
   }else{url=URL.createObjectURL(result.blob);download.href=url;download.download='sarkarpe-output.'+result.ext;}
   details.textContent=(hi?hindiToolSize(result.size):result.size)+' · '+(result.blob.size/1000).toFixed(2)+' KB ('+result.blob.size+(hi?' बाइट)':' bytes)');
   if(pdfPreview&&mode==='word-to-pdf')pdfPreview.href=url!;
   if(result.ext==='png'||result.ext==='jpg'){preview.src=url!;preview.hidden=false;}
   output.hidden=false;tell(mode==='pdf-to-word'?'Review the full extracted text and confirm before downloading.':'Ready. Download the output and verify the official requirements.');
  }catch(error){
   if(run!==generation||signal.aborted)return;
   clear();
   // Only our own validated messages are meaningful. Library errors may expose
   // document details; show a fixed generic message for unexpected failures.
   const msg=error instanceof Error?error.message:'';
   const safe=/^(PDF to Word: |DOCX: |The selected|Choose |Each |Image is too|Output dimensions|Canvas is |This browser|The browser|Enter |Use |Page range|Do not repeat|The PDF|The selected output|PDF file|Select |Combined output|Output exceeds|PDF processing|Width must|Height must|Maximum KB must|This tool)/.test(msg);
   tell(safe?msg:'Unable to prepare this file. Try a smaller supported file or different settings.',true);
  }finally{if(run===generation){busy=false;controller=undefined;for(const control of controls)control.disabled=false;}}
 });
}
