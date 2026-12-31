// One fixed repository, one dedicated public-data branch/file. No issue API.
import {BRANCH,FILE,MAX_BYTES,validateRelease,validateIdentityIndex} from '../src/data/manual-notice-contract.mjs';
import {boundedText} from '../owner_admin/auth.mjs';
import {digest} from '../owner_admin/ticket.mjs';
const REPO='lazyinvestor1209/sarkarPe',ROOT='/repos/'+REPO,API='https://api.github.com',REPO_ID=1516419686,OWNER_ID=360935507;
const shaOk=s=>typeof s==='string'&&/^[a-f0-9]{40}$/.test(s);
const require=(ok)=>{if(!ok)throw Error('Manual public release unavailable')};
const encode=text=>{const bytes=new TextEncoder().encode(text);let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.slice(i,i+8192));return btoa(s)};
function decode(raw){require(typeof raw==='string'&&raw.length<=Math.ceil(MAX_BYTES/3)*4+50_000);const value=raw.replaceAll('\n','');require(/^[A-Za-z0-9+/]+={0,2}$/.test(value));const bytes=Uint8Array.from(atob(value),c=>c.charCodeAt(0));require(bytes.length<=MAX_BYTES);return new TextDecoder('utf-8',{fatal:true}).decode(bytes)}
function token(env){const v=env.OWNER_NOTICE_CONTENT_TOKEN;require(typeof v==='string'&&v.length>10&&v.length<=512&&!/\s/.test(v));return v}
export class PublicRelease {
 constructor({fetcher=fetch,credential=null,now=Date.now}={}){this.fetcher=fetcher;this.credential=credential;this.now=now}
 async call(path,{method='GET',body}={}){
  require(path==='/user'&&this.credential&&method==='GET'||path===ROOT||path===ROOT+'/git/ref/heads/'+BRANCH||new RegExp('^'+ROOT+'/git/trees/[a-f0-9]{40}$').test(path)||new RegExp('^'+ROOT+'/contents/'+FILE.replace('.','\\.')+'\\?ref=[a-f0-9]{40}$').test(path)||method==='PUT'&&path===ROOT+'/contents/'+FILE);
  require(method==='GET'||method==='PUT'&&this.credential&&path===ROOT+'/contents/'+FILE);
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
  try{
   const res=await this.fetcher(API+path,{method,redirect:'error',signal:controller.signal,headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'SarkarPeOwnerNoticeRelease',...(this.credential?{Authorization:'Bearer '+this.credential}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
   require(res.ok);return JSON.parse(await boundedText(res,1_400_000));
  }catch{throw Error('Manual public release unavailable')}finally{clearTimeout(timer)}
 }
 async read(){
  if(this.credential){const owner=await this.call('/user');require(owner?.id===OWNER_ID&&owner?.login==='lazyinvestor1209')}
  const meta=await this.call(ROOT);require(meta?.id===REPO_ID&&meta?.owner?.id===OWNER_ID&&meta?.full_name===REPO&&meta?.private===false&&meta?.default_branch==='main');
  const ref=await this.call(ROOT+'/git/ref/heads/'+BRANCH);const commit=ref?.object?.sha;require(ref?.ref==='refs/heads/'+BRANCH&&ref?.object?.type==='commit'&&shaOk(commit));
  const tree=await this.call(ROOT+'/git/trees/'+commit);require(tree?.truncated===false&&Array.isArray(tree.tree)&&tree.tree.length===1&&tree.tree[0].path===FILE&&tree.tree[0].type==='blob'&&tree.tree[0].mode==='100644'&&shaOk(tree.tree[0].sha));
  const file=await this.call(ROOT+'/contents/'+FILE+'?ref='+commit);require(file?.name===FILE&&file?.path===FILE&&file?.type==='file'&&file?.sha===tree.tree[0].sha&&file?.encoding==='base64');
  const raw=decode(file.content),doc=await validateRelease(JSON.parse(raw),this.now());require(raw===JSON.stringify(doc,null,2)+'\n');
  return {doc,commit,blob:file.sha,digest:await digest(raw)};
 }
 async write(previous,doc){
  require(this.credential&&shaOk(previous?.blob)&&shaOk(previous?.commit));await validateRelease(doc,this.now());require(doc.sequence===previous.doc.sequence+1);
  const body=JSON.stringify(doc,null,2)+'\n';require(new TextEncoder().encode(body).length<=MAX_BYTES);
  // PUT requires previous exact file SHA; branch is fixed. Never retry unknown output.
  const result=await this.call(ROOT+'/contents/'+FILE,{method:'PUT',body:{message:'Release owner-reviewed public notice revision '+doc.sequence,content:encode(body),sha:previous.blob,branch:BRANCH}});
  require(shaOk(result?.commit?.sha)&&shaOk(result?.content?.sha)&&result.content.path===FILE);
  const readback=await this.read();require(readback.commit===result.commit.sha&&readback.blob===result.content.sha&&readback.digest===await digest(body)&&JSON.stringify(readback.doc)===JSON.stringify(doc));
  return readback;
 }
}
export const ownerPublisher=(env,options={})=>new PublicRelease({...options,credential:token(env)});
export function validHook(value){return typeof value==='string'&&/^https:\/\/api\.cloudflare\.com\/client\/v4\/workers\/builds\/deploy_hooks\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value)}
export async function requestBuild(env,{fetcher=fetch}={}){
 if(!validHook(env.OWNER_NOTICE_DEPLOY_HOOK_URL))throw Error('Build hook unavailable');
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
 try{const response=await fetcher(env.OWNER_NOTICE_DEPLOY_HOOK_URL,{method:'POST',redirect:'error',signal:controller.signal});require(response.ok);const data=JSON.parse(await boundedText(response,16384));require(data?.success===true&&data?.result?.branch==='main'&&data.result.worker==='sarkarpe'&&typeof data.result.build_uuid==='string'&&/^[a-fA-F0-9-]{36}$/.test(data.result.build_uuid));return data.result.build_uuid}
 catch{throw Error('Build request unconfirmed')}finally{clearTimeout(timer)}
}

export async function readCurrentIdentities({fetcher=fetch,now=Date.now}={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
 try{
  const response=await fetcher('https://sarkarpe.com/manual-notice-identity-index.json',{redirect:'error',signal:controller.signal,headers:{Accept:'application/json'}});
  require(response.ok);return validateIdentityIndex(JSON.parse(await boundedText(response,600000)),now());
 }catch{throw Error('Current public identity index unavailable')}finally{clearTimeout(timer)}
}
