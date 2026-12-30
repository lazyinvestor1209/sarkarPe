// A visual aid for one already-validated, ordinary local PDF page.
// Lazy-loaded only by an explicit Preview action; no viewer, URL fetch,
// document text extraction, annotation UI, scripting, upload or persistence.
import {getDocument,PDFWorker,version,AnnotationMode,type PDFDocumentLoadingTask,type RenderTask} from 'pdfjs-dist';
import workerAsset from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
export const PREVIEW_MAX_EDGE=768;
const nonempty=(value:unknown)=>value instanceof Map||value instanceof Set?value.size>0:Array.isArray(value)?value.length>0:!!value;
export async function previewPDFPage(file:File,pageIndex:number,turn:number,expectedPages:number,signal:AbortSignal):Promise<HTMLCanvasElement>{
 if(signal.aborted)throw Error('Preview cancelled.');
 if(version!=='6.5.438'||typeof Worker==='undefined'||!Number.isSafeInteger(pageIndex)||pageIndex<0||!Number.isSafeInteger(expectedPages)||expectedPages<1||expectedPages>120||pageIndex>=expectedPages||![0,90,180,270].includes(turn)||file.size<5||file.size>30_000_000)throw Error('A local preview is unavailable for this file.');
 const bytes=new Uint8Array(await file.arrayBuffer());
 if(signal.aborted)throw Error('Preview cancelled.');
 if(String.fromCharCode(...bytes.slice(0,5))!=='%PDF-')throw Error('Choose a valid PDF.');
 const absolute=new URL(workerAsset,location.href);
 if(absolute.origin!==location.origin||!['http:','https:'].includes(absolute.protocol))throw Error('The local preview worker is unavailable.');
 const nativeWorker=new Worker(absolute.href,{type:'module'});
 let worker:PDFWorker|undefined,task:PDFDocumentLoadingTask|undefined,renderTask:RenderTask|undefined,canvas:HTMLCanvasElement|undefined,closed=false,completed=false;
 const close=()=>{if(closed)return;closed=true;try{renderTask?.cancel()}catch{}nativeWorker.terminate();try{worker?.destroy()}catch{}if(task)void task.destroy().catch(()=>{})};
 let stop:(reason:Error)=>void=()=>{};
 const stopped=new Promise<never>((_,reject)=>{stop=reject});
 const cancel=()=>{close();stop(Error('Preview cancelled.'))};
 const workerError=()=>{close();stop(Error('The local preview worker failed.'))};
 signal.addEventListener('abort',cancel,{once:true});nativeWorker.addEventListener('error',workerError,{once:true});
 const timeout=setTimeout(()=>{close();stop(Error('Preview exceeded the 25-second limit. Try a smaller trusted file.'))},25000);
 if(signal.aborted)cancel();
 const ensure=()=>{if(signal.aborted||closed)throw Error('Preview cancelled.')};
 const work=async()=>{
  ensure();worker=PDFWorker.create({port:nativeWorker});
  task=getDocument({data:bytes,worker,disableRange:true,disableStream:true,disableAutoFetch:true,
   useWorkerFetch:false,useWasm:false,stopAtErrors:true,disableFontFace:true,useSystemFonts:false,
   enableXfa:false,isEvalSupported:false,enableScripting:false,isOffscreenCanvasSupported:false,
   isImageDecoderSupported:false,maxImageSize:12_000_000});
  task.onPassword=()=>{close();stop(Error('Protected PDF previews are not supported.'))};
  const pdf=await task.promise;ensure();
  if(pdf.numPages!==expectedPages||pdf.isPureXfa)throw Error('The PDF page list could not be verified.');
  const {info}=await pdf.getMetadata(),meta=info as Record<string,unknown>;ensure();
  if(meta.EncryptFilterName||meta.IsAcroFormPresent||meta.IsXFAPresent||meta.IsSignaturesPresent||meta.IsCollectionPresent)throw Error('Protected or interactive PDF preview is not supported.');
  if(nonempty(await pdf.getJSActions())||nonempty(await pdf.getOpenAction())||nonempty(await pdf.getFieldObjects())||nonempty(await pdf.getAttachments()))throw Error('Interactive PDF preview is not supported.');
  const layers=await pdf.getOptionalContentConfig({intent:'display'});ensure();
  if(!layers[Symbol.iterator]().next().done)throw Error('Layered PDF preview is not supported.');
  const page=await pdf.getPage(pageIndex+1);ensure();
  if(nonempty(await page.getJSActions())||(await page.getAnnotations({intent:'any'})).length)throw Error('Annotated PDF preview is not supported.');
  const rotation=((page.rotate+turn)%360+360)%360;
  const natural=page.getViewport({scale:1,rotation});
  if(!Number.isFinite(natural.width)||!Number.isFinite(natural.height)||natural.width<=0||natural.height<=0||natural.width>14400||natural.height>14400)throw Error('The PDF uses unsupported preview dimensions.');
  const viewport=page.getViewport({scale:Math.min(2,PREVIEW_MAX_EDGE/Math.max(natural.width,natural.height)),rotation});
  canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.min(PREVIEW_MAX_EDGE,Math.ceil(viewport.width)));canvas.height=Math.max(1,Math.min(PREVIEW_MAX_EDGE,Math.ceil(viewport.height)));
  ensure();renderTask=page.render({canvas,viewport,annotationMode:AnnotationMode.DISABLE,background:'#FFFFFF',intent:'display'});
  await renderTask.promise;ensure();renderTask=undefined;page.cleanup();completed=true;return canvas;
 };
 try{return await Promise.race([work(),stopped])}
 catch(error){if(signal.aborted)throw Error('Preview cancelled.');if(error instanceof Error&&/^(Preview |Protected |Interactive |Layered |Annotated |The PDF )/.test(error.message))throw error;throw Error('Could not render this page preview safely. Use the page numbers and verify your downloaded PDF.')}
 finally{clearTimeout(timeout);signal.removeEventListener('abort',cancel);nativeWorker.removeEventListener('error',workerError);close();if(canvas&&!completed){canvas.width=0;canvas.height=0}}
}
