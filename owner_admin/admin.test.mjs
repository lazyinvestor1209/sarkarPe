import test from "node:test";
import assert from "node:assert/strict";
import {verifyAccess,toB64} from "./auth.mjs";
import {signTicket,verifyTicket} from "./ticket.mjs";
import {validateNotice,issuePayload,CONFIRM} from "./notice.mjs";
import {GitHubQueue,enqueue} from "./queue.mjs";
import {createHandler} from "./worker.mjs";

const NOW=Date.parse("2031-05-02T10:00:00Z"),SEC=NOW/1000,ORIGIN="https://admin.sarkarpe.com",ISS="https://test-team.cloudflareaccess.com",AUD="a".repeat(64),EMAIL="owner@example.test",SUB="test-owner";
const env={ADMIN_ENABLED:"true",ACCESS_TEAM_DOMAIN:ISS,ACCESS_AUD:AUD,ADMIN_OWNER_EMAIL:EMAIL,ADMIN_TICKET_KEY:toB64(new Uint8Array(32).fill(13)),GH_NOTICE_QUEUE_TOKEN:"synthetic-owner-token"};
const keys=await crypto.subtle.generateKey({name:"RSASSA-PKCS1-v1_5",modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:"SHA-256"},true,["sign","verify"]);
const jwk={...await crypto.subtle.exportKey("jwk",keys.publicKey),kid:"testkey",use:"sig",alg:"RS256"};
const enc=new TextEncoder();
const claims={type:"app",iss:ISS,aud:[AUD],email:EMAIL,sub:SUB,iat:SEC-60,nbf:SEC-60,exp:SEC+600};
async function jwt(payload=claims,header={alg:"RS256",kid:"testkey",typ:"JWT"}){
 const body=toB64(enc.encode(JSON.stringify(header)))+"."+toB64(enc.encode(JSON.stringify(payload)));
 const signed=await crypto.subtle.sign("RSASSA-PKCS1-v1_5",keys.privateKey,enc.encode(body));
 return body+"."+toB64(new Uint8Array(signed));
}
const access=await jwt(),fetcher=async (url,init)=>{assert.equal(url,ISS+"/cdn-cgi/access/certs");assert.equal(init.redirect,"error");return Response.json({keys:[jwk]})};
const authRequest=token=>new Request(ORIGIN,{headers:{"Cf-Access-Jwt-Assertion":token}});
const verify=token=>verifyAccess(authRequest(token),env,{fetcher,now:()=>NOW});
const notice={action:"add",noticeId:"none",kind:"result",category:"Exam results",agency:"NTA",officialReference:"TEST-NOTICE-1",title:"Synthetic queue test",publishedDate:"2031-05-01",sourceUrl:"https://www.nta.gov.in/Example/notice.pdf",summary:"A synthetic fixture; never published or fetched.",reviewConfirmation:CONFIRM};
test("real RS256 signed Access claim must match exact issuer/audience/owner and time",async()=>{
 assert.deepEqual(await verify(access),{sub:SUB,email:EMAIL});
 for(const p of [{...claims,email:"other@example.test"},{...claims,aud:["b".repeat(64)]},{...claims,iss:"https://evil.example"},
  {...claims,exp:SEC},{...claims,iat:SEC+61},{...claims,nbf:SEC+61},{...claims,sub:""},{...claims,type:"org"}]){
  await assert.rejects(()=>verifyAccess(authRequest("bad"),env,{fetcher,now:()=>NOW}));
  const token=await jwt(p);await assert.rejects(()=>verify(token));
 }
});
test("Access token expiring during pinned key lookup is denied",async()=>{
 const near=await jwt({...claims,exp:SEC+1});
 let time=NOW;
 await assert.rejects(()=>verifyAccess(authRequest(near),env,{fetcher:async()=>{time=NOW+2000;return Response.json({keys:[jwk]})},now:()=>time}));
});
test("reject forged signature, algorithms, token-controlled keys, unconfigured env and bad JWKS",async()=>{
 const [h,p,s]=access.split(".");const forged=h+"."+p+"."+(s[0]==="A"?"B":"A")+s.slice(1);
 await assert.rejects(()=>verify(forged));
 for(const header of [{alg:"HS256",kid:"testkey"},{alg:"none",kid:"testkey"},{alg:"RS256",kid:"testkey",jku:"https://evil.example"},{alg:"RS256",kid:"unknown"}]){
  const token=await jwt(claims,header);await assert.rejects(()=>verify(token));
 }
 await assert.rejects(()=>verifyAccess(authRequest(access),{...env,ACCESS_AUD:""},{fetcher,now:()=>NOW}));
 await assert.rejects(()=>verifyAccess(authRequest(access),env,{fetcher:async()=>Response.json({keys:[jwk,jwk]}),now:()=>NOW}));
});
test("strict notice fields, allowed official host, stable immutable ID and exact issue envelope",async()=>{
 const v=await validateNotice(notice,NOW);assert.match(v.key,/^notice-[0-9a-f]{24}$/);
 const p=issuePayload(v.notice);assert.equal(p.title,"[Notice draft] "+notice.title);
 assert.equal(p.body,"### Action\n\nadd\n\n### Notice ID\n\nnone\n\n### Kind\n\nresult\n\n### Category\n\nExam results\n\n### Agency\n\nNTA\n\n### Official reference\n\nTEST-NOTICE-1\n\n### Title\n\nSynthetic queue test\n\n### Published date\n\n2031-05-01\n\n### Source URL\n\nhttps://www.nta.gov.in/Example/notice.pdf\n\n### Summary\n\nA synthetic fixture; never published or fetched.\n\n### Review confirmation\n\n"+CONFIRM+"\n");
 for(const action of ["correct","retract"]){assert.equal((await validateNotice({...notice,action,noticeId:v.key},NOW)).key,v.key);await assert.rejects(()=>validateNotice({...notice,action,noticeId:"notice-"+"0".repeat(24)},NOW))}
 for(const patch of [{sourceUrl:"https://nta.gov.in.evil.test/a.pdf"},{sourceUrl:"https://www.nta.gov.in/a?x=1"},
  {sourceUrl:"https://www.nta.gov.in/a%2fb"},{sourceUrl:"https://www.nta.gov.in/a/../b"},{sourceUrl:"http://nta.gov.in/a"},
  {summary:"<script>alert(1)</script>"},{summary:"Roll number 123456"},{summary:"mobile 1234567890"},{summary:"foo@example.test"},
  {publishedDate:"2031-02-30"},{publishedDate:"2031-05-03"},{kind:"unknown"},{reviewConfirmation:"yes"},{extra:"bad"}])
  await assert.rejects(()=>validateNotice({...notice,...patch},NOW));
});
test("preview token is signed, expires, bound to owner and action",async()=>{
 const user={sub:SUB},ticket=await signTicket(env,user,"submit",notice,NOW);
 assert.deepEqual(await verifyTicket(env,user,"submit",ticket,NOW),notice);
 await assert.rejects(()=>verifyTicket(env,{sub:"other"},"submit",ticket,NOW));
 await assert.rejects(()=>verifyTicket(env,user,"form",ticket,NOW));
 await assert.rejects(()=>verifyTicket(env,user,"submit",ticket,NOW+600000));
 const [p,s]=ticket.split(".");await assert.rejects(()=>verifyTicket(env,user,"submit",p+"."+(s[0]==="A"?"B":"A")+s.slice(1),NOW));
});
class Storage{
 constructor(){this.map=new Map();this.tail=Promise.resolve()}
 async get(k){return this.map.get(k)}
 async put(k,v){this.map.set(k,v)}
 async sync(){}
 async transaction(fn){const p=this.tail.then(()=>fn(this));this.tail=p.catch(()=>{});return p}
}
test("durable exact-draft duplicate suppression after successful and uncertain POST",async()=>{
 for(const failSend of [false,true]){
  const storage=new Storage();let writes=0,reads=0;
  const queue={verifyOwner:async()=>{reads++},send:async()=>{writes++;if(failSend)throw Error("transport");return 7}};
  const [a,b]=await Promise.all([enqueue({storage,queue,notice,now:()=>NOW}),enqueue({storage,queue,notice,now:()=>NOW})]);
  assert.equal(writes,1);assert.ok(a.status==="queued"||a.status==="uncertain"||a.status==="sending");assert.ok(b.status==="queued"||b.status==="uncertain"||b.status==="sending");
  const again=await enqueue({storage,queue,notice,now:()=>NOW+1000});
  assert.equal(again.status,failSend?"uncertain":"queued");assert.equal(again.duplicate,true);assert.equal(writes,1);assert.ok(reads>=1);
 }
 const storage=new Storage();let writes=0;
 await assert.rejects(()=>enqueue({storage,queue:{verifyOwner:async()=>{throw Error("wrong owner")},send:async()=>{writes++}},notice,now:()=>NOW}));
 assert.equal(writes,0);assert.equal(storage.map.size,0);
});
test("real GitHub client uses only fixed private repository, owner, issue create and exact readback",async()=>{
 const expected=issuePayload(notice),base="https://api.github.com",repo="/repos/lazyinvestor1209/sarkarPe",person={id:360935507,login:"lazyinvestor1209"};
 const issue={number:7,title:expected.title,body:expected.body,user:person,author_association:"OWNER",repository_url:base+repo,state:"open"};
 const calls=[];
 const mock=async (url,init)=>{assert.equal(init.redirect,"error");calls.push([url,init.method]);if(url===base+"/user")return Response.json(person);
  if(url===base+repo)return Response.json({id:1516419686,full_name:"lazyinvestor1209/sarkarPe",owner:person,private:true,archived:false,disabled:false,default_branch:"main"});
  if(url===base+repo+"/issues"){assert.equal(init.method,"POST");assert.deepEqual(JSON.parse(init.body),expected);return Response.json(issue,{status:201})}
  if(url===base+repo+"/issues/7")return Response.json(issue);throw Error("unexpected")};
 const queue=new GitHubQueue(env,mock);await queue.verifyOwner();assert.equal(await queue.send(expected),7);assert.equal(calls.length,4);
 const bad=new GitHubQueue(env,async (url,init)=>url===base+"/user"?Response.json({id:1,login:"other"}):mock(url,init));
 await assert.rejects(()=>bad.verifyOwner());
});
test("real admin handler denies unconfigured access, wrong host, cross-origin, tampered or missing confirmation; then queues only explicit preview",async()=>{
 let writes=0;
 const bindings={idFromName:k=>k,get:()=>({fetch:async (url,init)=>{
  if(url.endsWith("/status"))return Response.json([]);
  assert.ok(url.endsWith("/queue"));assert.deepEqual(JSON.parse(init.body),notice);writes++;
  return Response.json({status:"queued",issue:7});
 }})};
 const configured={...env,ADMIN_LEDGER:bindings},handler=createHandler({fetcher,clock:()=>NOW});
 const request=(path,method="GET",form=null,origin=ORIGIN,token=access,host=ORIGIN)=>new Request(host+path,{method,headers:{"Cf-Access-Jwt-Assertion":token,...(method==="POST"?{origin,"sec-fetch-site":"same-origin","content-type":"application/x-www-form-urlencoded"}:{})},...(form?{body:new URLSearchParams(form)}:{})});
 assert.equal((await handler.fetch(request("/"),{...configured,ADMIN_ENABLED:"false"})).status,404);
 assert.equal((await handler.fetch(request("/","GET",null,ORIGIN,access,"https://sarkarpe.com"),configured)).status,404);
 assert.equal((await handler.fetch(request("/","GET",null,ORIGIN,"bad"),configured)).status,403);
 const start=await handler.fetch(request("/"),configured);assert.equal(start.status,200);assert.match(start.headers.get("cache-control"),/no-store/);
 const html=await start.text(),csrf=html.match(/name="csrf" value="([^"]+)"/)[1];
 assert.equal((await handler.fetch(request("/preview","POST",{csrf,...notice},"https://evil.example"),configured)).status,400);
 assert.equal((await handler.fetch(request("/preview","POST",{csrf:"bad",...notice}),configured)).status,400);
 const preview=await handler.fetch(request("/preview","POST",{csrf,...notice}),configured);
 assert.equal(preview.status,200);assert.equal(writes,0);
 const ticket=(await preview.text()).match(/name="ticket" value="([^"]+)"/)[1];
 assert.equal((await handler.fetch(request("/submit","POST",{ticket,approve:"no"}),configured)).status,400);
 assert.equal((await handler.fetch(request("/submit","POST",{ticket:"bad",approve:"yes"}),configured)).status,400);
 assert.equal(writes,0);
 const done=await handler.fetch(request("/submit","POST",{ticket,approve:"yes"}),configured);
 assert.equal(done.status,200);assert.match(await done.text(),/has not been published/);assert.equal(writes,1);
});

import {readFileSync} from "node:fs";
test("shared cross-language notice contract fixtures",async()=>{const fixture=JSON.parse(readFileSync(new URL("./notice-contract-fixtures.json",import.meta.url),"utf8"));for(const t of fixture.valid)assert.equal((await validateNotice(t.input,Date.parse(fixture.now))).key,t.key,t.name);for(const t of fixture.invalid)await assert.rejects(()=>validateNotice(t.input,Date.parse(fixture.now)),t.name);});
