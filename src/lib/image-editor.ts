// A bounded local-only image canvas. Existing resize/converter tools are unchanged.
import {inspectImage} from './image-converter';
const MAX_FILE=15_000_000,MAX_EDGE=4096,MAX_PIXELS=16_000_000,MAX_OUTPUT=30_000_000,PREVIEW_EDGE=600;
type Output='image/png'|'image/jpeg';
type Settings={width:number;height:number;fit:'contain'|'cover';rotation:number;flipX:boolean;flipY:boolean;left:number;right:number;top:number;bottom:number;x:number;y:number;format:Output;quality:number;transparent:boolean;background:string};
const numberIn=(n:number,min:number,max:number)=>Number.isInteger(n)&&n>=min&&n<=max;
function validate(s:Settings){
 if(!numberIn(s.width,1,MAX_EDGE)||!numberIn(s.height,1,MAX_EDGE)||s.width*s.height>MAX_PIXELS)throw Error('Choose whole dimensions from 1 to 4096 px, up to 16 megapixels.');
 if(!['contain','cover'].includes(s.fit)||![0,90,180,270].includes(s.rotation)||!['image/png','image/jpeg'].includes(s.format)||!numberIn(s.quality,1,100)||!/^#[0-9a-f]{6}$/i.test(s.background)||![s.left,s.right,s.top,s.bottom].every(n=>numberIn(n,0,99))||s.left+s.right>=100||s.top+s.bottom>=100||!numberIn(s.x,0,100)||!numberIn(s.y,0,100))throw Error('Choose valid crop, position, rotation, format and background settings.');
}
function cropBox(img:ImageBitmap,s:Settings){
 const sx=Math.min(img.width-1,Math.floor(img.width*s.left/100)),sy=Math.min(img.height-1,Math.floor(img.height*s.top/100));
 const ex=Math.max(sx+1,Math.min(img.width,Math.ceil(img.width*(100-s.right)/100))),ey=Math.max(sy+1,Math.min(img.height,Math.ceil(img.height*(100-s.bottom)/100)));
 return {sx,sy,sw:ex-sx,sh:ey-sy};
}
function render(canvas:HTMLCanvasElement,img:ImageBitmap|undefined,s:Settings,preview:boolean){
 validate(s);
 const scale=preview?Math.min(1,PREVIEW_EDGE/Math.max(s.width,s.height)):1;
 canvas.width=Math.max(1,Math.round(s.width*scale));canvas.height=Math.max(1,Math.round(s.height*scale));
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('This browser cannot draw an image canvas.');
 // Use identical output coordinates for preview and export, with only a bounded
 // outer preview scale. This keeps crop/position/rotation geometry the same.
 ctx.setTransform(canvas.width/s.width,0,0,canvas.height/s.height,0,0);
 if(s.format==='image/jpeg'||!s.transparent){ctx.fillStyle=s.background;ctx.fillRect(0,0,s.width,s.height);}
 if(!img)return;
 const {sx,sy,sw,sh}=cropBox(img,s),swap=s.rotation===90||s.rotation===270,iw=swap?sh:sw,ih=swap?sw:sh;
 const fit=s.fit==='cover'?Math.max(s.width/iw,s.height/ih):Math.min(s.width/iw,s.height/ih);
 const dw=iw*fit,dh=ih*fit,dx=(s.width-dw)*s.x/100,dy=(s.height-dh)*s.y/100;
 ctx.save();ctx.translate(dx+dw/2,dy+dh/2);ctx.scale(s.flipX?-1:1,s.flipY?-1:1);ctx.rotate(s.rotation*Math.PI/180);
 ctx.imageSmoothingQuality='high';ctx.drawImage(img,sx,sy,sw,sh,-sw*fit/2,-sh*fit/2,sw*fit,sh*fit);ctx.restore();
}
async function decode(file:File){
 if(file.size<1||file.size>MAX_FILE)throw Error('Choose one still JPG, PNG or WebP image up to 15 MB.');
 const bytes=new Uint8Array(await file.arrayBuffer()),info=inspectImage(bytes);
 let bitmap:ImageBitmap;
 try{bitmap=await createImageBitmap(new Blob([bytes],{type:info.type}),{imageOrientation:'from-image'});}
 catch{throw Error('The browser could not decode this supported still image.');}
 if(!((bitmap.width===info.width&&bitmap.height===info.height)||(bitmap.width===info.height&&bitmap.height===info.width))||bitmap.width*bitmap.height>MAX_PIXELS||bitmap.width>MAX_EDGE||bitmap.height>MAX_EDGE){
  bitmap.close();throw Error('Decoded dimensions differ from the checked image header.');
 }
 return bitmap;
}
function encode(canvas:HTMLCanvasElement,type:Output,quality:number){
 return new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob&&blob.type===type?resolve(blob):reject(Error('The browser could not encode that image format.')),type,quality/100));
}
export function startImageEditor(){
 const root=document.querySelector<HTMLElement>('[data-image-editor]');if(!root)return;
 const el=<T extends HTMLElement>(id:string)=>document.getElementById('editor-'+id) as T;
 const form=el<HTMLFormElement>('form'),file=el<HTMLInputElement>('file'),width=el<HTMLInputElement>('width'),height=el<HTMLInputElement>('height'),fit=el<HTMLSelectElement>('fit'),rotation=el<HTMLSelectElement>('rotation'),flipX=el<HTMLInputElement>('flip-x'),flipY=el<HTMLInputElement>('flip-y'),left=el<HTMLInputElement>('left'),right=el<HTMLInputElement>('right'),top=el<HTMLInputElement>('top'),bottom=el<HTMLInputElement>('bottom'),x=el<HTMLInputElement>('x'),y=el<HTMLInputElement>('y'),format=el<HTMLSelectElement>('format'),quality=el<HTMLInputElement>('quality'),transparent=el<HTMLInputElement>('transparent'),background=el<HTMLInputElement>('background');
 const preview=el<HTMLCanvasElement>('preview'),original=el<HTMLCanvasElement>('original'),originalBox=el<HTMLElement>('original-box'),workspace=el<HTMLElement>('workspace'),status=el<HTMLElement>('status'),details=el<HTMLElement>('details'),sourceInfo=el<HTMLElement>('source-info'),output=el<HTMLElement>('output'),resultInfo=el<HTMLElement>('result-info'),download=el<HTMLAnchorElement>('download'),generate=el<HTMLButtonElement>('generate'),blankButton=el<HTMLButtonElement>('blank'),imageControls=el<HTMLFieldSetElement>('image-controls'),jpegQuality=el<HTMLElement>('jpeg-quality');
 let bitmap:ImageBitmap|undefined,blank=false,loading=false,encoding=false,generation=0,url:string|undefined,frame=0,valid=false;
 // A single decode queue and a single export permit at most one large pending
 // canvas/bitmap decode each; stale work is ignored, and native objects closed.
 let decodeQueue=Promise.resolve();
 function tell(message:string,error=false){status.textContent=message;status.classList.toggle('error',error);}
 function clearOutput(){if(url)URL.revokeObjectURL(url);url=undefined;output.hidden=true;download.removeAttribute('href');resultInfo.textContent='';}
 function invalidate(){if(frame){cancelAnimationFrame(frame);frame=0;}generation++;valid=false;generate.disabled=true;clearOutput();}
 function resetImage(){bitmap?.close();bitmap=undefined;blank=false;original.width=original.height=1;preview.width=preview.height=1;originalBox.hidden=true;workspace.hidden=true;sourceInfo.textContent='';details.textContent='';}
 function get():Settings{return {width:Number(width.value),height:Number(height.value),fit:fit.value as Settings['fit'],rotation:Number(rotation.value),flipX:flipX.checked,flipY:flipY.checked,left:Number(left.value),right:Number(right.value),top:Number(top.value),bottom:Number(bottom.value),x:Number(x.value),y:Number(y.value),format:format.value as Output,quality:Number(quality.value),transparent:transparent.checked,background:background.value};}
 function resetTransforms(){rotation.value='0';fit.value='contain';flipX.checked=flipY.checked=false;left.value=right.value=top.value=bottom.value='0';x.value=y.value='50';}
 function options(){const jpeg=format.value==='image/jpeg';if(jpeg)transparent.checked=false;transparent.disabled=jpeg;background.disabled=transparent.checked&&!jpeg;jpegQuality.hidden=!jpeg;imageControls.disabled=blank||!bitmap||loading;for(const input of [left,right,top,bottom,x,y,quality]){const o=el<HTMLOutputElement>(input.id.replace('editor-','')+'-value');o.value=input.value+'%';}}
 function refresh(){
  if(loading){options();generate.disabled=true;return;}
  invalidate();options();
  if(!bitmap&&!blank){generate.disabled=true;return;}
  frame=requestAnimationFrame(()=>{
   frame=0;
   try{const s=get();render(preview,bitmap,s,true);workspace.hidden=false;valid=true;generate.disabled=encoding;
    const crop=bitmap?cropBox(bitmap,s):null;details.textContent=s.width+' × '+s.height+' px · '+(crop?'Source crop '+crop.sw+' × '+crop.sh+' px · '+(s.fit==='cover'?'Fill may trim edges':'Fit retains crop'):'Blank canvas');
    tell('Preview ready. Prepare the full-size image to download.');
   }catch(error){preview.width=preview.height=1;details.textContent='';tell(error instanceof Error?error.message:'Unable to preview the settings.',true);}
  });
 }
 function inputChanged(event:Event){
  if(event.target===file)return;
  // Clamp edge-pair ranges instead of silently allowing an empty crop.
  const pairs=[[left,right],[right,left],[top,bottom],[bottom,top]];
  for(const [a,b] of pairs)if(event.target===a)a.value=String(Math.min(Number(a.value),99-Number(b.value)));
  refresh();
 }
 function clearAll(){if(frame){cancelAnimationFrame(frame);frame=0;}invalidate();loading=false;resetImage();file.value='';width.value='800';height.value='600';format.value='image/png';quality.value='90';transparent.checked=false;background.value='#ffffff';resetTransforms();options();tell('Choose an image or create a blank canvas.');}
 file.addEventListener('change',()=>{
  invalidate();resetImage();loading=false;
  const f=file.files?.[0];if(!f){options();tell('Choose an image or create a blank canvas.');return;}
  loading=true;options();tell('Checking and decoding your image locally…');const run=generation;
  decodeQueue=decodeQueue.then(async()=>{if(run!==generation)return;let loaded:ImageBitmap|undefined;
   try{loaded=await decode(f);if(run!==generation)return;bitmap=loaded;loaded=undefined;loading=false;blank=false;resetTransforms();width.value=String(bitmap.width);height.value=String(bitmap.height);
    const ratio=Math.min(1,PREVIEW_EDGE/Math.max(bitmap.width,bitmap.height));original.width=Math.max(1,Math.round(bitmap.width*ratio));original.height=Math.max(1,Math.round(bitmap.height*ratio));const ctx=original.getContext('2d');if(!ctx)throw Error('Original preview unavailable.');ctx.drawImage(bitmap,0,0,original.width,original.height);originalBox.hidden=false;
    sourceInfo.textContent=bitmap.width+' × '+bitmap.height+' px · '+(f.size/1000).toFixed(2)+' KB';refresh();
   }catch(error){if(run===generation){loading=false;resetImage();options();tell(error instanceof Error?error.message:'Unable to decode the image.',true);}}
   finally{loaded?.close();}
  });
 });
 blankButton.addEventListener('click',()=>{invalidate();resetImage();loading=false;file.value='';blank=true;resetTransforms();width.value='800';height.value='600';refresh();});
 form.addEventListener('input',inputChanged);
 form.addEventListener('reset',event=>{event.preventDefault();clearAll();});
 window.addEventListener('pagehide',clearAll);
 el<HTMLButtonElement>('original-size').addEventListener('click',()=>{if(bitmap){const s=get(),c=cropBox(bitmap,s),swap=s.rotation===90||s.rotation===270;width.value=String(swap?c.sh:c.sw);height.value=String(swap?c.sw:c.sh);refresh();}});
 for(const button of root.querySelectorAll<HTMLButtonElement>('[data-editor-size]'))button.addEventListener('click',()=>{const [w,h]=(button.dataset.editorSize||'').split('x');width.value=w;height.value=h;refresh();});
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(!valid||encoding||loading||(!bitmap&&!blank))return;
  clearOutput();const run=++generation,s=get(),canvas=document.createElement('canvas');encoding=true;generate.disabled=true;tell('Preparing full-size image locally…');
  try{render(canvas,bitmap,s,false);const blob=await encode(canvas,s.format,s.quality);if(run!==generation)return;
   if(blob.size<1||blob.size>MAX_OUTPUT)throw Error('The output exceeds the 30 MB safety limit. Try smaller dimensions.');
   const checked=inspectImage(new Uint8Array(await blob.arrayBuffer()));if(run!==generation)return;
   if(checked.width!==s.width||checked.height!==s.height||checked.type!==s.format)throw Error('Encoded output did not match the selected dimensions or type.');
   url=URL.createObjectURL(blob);download.href=url;download.download='sarkarpe-edited.'+(s.format==='image/jpeg'?'jpg':'png');resultInfo.textContent=s.width+' × '+s.height+' px · '+(blob.size/1000).toFixed(2)+' KB '+(s.format==='image/jpeg'?'JPG':'PNG');output.hidden=false;tell('Image ready to download.');
  }catch(error){if(run===generation){clearOutput();tell(error instanceof Error?error.message:'Unable to prepare the image.',true);}}
  finally{canvas.width=canvas.height=1;encoding=false;generate.disabled=!valid||loading||(!bitmap&&!blank);}
 });
 options();generate.disabled=true;
}
startImageEditor();
