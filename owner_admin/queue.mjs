import {boundedText} from "./auth.mjs";
import {digest} from "./ticket.mjs";
import {validateNotice,issuePayload} from "./notice.mjs";
const API="https://api.github.com",REPO="lazyinvestor1209/sarkarPe",REPO_ID=1516419686,OWNER_ID=360935507,OWNER="lazyinvestor1209";
const PATH="/repos/"+REPO,INTERNAL="https://owner-admin.internal";
const fail=()=>new Error("queue-unavailable");
const object=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
function token(env){const t=env.GH_NOTICE_QUEUE_TOKEN;if(typeof t!=="string"||!t||/\s/.test(t)||t.length>512)throw fail();return t}
export class GitHubQueue{
  constructor(env,fetcher=fetch){this.token=token(env);this.fetcher=fetcher}
  async request(path,{method="GET",body}={}){
    if(typeof path!=="string"||!path.startsWith("/")||path.startsWith("//"))throw fail();
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
    try{
      const response=await this.fetcher(API+path,{method,redirect:"error",signal:controller.signal,headers:{
        accept:"application/vnd.github+json","x-github-api-version":"2022-11-28",authorization:"Bearer "+this.token,"user-agent":"SarkarPe-owner-queue",
        ...(body===undefined?{}:{"content-type":"application/json"})},...(body===undefined?{}:{body:JSON.stringify(body)})});
      if(response.status!==(method==="POST"?201:200))throw fail();
      return JSON.parse(await boundedText(response,131072));
    }catch{throw fail()}finally{clearTimeout(timer)}
  }
  async verifyOwner(){
    const [u,r]=await Promise.all([this.request("/user"),this.request(PATH)]);
    if(!object(u)||u.id!==OWNER_ID||u.login!==OWNER||!object(r)||r.id!==REPO_ID||r.full_name!==REPO
      ||r.owner?.id!==OWNER_ID||r.private!==true||r.archived!==false||r.disabled!==false||r.default_branch!=="main")throw fail();
  }
  verifyIssue(i,p,number=null){
    if(!object(i)||!Number.isSafeInteger(i.number)||i.number<1||(number!==null&&i.number!==number)||i.title!==p.title||i.body!==p.body||
      i.user?.id!==OWNER_ID||i.user?.login!==OWNER||i.author_association!=="OWNER"||i.repository_url!==API+PATH||
      i.state!=="open"||Object.hasOwn(i,"pull_request"))throw fail();
    return i.number;
  }
  async send(p){
    const issued=await this.request(PATH+"/issues",{method:"POST",body:p});
    const number=this.verifyIssue(issued,p);
    this.verifyIssue(await this.request(PATH+"/issues/"+number),p,number);
    return number;
  }
}
const logKey=(row)=>"log:"+row.at+":"+row.id+":"+row.status;
async function record(storage,row){
  await storage.transaction(async tx=>{
    await tx.put("submission:"+row.id,row);
    await tx.put(logKey(row),row);
  });
  await storage.sync();
}
export async function enqueue({storage,queue,notice,now=Date.now}){
  const validated=await validateNotice(notice,now());
  const p=issuePayload(validated.notice),id=await digest(JSON.stringify(p));
  const existing=await storage.get("submission:"+id);
  if(existing)return {...existing,duplicate:true};
  // Verify identity and private repository before claiming. A failed read has
  // no side effects. Once claimed, only this invocation may attempt the POST.
  await queue.verifyOwner();
  const row={id,noticeId:validated.key,action:validated.notice.action,status:"sending",at:new Date(now()).toISOString()};
  const claimed=await storage.transaction(async tx=>{
    const found=await tx.get("submission:"+id);
    if(found)return {ok:false,found};
    await tx.put("submission:"+id,row);await tx.put(logKey(row),row);return {ok:true};
  });
  if(!claimed.ok)return {...claimed.found,duplicate:true};
  await storage.sync();
  try{
    const number=await queue.send(p);
    const confirmed={...row,status:"queued",issue:number,at:new Date(now()).toISOString()};
    await record(storage,confirmed);return confirmed;
  }catch{
    // A failed response/readback or persistence failure after sending is not
    // proof the issue doesn't exist. Keep an occupied claim and never retry.
    const unknown={...row,status:"uncertain",at:new Date(now()).toISOString()};
    try{await record(storage,unknown)}catch{/* original sending claim remains occupied */}
    return unknown;
  }
}
export class SubmissionLedger{
  constructor(ctx,env){this.storage=ctx.storage;this.env=env}
  async fetch(req){
    if(this.env.ADMIN_ENABLED!=="true")return new Response("Not found",{status:404});
    try{
      if(req.url===INTERNAL+"/status"&&req.method==="GET"){
        const entries=await this.storage.list({prefix:"log:",reverse:true,limit:30});
        return Response.json([...entries.values()]);
      }
      if(req.url!==INTERNAL+"/queue"||req.method!=="POST")return new Response("Not found",{status:404});
      const notice=JSON.parse(await boundedText(req,8192));
      const row=await enqueue({storage:this.storage,queue:new GitHubQueue(this.env),notice});
      return Response.json(row);
    }catch{return new Response("Queue unavailable",{status:503})}
  }
}
