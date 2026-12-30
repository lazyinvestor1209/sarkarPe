import type {PageChoice,PageDetails} from './pdf-organizer';
const root=document.querySelector<HTMLElement>('[data-organizer]')!;
const input=root.querySelector<HTMLInputElement>('#organizer-files')!,list=root.querySelector<HTMLOListElement>('#organizer-pages')!,status=root.querySelector<HTMLElement>('#organizer-status')!,count=root.querySelector<HTMLElement>('#organizer-count')!,exportButton=root.querySelector<HTMLButtonElement>('#organizer-export')!,restore=root.querySelector<HTMLButtonElement>('#organizer-restore')!,rotateAll=root.querySelector<HTMLButtonElement>('#organizer-rotate-all')!,clear=root.querySelector<HTMLButtonElement>('#organizer-clear')!,output=root.querySelector<HTMLElement>('#organizer-output')!,download=root.querySelector<HTMLAnchorElement>('#organizer-download')!;
const previewPanel=root.querySelector<HTMLElement>('#organizer-preview')!,previewTitle=root.querySelector<HTMLElement>('#organizer-preview-title')!,previewStatus=root.querySelector<HTMLElement>('#organizer-preview-status')!,previewSurface=root.querySelector<HTMLElement>('#organizer-preview-surface')!,previewClose=root.querySelector<HTMLButtonElement>('#organizer-preview-close')!;
let previewController:AbortController|null=null,previewGeneration=0,previewId='';
let details:PageDetails[]=[],plan:PageChoice[]=[],files:File[]=[],generation=0,controller:AbortController|null=null,url='',busy=false;
const say=(message:string)=>{status.textContent=message};
function clearOutput(){if(url)URL.revokeObjectURL(url);url='';download.removeAttribute('href');output.hidden=true}
function closePreview(){previewGeneration++;previewController?.abort();previewController=null;previewId='';for(const canvas of previewSurface.querySelectorAll('canvas')){canvas.width=0;canvas.height=0}previewSurface.replaceChildren();previewPanel.hidden=true;previewStatus.textContent=''}
function cancel(){closePreview();generation++;controller?.abort();controller=null;busy=false;clearOutput()}
function request(message:object,signal:AbortSignal):Promise<any>{
 return new Promise((resolve,reject)=>{
  if(signal.aborted){reject(Error('Processing cancelled.'));return}
  const worker=new Worker(new URL('./pdf-organizer-worker.ts',import.meta.url),{type:'module'});
  let finished=false;
  const done=(value:any,error?:Error)=>{if(finished)return;finished=true;clearTimeout(timer);signal.removeEventListener('abort',abort);worker.terminate();error?reject(error):resolve(value)};
  const abort=()=>done(null,Error('Processing cancelled.'));
  const timer=setTimeout(()=>done(null,Error('PDF processing exceeded the time limit. Choose smaller trusted files.')),25000);
  signal.addEventListener('abort',abort,{once:true});
  worker.onmessage=e=>e.data?.ok?done(e.data):done(null,Error(e.data?.message||'The PDF could not be processed safely.'));
  worker.onerror=()=>done(null,Error('The PDF could not be processed safely.'));
  try{worker.postMessage(message)}catch{done(null,Error('This browser could not process your selected files.'))}
 })
}
const initialPlan=()=>details.map(row=>({file:row.file,page:row.page,turn:0}));
function control(text:string,action:string,label:string,disabled=false){
 const b=document.createElement('button');b.type='button';b.className='button secondary';b.textContent=text;b.dataset.action=action;b.setAttribute('aria-label',label);b.disabled=disabled||busy;return b
}
function render(focusId?:string,focusAction?:string){
 list.replaceChildren();count.textContent=plan.length+' of '+details.length+' input pages retained';
 exportButton.disabled=busy||!plan.length;restore.disabled=busy||!details.length;rotateAll.disabled=busy||!plan.length;
 for(const [index,row] of plan.entries()){
  const id=row.file+':'+row.page,detail=details.find(d=>d.file===row.file&&d.page===row.page)!;
  const li=document.createElement('li');li.dataset.pageId=id;
  const card=document.createElement('div');card.className='organizer-pageinfo';
  const label=document.createElement('strong');label.textContent='Output page '+(index+1);
  const sub=document.createElement('span');sub.textContent='File '+(row.file+1)+' · Original page '+(row.page+1)+' · '+((detail.rotation+row.turn)%360)+'°';
  const dims=document.createElement('span');const turn=(detail.rotation+row.turn)%360;dims.textContent=Math.round(turn%180?detail.height:detail.width)+' × '+Math.round(turn%180?detail.width:detail.height)+' pt';
  const pageIcon=document.createElement('span');pageIcon.className='organizer-page-icon';pageIcon.setAttribute('aria-hidden','true');pageIcon.textContent=String(row.page+1);
  const words=document.createElement('div');words.append(label,sub,dims);card.append(pageIcon,words);
  const controls=document.createElement('div');controls.className='organizer-controls';
  controls.append(control('Preview','preview','Preview output page '+(index+1)),control('↑ Up','up','Move output page '+(index+1)+' up',index===0),control('↓ Down','down','Move output page '+(index+1)+' down',index===plan.length-1),control('Rotate 90°','rotate','Rotate output page '+(index+1)+' clockwise'),control('Remove','remove','Remove output page '+(index+1)));
  li.append(card,controls);list.append(li);
 }
 if(focusId){
  const li=[...list.children].find(n=>(n as HTMLElement).dataset.pageId===focusId);
  const preferred=li?.querySelector<HTMLButtonElement>('button[data-action="'+focusAction+'"]:not(:disabled)');
  (preferred||li?.querySelector<HTMLButtonElement>('button:not(:disabled)')||restore).focus();
 }
}
async function showPreview(row:PageChoice,index:number){
 closePreview();previewId=row.file+':'+row.page;const run=previewGeneration;
 const detail=details.find(d=>d.file===row.file&&d.page===row.page);const file=files[row.file];if(!detail||!file)return;
 previewController=new AbortController();const signal=previewController.signal;
 previewTitle.textContent='Output page '+(index+1)+' preview';previewStatus.textContent='File '+(row.file+1)+' · Original page '+(row.page+1)+' · '+((detail.rotation+row.turn)%360)+'° — loading locally…';previewPanel.hidden=false;
 previewPanel.scrollIntoView({block:'nearest'});previewClose.focus({preventScroll:true});
 try{
  const {previewPDFPage}=await import('./pdf-page-preview');if(signal.aborted||run!==previewGeneration)return;
  const canvas=await previewPDFPage(file,row.page,row.turn,details.filter(d=>d.file===row.file).length,signal);
  if(signal.aborted||run!==previewGeneration){canvas.width=0;canvas.height=0;return}
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Visual preview of output page '+(index+1));previewSurface.replaceChildren(canvas);
  previewStatus.textContent='File '+(row.file+1)+' · Original page '+(row.page+1)+' · '+((detail.rotation+row.turn)%360)+'° — preview ready.';
 }catch(error){if(run===previewGeneration&&!signal.aborted)previewStatus.textContent=error instanceof Error?error.message:'Preview unavailable.'}
 finally{if(run===previewGeneration)previewController=null}
}
previewClose.addEventListener('click',()=>{const id=previewId;closePreview();const item=[...list.children].find(n=>(n as HTMLElement).dataset.pageId===id);(item?.querySelector<HTMLButtonElement>('button[data-action="preview"]')||restore).focus()});
function reset(message='Choose one or more trusted PDFs to get started.'){
 cancel();input.value='';details=[];plan=[];files=[];render();say(message)
}
input.addEventListener('change',async()=>{
 cancel();details=[];plan=[];files=Array.from(input.files||[]);render();
 if(!files.length){say('Choose one or more trusted PDFs to get started.');return}
 if(files.length>10||files.some(f=>f.size<5)||files.reduce((n,f)=>n+f.size,0)>30_000_000){input.value='';files=[];say('Choose up to 10 PDF files and 30 MB total.');return}
 const run=generation;controller=new AbortController();busy=true;render();say('Reading PDF page information locally…');
 try{
  const result=await request({mode:'inspect',files},controller.signal);if(run!==generation)return;
  details=result.details;plan=initialPlan();say(details.length+' pages ready. Move, rotate or remove pages, then download a new PDF.');
 }catch(error){if(run!==generation)return;details=[];plan=[];files=[];input.value='';say(error instanceof Error?error.message:'The PDF could not be processed safely.')}
 finally{if(run===generation){busy=false;controller=null;render()}}
});
list.addEventListener('click',event=>{
 const button=(event.target as Element).closest<HTMLButtonElement>('button[data-action]');if(!button||busy||button.disabled)return;
 const li=button.closest<HTMLElement>('[data-page-id]')!,id=li.dataset.pageId!,i=plan.findIndex(row=>row.file+':'+row.page===id);if(i<0)return;
 const action=button.dataset.action!;if(action==='preview'){void showPreview(plan[i],i);return}
 closePreview();clearOutput();
 let focus=id;
 if(action==='up'&&i>0)[plan[i-1],plan[i]]=[plan[i],plan[i-1]];
 else if(action==='down'&&i+1<plan.length)[plan[i+1],plan[i]]=[plan[i],plan[i+1]];
 else if(action==='rotate')plan[i].turn=(plan[i].turn+90)%360;
 else if(action==='remove'){plan.splice(i,1);const next=plan[Math.min(i,plan.length-1)];focus=next?next.file+':'+next.page:''}
 render(focus||undefined,action);
 if(!focus)restore.focus();
 say(action==='remove'?'Page removed from the output plan; original is untouched.':action==='rotate'?'Page rotation updated.':'Page order updated.');
});
restore.addEventListener('click',()=>{if(busy)return;closePreview();clearOutput();plan=initialPlan();render();say('Original page order and rotations restored.');restore.focus()});
rotateAll.addEventListener('click',()=>{if(busy)return;closePreview();clearOutput();plan.forEach(row=>row.turn=(row.turn+90)%360);render();say('All retained pages rotated 90 degrees clockwise.');rotateAll.focus()});
clear.addEventListener('click',()=>{reset();input.focus()});
exportButton.addEventListener('click',async()=>{
 if(busy||!plan.length)return;cancel();const run=generation;busy=true;controller=new AbortController();render();say('Preparing the selected pages locally…');
 try{
  const result=await request({mode:'export',files,plan:plan.map(row=>({...row}))},controller.signal);
  if(run!==generation)return;if(!(result.bytes instanceof ArrayBuffer))throw Error('The PDF could not be processed safely.');
  const blob=new Blob([result.bytes],{type:'application/pdf'});url=URL.createObjectURL(blob);download.href=url;download.download='sarkarpe-organized.pdf';root.querySelector<HTMLElement>('#organizer-output-details')!.textContent=plan.length+' pages · '+Math.ceil(blob.size/1000)+' KB';output.hidden=false;say('Your new PDF is ready. Review every page before use.');download.focus();
 }catch(error){if(run===generation)say(error instanceof Error?error.message:'The PDF could not be processed safely.')}
 finally{if(run===generation){busy=false;controller=null;render()}}
});
window.addEventListener('pagehide',()=>reset());window.addEventListener('pageshow',event=>{if(event.persisted)reset()});
root.querySelector<HTMLElement>('[data-organizer-controls]')!.hidden=false;
