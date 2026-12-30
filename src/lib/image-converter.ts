// Local raster format conversion: no upload, fetch, storage, analytics or remote APIs.
// Based on native Canvas encoding and bounded PNG, JPEG and WebP container checks.
const MB=1_000_000, MAX_FILE=15*MB, MAX_OUTPUT=30*MB, MAX_PIXELS=16_000_000, MAX_EDGE=4096;
const fail=(message:string):never=>{throw new Error('Image conversion: '+message)};
type Format='image/jpeg'|'image/png'|'image/webp';
type Info={width:number;height:number;type:Format};
const check=(signal:AbortSignal)=>{if(signal.aborted)fail('Cancelled.')};
const tag=(b:Uint8Array,i:number,n=4)=>String.fromCharCode(...b.subarray(i,i+n));
const checkBounds=(width:number,height:number)=>{if(!width||!height||width>MAX_EDGE||height>MAX_EDGE||width*height>MAX_PIXELS)fail('Image exceeds 4096 pixels on an edge or 16 megapixels. Resize it first.');};
const pngSig=[137,80,78,71,13,10,26,10];
export function inspectImage(bytes:Uint8Array):Info{
 if(bytes.length<24||bytes.length>MAX_OUTPUT)fail('Choose one supported still JPG, PNG or WebP image.');
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 let width=0,height=0,type:Format;
 if(pngSig.every((x,i)=>bytes[i]===x)){
  type='image/png';let i=8,count=0,data=false,ended=false;
  while(i+12<=bytes.length){
   const len=v.getUint32(i),name=tag(bytes,i+4),next=i+12+len;
   if(next>bytes.length||++count>8192)fail('Damaged or excessive PNG chunks.');
   if(['acTL','fcTL','fdAT'].includes(name))fail('Animated PNG is not supported. No frame was discarded.');
   if(count===1){if(name!=='IHDR'||len!==13)fail('Invalid PNG header.');width=v.getUint32(i+8);height=v.getUint32(i+12);}
   if(name==='IDAT')data=true;
   if(name==='IEND'){if(len!==0||next!==bytes.length)fail('Invalid PNG ending.');ended=true;break;}
   i=next;
  }
  if(!ended||!data)fail('Incomplete PNG image.');
 }else if(bytes[0]===255&&bytes[1]===216){
  type='image/jpeg';let i=2,count=0;
  if(bytes.at(-2)!==255||bytes.at(-1)!==217)fail('Incomplete JPEG image.');
  while(i+3<bytes.length){
   if(bytes[i++]!==255)fail('Damaged JPEG header.');
   while(bytes[i]===255)i++;
   const marker=bytes[i++];if(marker===217||marker===218)break;
   if(marker===216||marker===1||(marker>=208&&marker<=215))continue;
   if(i+2>bytes.length||++count>8192)fail('Invalid JPEG segment.');
   const len=v.getUint16(i);if(len<2||i+len>bytes.length)fail('Invalid JPEG segment length.');
   if(marker===226&&len>=6&&tag(bytes,i+2,4)==='MPF\0')fail('Multi-picture JPEG is not supported.');
   if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)){
    if(len<7||width)fail('Invalid or multiple JPEG frames.');
    height=v.getUint16(i+3);width=v.getUint16(i+5);
   }i+=len;
  }
 }else if(tag(bytes,0)==='RIFF'&&tag(bytes,8)==='WEBP'){
  type='image/webp';if(v.getUint32(4,true)+8!==bytes.length)fail('Damaged WebP container.');
  let i=12,count=0,images=0,extended=false,iw=0,ih=0;
  const le24=(at:number)=>bytes[at]|bytes[at+1]<<8|bytes[at+2]<<16;
  while(i+8<=bytes.length){
   const name=tag(bytes,i),len=v.getUint32(i+4,true),start=i+8,next=start+len+(len%2);
   if(next>bytes.length||++count>8192)fail('Damaged or excessive WebP chunks.');
   if(name==='ANIM'||name==='ANMF')fail('Animated WebP is not supported. No frame was discarded.');
   if(name==='VP8X'){
    if(extended||count!==1||len!==10)fail('Invalid extended WebP header.');
    if(bytes[start]&2)fail('Animated WebP is not supported. No frame was discarded.');
    extended=true;width=le24(start+4)+1;height=le24(start+7)+1;
   }else if(name==='VP8 '){
    if(len<10||tag(bytes,start+3,3)!=='\x9d\x01\x2a'||bytes[start]&1)fail('Invalid WebP frame.');
    iw=v.getUint16(start+6,true)&0x3fff;ih=v.getUint16(start+8,true)&0x3fff;images++;
   }else if(name==='VP8L'){
    if(len<5||bytes[start]!==0x2f)fail('Invalid lossless WebP frame.');
    const bits=v.getUint32(start+1,true);iw=(bits&0x3fff)+1;ih=((bits>>>14)&0x3fff)+1;images++;
   }
   if(images>1)fail('Multiple WebP frames are not supported.');
   i=next;
  }
  if(i!==bytes.length||images!==1||!iw||!ih)fail('Incomplete WebP image.');
  if(extended&&(width!==iw||height!==ih))fail('WebP frame dimensions do not match the canvas.');
  if(!extended){width=iw;height=ih;}
 }else fail('Choose a valid still JPG, PNG or WebP image.');
 checkBounds(width,height);return{width,height,type};
}
function encode(canvas:HTMLCanvasElement,type:Format,quality?:number):Promise<Blob>{
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob&&blob.type===type?resolve(blob):reject(new Error('Image conversion: This browser cannot encode the selected format.')),type,quality));
}
export async function supportsWebP(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
 try{const blob=await encode(canvas,'image/webp',.8);return inspectImage(new Uint8Array(await blob.arrayBuffer())).type==='image/webp';}
 catch{return false;}finally{canvas.width=canvas.height=1;}
}
const extension=(type:Format)=>type==='image/jpeg'?'jpg':type==='image/png'?'png':'webp';
export async function convertImage(file:File,type:Format,quality:number,background:string,signal:AbortSignal,maxEdge?:number,maxKB?:number){
 check(signal);if(file.size<1||file.size>MAX_FILE)fail('Choose a file between 1 byte and 15 MB.');
 if(!['image/jpeg','image/png','image/webp'].includes(type)||!Number.isInteger(quality)||quality<1||quality>100||!['#ffffff','#000000'].includes(background)||(maxEdge!==undefined&&(!Number.isInteger(maxEdge)||maxEdge<1||maxEdge>MAX_EDGE))||(maxKB!==undefined&&(!Number.isInteger(maxKB)||maxKB<1||maxKB>30000)))fail('Choose a valid format, quality and JPEG background.');
 const bytes=new Uint8Array(await file.arrayBuffer());check(signal);const info=inspectImage(bytes);
 if(info.type===type)fail('Choose a different output format, or use the resize/compress tool.');
 let bitmap:ImageBitmap;
 try{bitmap=await createImageBitmap(new Blob([bytes],{type:info.type}),{imageOrientation:'from-image'})}
 catch{fail('The browser could not decode the selected still image.');}
 const canvas=document.createElement('canvas');
 try{
  check(signal);const originalWidth=bitmap.width,originalHeight=bitmap.height;checkBounds(originalWidth,originalHeight);
  if(!((originalWidth===info.width&&originalHeight===info.height)||(originalWidth===info.height&&originalHeight===info.width)))fail('Decoded image dimensions do not match its header.');
  const scale=Math.min(1,(maxEdge||MAX_EDGE)/Math.max(originalWidth,originalHeight)),width=Math.max(1,Math.round(originalWidth*scale)),height=Math.max(1,Math.round(originalHeight*scale));
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');if(!ctx)fail('Canvas is unavailable.');
  if(type==='image/jpeg'){ctx.fillStyle=background;ctx.fillRect(0,0,width,height);}
  ctx.drawImage(bitmap,0,0,width,height);
  const limit=maxKB===undefined?undefined:maxKB*1000;
  let selectedQuality=quality,blob=await encode(canvas,type,type==='image/png'?undefined:quality/100);check(signal);
  if(limit!==undefined&&blob.size>limit){
   if(type==='image/png')fail('The PNG cannot reach this KB limit at these dimensions. Choose a smaller maximum edge or use JPG/WebP.');
   let low=1,high=quality-1,best=await encode(canvas,type,.01);check(signal);
   if(best.size>limit)fail('The selected format cannot reach this KB limit at these dimensions. Choose a smaller maximum edge or larger KB limit.');
   selectedQuality=1;
   while(low<=high){const q=Math.floor((low+high)/2),trial=await encode(canvas,type,q/100);check(signal);if(trial.size<=limit){best=trial;selectedQuality=q;low=q+1}else high=q-1;}
   blob=best;
  }
  if(blob.size<1||blob.size>MAX_OUTPUT)fail('Converted output exceeds the 30 MB safety limit.');
  const output=inspectImage(new Uint8Array(await blob.arrayBuffer()));check(signal);
  if(output.type!==type||output.width!==width||output.height!==height)fail('The encoded image does not match the requested format or dimensions.');
  return{blob,width,height,ext:extension(type),source:extension(info.type),inputBytes:file.size,selectedQuality:type==='image/png'?null:selectedQuality};
 }finally{bitmap.close();canvas.width=canvas.height=1;}
}
export function startConverter(){
 const root=document.querySelector<HTMLElement>('[data-image-converter]');if(!root)return;
 const el=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
 const form=el<HTMLFormElement>('converter-form'),file=el<HTMLInputElement>('converter-file'),format=el<HTMLSelectElement>('converter-format'),quality=el<HTMLInputElement>('converter-quality'),qualityText=el<HTMLOutputElement>('converter-quality-value'),bg=el<HTMLSelectElement>('converter-background'),maxEdge=el<HTMLInputElement>('converter-max-edge'),maxKB=el<HTMLInputElement>('converter-max-kb');
 const run=el<HTMLButtonElement>('converter-run'),status=el<HTMLElement>('converter-status'),output=el<HTMLElement>('converter-output'),preview=el<HTMLImageElement>('converter-preview'),download=el<HTMLAnchorElement>('converter-download'),details=el<HTMLElement>('converter-details'),jpegOptions=el<HTMLElement>('converter-jpeg-options'),qualityOptions=el<HTMLElement>('converter-quality-options'),webpOption=el<HTMLOptionElement>('format-webp');
 let current=0,controller:AbortController|undefined,url:string|undefined,busy=false;
 const controls=[file,format,quality,bg,maxEdge,maxKB,run];
 function tell(message:string,error=false){status.textContent=message;status.classList.toggle('error',error);}
 function clearOutput(){if(url)URL.revokeObjectURL(url);url=undefined;preview.removeAttribute('src');download.removeAttribute('href');details.textContent='';output.hidden=true;}
 function updateOptions(){qualityText.value=quality.value+'%';qualityOptions.hidden=format.value==='image/png';jpegOptions.hidden=format.value!=='image/jpeg';}
 function cancel(){current++;controller?.abort();controller=undefined;busy=false;for(const control of controls)control.disabled=false;clearOutput();}
 const initial=()=>{updateOptions();tell('Choose one still JPG, PNG or WebP image to get started.');};
 supportsWebP().then(supported=>{if(supported)webpOption.disabled=false;else webpOption.textContent='WebP (not supported by this browser)';});
 form.addEventListener('input',event=>{if(busy)return;clearOutput();updateOptions();if(event.target===file)tell(file.files?.length?'Image selected. Choose an output format and convert.':'Choose an image to get started.');else if(file.files?.length)tell('Settings updated. Ready to convert.');});
 form.addEventListener('reset',()=>{cancel();setTimeout(initial,0);});
 window.addEventListener('pagehide',()=>{cancel();file.value='';initial();});
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(busy||!file.files||file.files.length!==1)return;
  clearOutput();busy=true;const generation=++current;controller=new AbortController();const signal=controller.signal;for(const control of controls)control.disabled=true;
  tell('Converting on your device…');
  try{
   const result=await convertImage(file.files[0],format.value as Format,Number(quality.value),bg.value,signal,maxEdge.value===''?undefined:Number(maxEdge.value),maxKB.value===''?undefined:Number(maxKB.value));
   if(signal.aborted||generation!==current)return;
   url=URL.createObjectURL(result.blob);preview.src=url;download.href=url;download.download='sarkarpe-converted.'+result.ext;
   details.textContent=result.source.toUpperCase()+' → '+result.ext.toUpperCase()+' · '+result.width+' × '+result.height+' px · '+(result.inputBytes/1000).toFixed(2)+' KB → '+(result.blob.size/1000).toFixed(2)+' KB'+(result.selectedQuality===null?'':' · encoded quality setting '+result.selectedQuality+'%');
   output.hidden=false;tell('Ready. Preview and download the converted image.');
  }catch(error){
   if(generation!==current||signal.aborted)return;const message=error instanceof Error?error.message:'';
   tell(message.startsWith('Image conversion: ')?message.slice(18):'Unable to convert this file. Try a smaller supported still image.',true);
  }finally{if(generation===current){busy=false;controller=undefined;for(const control of controls)control.disabled=false;}}
 });
 initial();
}
