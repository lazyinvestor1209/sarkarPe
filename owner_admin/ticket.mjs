import {fromB64,toB64} from "./auth.mjs";
const denied=()=>new Error("ticket-invalid");
async function key(env){
  const bytes=fromB64(env.ADMIN_TICKET_KEY,64);if(bytes.length!==32)throw denied();
  return crypto.subtle.importKey("raw",bytes,{name:"HMAC",hash:"SHA-256"},false,["sign","verify"]);
}
const enc=new TextEncoder(),dec=new TextDecoder("utf-8",{fatal:true});
export async function digest(text){const b=await crypto.subtle.digest("SHA-256",enc.encode(text));return Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("")}
export async function signTicket(env,user,type,payload,now=Date.now()){
  const claims={v:1,type,sub:user.sub,exp:Math.floor(now/1000)+600,nonce:toB64(crypto.getRandomValues(new Uint8Array(16))),payload};
  const body=toB64(enc.encode(JSON.stringify(claims)));
  return body+"."+toB64(new Uint8Array(await crypto.subtle.sign("HMAC",await key(env),enc.encode(body))));
}
export async function verifyTicket(env,user,type,ticket,now=Date.now()){
  try{
    if(typeof ticket!=="string"||ticket.length>16000)throw denied();
    const parts=ticket.split(".");if(parts.length!==2)throw denied();
    const [body,signature]=parts;
    if(!await crypto.subtle.verify("HMAC",await key(env),fromB64(signature,128),enc.encode(body)))throw denied();
    const p=JSON.parse(dec.decode(fromB64(body,15000))),seconds=Math.floor(now/1000);
    if(p?.v!==1||p.type!==type||p.sub!==user.sub||!Number.isSafeInteger(p.exp)||p.exp<=seconds||p.exp>seconds+600
      ||typeof p.nonce!=="string"||fromB64(p.nonce,64).length!==16)throw denied();
    return p.payload;
  }catch{throw denied()}
}
