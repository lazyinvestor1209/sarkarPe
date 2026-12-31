// Public-only SHAR reader. No credentials, redirects, arbitrary paths or raw
// upstream error text may cross this boundary. Retry at most once per request,
// and only for short, expressly transient failures.
const REPO='/repos/lazyinvestor1209/sarkarPe', MAX_BYTES=2_000_000;
const STEPS=new Set(['context','metadata','ref','artifact','state','marker','output']);
const KINDS=new Set(['path','identity','validation','conflicting-flags','http','timeout','network','size','json','unexpected']);
export class PublicSharReadError extends Error {
 constructor(step,kind,info={}){
  super('Public SHAR read failed');
  this.step=STEPS.has(step)?step:'output';this.kind=KINDS.has(kind)?kind:'unexpected';
  if(Number.isInteger(info.status)&&info.status>=100&&info.status<=599)this.status=info.status;
  if(info.rateLimited===true)this.rateLimited=true;
  if(Number.isInteger(info.retryAfter)&&info.retryAfter>=0&&info.retryAfter<=86400)this.retryAfter=info.retryAfter;
  if(Number.isInteger(info.resetAt)&&info.resetAt>0&&info.resetAt<10_000_000_000)this.resetAt=info.resetAt;
 }
}
export function formatPublicSharFailure(error){
 if(!(error instanceof PublicSharReadError))return 'step=output kind=unexpected';
 return ['step='+error.step,'kind='+error.kind,...(error.status===undefined?[]:['http='+error.status]),...(error.rateLimited?['rate-limited=true']:[]),...(error.retryAfter===undefined?[]:['retry-after-seconds='+error.retryAfter]),...(error.resetAt===undefined?[]:['rate-reset-epoch='+error.resetAt])].join(' ');
}
function endpointStep(path,raw){
 if(path===REPO&&!raw)return 'metadata';
 if(path===REPO+'/git/ref/heads/shar-public-data'&&!raw)return 'ref';
 const match=/^\/repos\/lazyinvestor1209\/sarkarPe\/contents\/(automated-notices\.json|public-shar-state\.json|release\.json|aggregate-release\.json|uppsc-state\.json)\?ref=[a-f0-9]{40}$/.exec(path);
 if(!raw||!match)throw new PublicSharReadError('context','path');
 return {'automated-notices.json':'artifact','public-shar-state.json':'state','release.json':'marker','aggregate-release.json':'marker','uppsc-state.json':'state'}[match[1]];
}
function decimalHeader(headers,name,max){const value=headers.get(name);return /^\d{1,10}$/.test(value||'')&&Number(value)<=max?Number(value):undefined;}
async function discard(response){try{await response.body?.cancel();}catch{}}
async function jsonBody(response,step){
 const length=Number(response.headers.get('content-length')||0);
 if(length>MAX_BYTES){await discard(response);throw new PublicSharReadError(step,'size');}
 if(!response.body)throw new PublicSharReadError(step,'json');
 const reader=response.body.getReader(), decoder=new TextDecoder();let out='',n=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>MAX_BYTES){await reader.cancel();throw new PublicSharReadError(step,'size');}out+=decoder.decode(value,{stream:true});}}
 catch(error){if(error instanceof PublicSharReadError)throw error;throw new PublicSharReadError(step,error?.name==='TimeoutError'?'timeout':'network');}
 try{return JSON.parse(out+decoder.decode());}catch{throw new PublicSharReadError(step,'json');}
}
export async function readGitHubPublicJson(path,token,raw=false,{fetchImpl=fetch,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))}={}){
 if(token!==null)throw new PublicSharReadError('context','path');
 const step=endpointStep(path,raw);
 for(let attempt=0;attempt<2;attempt++){
  let response;
  try{response=await fetchImpl('https://api.github.com'+path,{redirect:'error',signal:AbortSignal.timeout(12000),headers:{Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json','User-Agent':'SarkarPeReadOnlyBuild'}});}
  catch(error){
   const kind=error?.name==='TimeoutError'?'timeout':'network';
   if(attempt===0){await sleep(350);continue;}
   throw new PublicSharReadError(step,kind);
  }
  if(!response.ok){
   const status=response.status,rawRetryAfter=response.headers.get('retry-after'),retryAfter=decimalHeader(response.headers,'retry-after',86400),resetAt=decimalHeader(response.headers,'x-ratelimit-reset',9_999_999_999);
   const rateLimited=status===429||status===403&&(response.headers.get('x-ratelimit-remaining')==='0'||retryAfter!==undefined);
   const shortWait=rateLimited&&retryAfter!==undefined&&retryAfter<=2;
   const transientServer=[500,502,503,504].includes(status)&&!rateLimited&&(rawRetryAfter===null||retryAfter!==undefined&&retryAfter<=2);
   const retry=attempt===0&&(shortWait||transientServer);
   await discard(response);
   if(retry){await sleep(retryAfter===undefined?350:Math.max(250,retryAfter*1000));continue;}
   throw new PublicSharReadError(step,'http',{status,rateLimited,retryAfter,resetAt});
  }
  try{return await jsonBody(response,step);}
  catch(error){
   if(attempt===0&&error instanceof PublicSharReadError&&['timeout','network'].includes(error.kind)){await sleep(350);continue;}
   throw error;
  }
 }
 throw new PublicSharReadError(step,'unexpected');
}
