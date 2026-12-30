// Server-side Cloudflare Access token validation. No JWT is trusted merely because a header exists.
const INVALID=()=>new Error("access-denied");
const TEAM=/^https:\/\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.cloudflareaccess\.com$/;
const EMAIL=/^[^\s@<>]{1,100}@[^\s@<>]{1,150}$/;
const BASE64URL=/^[A-Za-z0-9_-]+$/;
export function authConfig(env){
  const {ACCESS_TEAM_DOMAIN:issuer,ACCESS_AUD:aud,ADMIN_OWNER_EMAIL:email}=env;
  if(typeof issuer!=="string"||!TEAM.test(issuer)||issuer!==issuer.trim()||typeof aud!=="string"||aud.length!==64||!/^[0-9a-f]{64}$/.test(aud)
     ||typeof email!=="string"||!EMAIL.test(email)||email!==email.trim())throw INVALID();
  return {issuer,aud,email:email.toLowerCase()};
}
export function fromB64(s,max=16384){
  if(typeof s!=="string"||!BASE64URL.test(s)||s.length>max||s.length%4===1)throw INVALID();
  const raw=atob(s.replaceAll("-","+").replaceAll("_","/")+"=".repeat((4-s.length%4)%4));
  return Uint8Array.from(raw,c=>c.charCodeAt(0));
}
export const toB64=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
const decode=(s,max)=>JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(fromB64(s,max)));
const obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
export async function boundedText(response,max=65536){
  if(!response.body)throw INVALID();
  const reader=response.body.getReader(),decoder=new TextDecoder("utf-8",{fatal:true});
  let size=0,text="";
  try{for(;;){const {done,value}=await reader.read();if(done)break;
    size+=value.byteLength;if(size>max){await reader.cancel();throw INVALID()}
    text+=decoder.decode(value,{stream:true});
  }return text+decoder.decode()}finally{reader.releaseLock()}
}
export async function verifyAccess(request,env,{fetcher=fetch,now=()=>Date.now()}={}){
  const config=authConfig(env),token=request.headers.get("Cf-Access-Jwt-Assertion");
  if(typeof token!=="string"||token.length>20000)throw INVALID();
  const parts=token.split(".");if(parts.length!==3)throw INVALID();
  const [h,p,s]=parts,header=decode(h,2048),payload=decode(p,16000);
  if(!obj(header)||header.alg!=="RS256"||typeof header.kid!=="string"||!BASE64URL.test(header.kid)||header.kid.length>128
      ||["jku","x5u","jwk","crit"].some(k=>Object.hasOwn(header,k))||!obj(payload))throw INVALID();
  const seconds=Math.floor(now()/1000);
  if(payload.iss!==config.issuer||!Array.isArray(payload.aud)||payload.aud.some(x=>typeof x!=="string")||!payload.aud.includes(config.aud)
    ||!Number.isSafeInteger(payload.exp)||payload.exp<=seconds||!Number.isSafeInteger(payload.iat)||payload.iat>seconds+60||payload.iat>=payload.exp
    ||(Object.hasOwn(payload,"nbf")&&(!Number.isSafeInteger(payload.nbf)||payload.nbf>seconds+60))
    ||payload.type!=="app"||typeof payload.email!=="string"||payload.email.toLowerCase()!==config.email
    ||typeof payload.sub!=="string"||!payload.sub||payload.sub.length>256)throw INVALID();
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
  try{
    const response=await fetcher(config.issuer+"/cdn-cgi/access/certs",{redirect:"error",signal:controller.signal,headers:{accept:"application/json"}});
    if(response.status!==200)throw INVALID();
    const data=JSON.parse(await boundedText(response));
    if(!obj(data)||!Array.isArray(data.keys)||data.keys.length>20)throw INVALID();
    const matches=data.keys.filter(k=>obj(k)&&k.kid===header.kid);
    if(matches.length!==1)throw INVALID();
    const k=matches[0];
    if(k.kty!=="RSA"||(k.alg!==undefined&&k.alg!=="RS256")||(k.use!==undefined&&k.use!=="sig")||Object.hasOwn(k,"d")
      ||typeof k.n!=="string"||typeof k.e!=="string"||fromB64(k.n,1024).length<256||!fromB64(k.e,20).length)throw INVALID();
    const key=await crypto.subtle.importKey("jwk",{kty:"RSA",n:k.n,e:k.e,alg:"RS256",ext:true},
      {name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
    if(!await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,fromB64(s,2048),new TextEncoder().encode(h+"."+p)))throw INVALID();
    // The token can expire while the pinned keys are being fetched or verified.
    const verifiedAt=Math.floor(now()/1000);
    if(payload.exp<=verifiedAt||payload.iat>verifiedAt+60||(Object.hasOwn(payload,"nbf")&&payload.nbf>verifiedAt+60))throw INVALID();
    return {sub:payload.sub,email:config.email};
  }catch{throw INVALID()}finally{clearTimeout(timer)}
}
