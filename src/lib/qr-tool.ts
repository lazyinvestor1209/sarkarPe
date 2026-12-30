// No network requests carry the input. The QR encoder is only loaded from a
// same-origin build chunk on explicit generation; the QR does not fetch URLs.
const MAX_BYTES=500,QUIET_ZONE=4,CELL=8;
const encoder=new TextEncoder();
function validate(kind:string,raw:string){
 if(!raw.trim())throw new Error('Enter a website URL or text.');
 let value=kind==='url'?raw.trim():raw;
 let addedHttps=false;
 const bytes=encoder.encode(value);
 if(bytes.byteLength>MAX_BYTES)throw new Error('Use no more than 500 UTF-8 bytes.');
 if(new TextDecoder('utf-8',{ignoreBOM:true}).decode(bytes)!==value)throw new Error('Use valid Unicode text.');
 if(kind==='url'){
  // Do not let the forgiving URL parser repair malformed schemes or authorities.
  if(/[\s\u0000-\u001F\u007F\\\\]/u.test(value)||/%(?![0-9a-f]{2})/i.test(value))throw new Error('Enter a valid website URL without spaces or malformed escapes.');
  const explicit=/^https?:\/\//i.test(value);
  if(!explicit){
   if(/^[a-z][a-z\d+.-]*:/i.test(value)||value.startsWith('/'))throw new Error('Use a website domain or an absolute http:// or https:// URL.');
   value='https://'+value;addedHttps=true;
  }
  const authority=/^https?:\/\/([^/?#]+)/i.exec(value)?.[1];
  if(!authority||/[@%]/.test(authority)||!/^([^:]+)(?::\d{1,5})?$/.test(authority))throw new Error('Use an HTTP(S) URL without embedded credentials or ambiguous host encoding.');
  let url:URL;
  try{url=new URL(value)}catch{throw new Error('Enter a valid http:// or https:// URL.')}
  if(!['http:','https:'].includes(url.protocol)||!url.hostname||url.username||url.password)throw new Error('Use an HTTP(S) URL without embedded credentials.');
  // Website domains must have real nonempty DNS labels. Reject URL-parser
  // repairs of IPv4 in octal/hex/short form, and relative-looking hostnames.
  const host=url.hostname;
  const rawHost=authority.replace(/:\d+$/,'');
  if(!host.includes('.')||host.length>253||host.split('.').some(part=>!/^([a-z\d](?:[a-z\d-]{0,61}[a-z\d])?)$/i.test(part)))throw new Error('Enter a valid website domain such as example.com.');
  if(/^\d+\.\d+\.\d+\.\d+$/.test(host)&&rawHost!==host)throw new Error('Enter an unambiguous website address.');
  value=url.href;
  if(encoder.encode(value).byteLength>MAX_BYTES)throw new Error('Use no more than 500 UTF-8 bytes after URL normalization.');
 }else if(kind!=='text')throw new Error('Choose a supported content type.');
 return {value,addedHttps};
}
function png(canvas:HTMLCanvasElement):Promise<Blob>{
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?.type==='image/png'?resolve(blob):reject(new Error('PNG encoding is unavailable on this device.')),'image/png'));
}
export function startQrTool(){
 const form=document.querySelector<HTMLFormElement>('#qr-form'),kind=document.querySelector<HTMLSelectElement>('#qr-kind'),field=document.querySelector<HTMLTextAreaElement>('#qr-value'),label=document.querySelector<HTMLElement>('#qr-value-label'),generate=document.querySelector<HTMLButtonElement>('#qr-generate'),status=document.querySelector<HTMLElement>('#qr-status'),output=document.querySelector<HTMLElement>('#qr-output'),preview=document.querySelector<HTMLImageElement>('#qr-preview'),details=document.querySelector<HTMLElement>('#qr-details'),download=document.querySelector<HTMLAnchorElement>('#qr-download'),encoded=document.querySelector<HTMLElement>('#qr-encoded');
 if(!form||!kind||!field||!label||!generate||!status||!output||!preview||!details||!download||!encoded)return;
 let generation=0,url:string|undefined;
 function tell(message:string,error=false){status!.textContent=message;status!.classList.toggle('error',error)}
 function clearOutput(){if(url)URL.revokeObjectURL(url);url=undefined;output!.hidden=true;preview!.removeAttribute('src');download!.removeAttribute('href');details!.textContent='';encoded!.textContent='';encoded!.hidden=true}
 function invalidate(){generation++;generate!.disabled=false;clearOutput()}
 function modeChanged(){label!.textContent=kind!.value==='url'?'Website URL':'Plain text';field!.placeholder=kind!.value==='url'?'example.com or https://example.com/':'Type your text here';}
 kind.addEventListener('change',()=>{invalidate();modeChanged();tell('Ready to generate locally.')});
 field.addEventListener('input',()=>{invalidate();tell('Ready to generate locally.')});
 form.addEventListener('reset',()=>{invalidate();field!.value='';kind!.value='url';modeChanged();tell('Enter a website URL or plain text to start.')});
 window.addEventListener('pagehide',()=>{invalidate();field!.value='';kind!.value='url';modeChanged();tell('Enter a website URL or plain text to start.')});
 form.addEventListener('submit',async event=>{
  event.preventDefault();invalidate();
  const token=++generation;let canvas:HTMLCanvasElement|undefined;
  try{
   const {value,addedHttps}=validate(kind!.value,field!.value);const urlMode=kind!.value==='url';generate!.disabled=true;tell('Generating QR code on your device…');
   const {default:qrcode}=await import('qrcode-generator');
   if(token!==generation)return;
   // Encode Unicode as actual UTF-8 bytes, rather than truncating code points.
   qrcode.stringToBytes=(text:string)=>Array.from(encoder.encode(text));
   const code=qrcode(0,'M');code.addData(value,'Byte');code.make();
   const count=code.getModuleCount(),size=(count+2*QUIET_ZONE)*CELL;
   canvas=document.createElement('canvas');canvas.width=canvas.height=size;
   const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas is unavailable on this device.');
   ctx.fillStyle='#fff';ctx.fillRect(0,0,size,size);
   ctx.fillStyle='#000';for(let row=0;row<count;row++)for(let col=0;col<count;col++)if(code.isDark(row,col))ctx.fillRect((col+QUIET_ZONE)*CELL,(row+QUIET_ZONE)*CELL,CELL,CELL);
   const blob=await png(canvas);
   if(token!==generation)return;
   url=URL.createObjectURL(blob);preview!.src=url;download!.href=url;details!.textContent=size+' × '+size+' px · '+(blob.size/1000).toFixed(2)+' KB PNG';output!.hidden=false;
   if(urlMode){encoded!.hidden=false;encoded!.textContent=(addedHttps?'HTTPS was added. QR encodes: ':'QR encodes: ')+value;}
   tell('QR code ready. Download PNG and scan it to verify.');
  }catch(error){
   if(token!==generation)return;clearOutput();const message=error instanceof Error?error.message:'';
   tell(/^(Enter |Use |Choose |PNG encoding|Canvas is)/.test(message)?message:'Unable to generate this QR code. Try shorter text or a different browser.',true);
  }finally{if(canvas)canvas.width=canvas.height=1;if(token===generation)generate!.disabled=false;}
 });
 generate.disabled=false;modeChanged();
}
