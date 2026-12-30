/// <reference lib="webworker" />
import {loadOrganizerFiles,exportOrganized} from './pdf-organizer';
self.onmessage=async event=>{
 try{
  const {mode,files,plan}=event.data;
  if(mode==='inspect'){const {details}=await loadOrganizerFiles(files);self.postMessage({ok:true,details});return}
  if(mode!=='export')throw Error('The page plan is invalid.');
  const bytes=await exportOrganized(files,plan),payload=new Uint8Array(bytes).buffer;self.postMessage({ok:true,bytes:payload},[payload]);
 }catch(error){const message=error instanceof Error?error.message:'';self.postMessage({ok:false,message:/^(Choose |The PDF |Keep |The page plan |Output exceeds)/.test(message)?message:'The PDF could not be processed safely.'})}
};
