// Local source-aware crop geometry and preview. No upload or persistence.
// Values are percentages of the original, orientation-corrected bitmap.
export type CropMode='contain'|'crop'|'fill';
export type Margins={left:number;top:number;right:number;bottom:number};
export type CropChoice={mode:CropMode; margins:Margins};
export type JoinChoices={photo:CropChoice;signature:CropChoice;transparent:boolean};
const zero=():Margins=>({left:0,top:0,right:0,bottom:0});
const sides=['left','top','right','bottom'] as const;
const opposite={left:'right',right:'left',top:'bottom',bottom:'top'} as const;
export const defaultCrop=():CropChoice=>({mode:'contain',margins:zero()});
export function cropRect(width:number,height:number,choice:CropChoice,targetW:number,targetH:number){
 if(![width,height,targetW,targetH].every(n=>Number.isFinite(n)&&n>=1))throw Error('Choose valid crop dimensions.');
 const m=choice.mode==='contain'?zero():choice.margins;
 if(!['contain','crop','fill'].includes(choice.mode)||!sides.every(s=>Number.isInteger(m[s])&&m[s]>=0&&m[s]<=99)||m.left+m.right>=100||m.top+m.bottom>=100)throw Error('Choose a crop leaving at least one percent of each dimension.');
 // Floor/ceil keep at least one original pixel, including for very small inputs.
 const x=Math.min(width-1,Math.floor(width*m.left/100)),y=Math.min(height-1,Math.floor(height*m.top/100));
 let sx=x,sy=y,sw=Math.max(1,Math.ceil(width*(100-m.right)/100)-x),sh=Math.max(1,Math.ceil(height*(100-m.bottom)/100)-y);
 if(choice.mode==='fill'){
  const aspect=targetW/targetH,current=sw/sh;
  if(current>aspect){const next=sh*aspect;sx+=(sw-next)/2;sw=next;}
  else if(current<aspect){const next=sw/aspect;sy+=(sh-next)/2;sh=next;}
 }
 return {sx,sy,sw,sh};
}
export function drawCrop(ctx:CanvasRenderingContext2D,img:ImageBitmap,w:number,h:number,y:number,choice:CropChoice){
 const {sx,sy,sw,sh}=cropRect(img.width,img.height,choice,w,h);
 const scale=Math.min(w/sw,h/sh),dw=Math.min(w,Math.max(1,Math.round(sw*scale))),dh=Math.min(h,Math.max(1,Math.round(sh*scale)));
 ctx.drawImage(img,sx,sy,sw,sh,Math.floor((w-dw)/2),y+Math.floor((h-dh)/2),dw,dh);
}
function canvasSize(w:number,h:number,maxW=280,maxH=190){
 const scale=Math.min(1,maxW/w,maxH/h);return [Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale))];
}
function suggestTrim(canvas:HTMLCanvasElement):Margins|undefined{
 const {width,height}=canvas;const ctx=canvas.getContext('2d');if(!ctx)return;
 try{
  const data=ctx.getImageData(0,0,width,height).data;
  let minX=width,minY=height,maxX=-1,maxY=-1;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const i=(y*width+x)*4;
   if(data[i+3]<8||data[i]>249&&data[i+1]>249&&data[i+2]>249)continue;
   minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
  }
  if(maxX<0||maxY<0)return;
  // Leave a margin around the detected ink; suggestion only, never auto-applied.
  const margin=(v:number,total:number)=>Math.max(0,Math.min(99,Math.floor(v/total*100)-2));
  return {left:margin(minX,width),right:margin(width-1-maxX,width),top:margin(minY,height),bottom:margin(height-1-maxY,height)};
 }catch{return undefined;}
}
type LoadBitmap=(file:File)=>Promise<ImageBitmap>;
export function mountJoinCrop(root:HTMLElement,load:LoadBitmap,invalidate:()=>void){
 const width=root.querySelector<HTMLInputElement>('#img-width')!,height=root.querySelector<HTMLInputElement>('#img-height')!,format=root.querySelector<HTMLSelectElement>('#format')!,background=root.querySelector<HTMLSelectElement>('#join-background')!;
 // Decode previews serially; release full-resolution bitmaps before retaining a bounded raster.
 let previewQueue:Promise<void>=Promise.resolve();
 const controllers=(['photo','signature'] as const).map(kind=>{
  const input=root.querySelector<HTMLInputElement>(kind==='photo'?'#file-input':'#signature-input')!;
  const panel=root.querySelector<HTMLElement>('[data-crop="'+kind+'"]')!,mode=panel.querySelector<HTMLSelectElement>('[data-crop-mode]')!,controls=panel.querySelector<HTMLElement>('[data-crop-controls]')!,source=panel.querySelector<HTMLCanvasElement>('[data-crop-source]')!,preview=panel.querySelector<HTMLCanvasElement>('[data-crop-preview]')!,status=panel.querySelector<HTMLElement>('[data-crop-status]')!,trim=panel.querySelector<HTMLButtonElement>('[data-trim-suggest]'),apply=panel.querySelector<HTMLButtonElement>('[data-trim-apply]');
  const sliders=Object.fromEntries(sides.map(side=>[side,panel.querySelector<HTMLInputElement>('[data-crop-edge="'+side+'"]')!])) as Record<keyof Margins,HTMLInputElement>;
  let bitmap:{canvas:HTMLCanvasElement;width:number;height:number}|undefined,generation=0,suggestion:Margins|undefined;
  function choice():CropChoice{return {mode:mode.value as CropMode,margins:Object.fromEntries(sides.map(s=>[s,Number(sliders[s].value)])) as Margins}}
  function clearSuggestion(){suggestion=undefined;if(apply)apply.hidden=true;}
  function resetSelection(){mode.value='contain';sides.forEach(s=>sliders[s].value='0');clearSuggestion();}
  function clear(){generation++;if(bitmap)bitmap.canvas.width=bitmap.canvas.height=1;bitmap=undefined;source.width=source.height=preview.width=preview.height=1;panel.hidden=true;status.textContent='';resetSelection();}
  function refresh(){
   if(!bitmap)return;
   const w=Number(width.value),h=Number(height.value),m=choice();
   controls.hidden=m.mode==='contain';
   for(const side of sides){panel.querySelector<HTMLElement>('[data-crop-value="'+side+'"]')!.textContent=sliders[side].value+'%';}
   if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||w>4096||h<4||h>4096){source.width=source.height=preview.width=preview.height=1;status.textContent='Enter valid output dimensions to preview the final placement.';return;}
   const top=Math.floor(h*.75),slot=kind==='photo'?top:h-top;
   const r=cropRect(bitmap.width,bitmap.height,m,w,slot);
   const [sw,sh]=canvasSize(bitmap.width,bitmap.height);source.width=sw;source.height=sh;
   const sctx=source.getContext('2d')!;sctx.drawImage(bitmap.canvas,0,0,sw,sh);
   const x=r.sx/bitmap.width*sw,y=r.sy/bitmap.height*sh,rw=r.sw/bitmap.width*sw,rh=r.sh/bitmap.height*sh;
   sctx.fillStyle='rgba(15,25,40,.57)';sctx.fillRect(0,0,sw,y);sctx.fillRect(0,y+rh,sw,sh-y-rh);sctx.fillRect(0,y,x,rh);sctx.fillRect(x+rw,y,sw-x-rw,rh);
   sctx.strokeStyle='#ad580b';sctx.lineWidth=1;sctx.strokeRect(x+.5,y+.5,Math.max(0,rw-1),Math.max(0,rh-1));
   const [pw,ph]=canvasSize(w,slot);preview.width=pw;preview.height=ph;const pctx=preview.getContext('2d')!;
   if(format.value==='image/jpeg'||background.value!=='transparent'){pctx.fillStyle='#fff';pctx.fillRect(0,0,pw,ph);}
   // Preview uses exact source crop and actual slot aspect; small raster rounding is illustrative.
   const dw= Math.max(1,Math.min(pw,Math.round(r.sw*Math.min(pw/r.sw,ph/r.sh)))),dh=Math.max(1,Math.min(ph,Math.round(r.sh*Math.min(pw/r.sw,ph/r.sh))));
   const scaleX=bitmap.canvas.width/bitmap.width,scaleY=bitmap.canvas.height/bitmap.height;
   pctx.drawImage(bitmap.canvas,r.sx*scaleX,r.sy*scaleY,r.sw*scaleX,r.sh*scaleY,Math.floor((pw-dw)/2),Math.floor((ph-dh)/2),dw,dh);
   status.textContent=m.mode==='contain'?'Whole image retained.':m.mode==='fill'?'Crop to fill cuts off material outside the outlined area. Review before preparing.':'Only the outlined area will be retained. Review before preparing.';
  }
  input.addEventListener('change',()=>{
   clear();const file=input.files?.[0];if(!file)return;const run=generation;
   previewQueue=previewQueue.then(async()=>{
    if(run!==generation)return;
    let image:ImageBitmap|undefined;
    try{
     image=await load(file);if(run!==generation)return;
     const canvas=document.createElement('canvas');const [w,h]=canvasSize(image.width,image.height,500,500);
     canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Preview unavailable.');
     ctx.drawImage(image,0,0,w,h);bitmap={canvas,width:image.width,height:image.height};
     image.close();image=undefined;panel.hidden=false;refresh();
    }catch{if(run===generation){if(bitmap)bitmap.canvas.width=bitmap.canvas.height=1;bitmap=undefined;panel.hidden=false;source.width=source.height=preview.width=preview.height=1;controls.hidden=true;status.textContent='Unable to preview this image. Choose a valid JPG or PNG.';}}
    finally{image?.close();}
   });
  });
  mode.addEventListener('change',()=>{clearSuggestion();invalidate();refresh();});
  for(const side of sides)sliders[side].addEventListener('input',()=>{const n=Number(sliders[side].value);sliders[side].value=String(Math.min(n,99-Number(sliders[opposite[side]].value)));clearSuggestion();invalidate();refresh();});
  panel.querySelector('[data-crop-reset]')!.addEventListener('click',()=>{resetSelection();invalidate();refresh();});
  trim?.addEventListener('click',()=>{
   if(!bitmap)return;clearSuggestion();suggestion=suggestTrim(bitmap.canvas);
   if(!suggestion||!sides.some(s=>suggestion![s]>0)){status.textContent='No clear surrounding white or transparent border found. Use manual crop if needed.';return;}
   if(apply)apply.hidden=false;
   status.textContent='Suggested border removal: '+sides.map(s=>s+' '+suggestion![s]+'%').join(', ')+'. Nothing is cropped until you apply it. Faint marks can be missed; inspect the preview.';
  });
  apply?.addEventListener('click',()=>{if(!suggestion||!bitmap)return;for(const side of sides)sliders[side].value=String(suggestion[side]);mode.value='crop';clearSuggestion();invalidate();refresh();});
  return {choice,refresh,clear};
 });
 function refresh(){for(const item of controllers)item.refresh();}
 function backgroundChange(){if(format.value==='image/jpeg')background.value='white';background.querySelector<HTMLOptionElement>('option[value="transparent"]')!.disabled=format.value!=='image/png';refresh();invalidate();}
 width.addEventListener('input',refresh);height.addEventListener('input',refresh);format.addEventListener('change',backgroundChange);background.addEventListener('change',backgroundChange);
 backgroundChange();
 return {waitForPreview:()=>previewQueue,snapshot:():JoinChoices=>({photo:controllers[0].choice(),signature:controllers[1].choice(),transparent:format.value==='image/png'&&background.value==='transparent'}),clear(){for(const item of controllers)item.clear();background.value='white';background.querySelector<HTMLOptionElement>('option[value="transparent"]')!.disabled=format.value!=='image/png';queueMicrotask(backgroundChange);}};
}
