import {validateDraft,applyDraft,projectRecord,guardAgainstCollisions,releaseIdentities} from '../src/data/manual-notice-contract.mjs';
import {digest} from '../owner_admin/ticket.mjs';
import {boundedText} from '../owner_admin/auth.mjs';
import {ownerPublisher,requestBuild,readCurrentIdentities} from './public-release.mjs';
const INTERNAL='https://owner-notice-v2.internal',require=(ok)=>{if(!ok)throw Error('Private notice state unavailable')};
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json','cache-control':'no-store'}});
const validSub=s=>typeof s==='string'&&s.length>0&&s.length<=256;
const validPreview=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
export class OwnerNoticeLedger {
 constructor(state,env,{publisherFactory=ownerPublisher,readIndex=readCurrentIdentities,rebuild=requestBuild,clock=Date.now}={}){this.storage=state.storage;this.env=env;this.publisherFactory=publisherFactory;this.readIndex=readIndex;this.rebuild=rebuild;this.clock=clock}
 async alarm(){const draft=await this.storage.get('draft');if(draft&&draft.expires<=this.clock())await this.storage.delete('draft')}
 async fetch(req){
  try{
   const u=new URL(req.url);require(u.origin===INTERNAL&&!u.search&&!u.hash&&req.method==='POST'&&['/status','/draft','/confirm'].includes(u.pathname));
   require(this.env.OWNER_NOTICE_V2_ENABLED==='true');
   const input=JSON.parse(await boundedText(req,30000));require(validSub(input?.sub));
   const publisher=this.publisherFactory(this.env),now=this.clock();
   if(u.pathname==='/status'){
    require(Object.keys(input).length===1);
    const active=await this.storage.get('draft');
    if(active&&active.expires<=now)await this.storage.delete('draft');
    const current=await publisher.read(),last=await this.storage.get('last'),lock=await this.storage.get('lock');
    return json({records:current.doc.records,last:last?.sub===input.sub?last.result:null,locked:!!lock});
   }
   if(u.pathname==='/draft'){
    require(Object.keys(input).length===2);const draft=await validateDraft(input.draft,now);
    const current=await publisher.read(),proposed=await applyDraft(current.doc,draft,now);
    guardAgainstCollisions(releaseIdentities(proposed),await this.readIndex());
    const id=await digest(JSON.stringify([input.sub,draft,current.commit,current.digest,crypto.randomUUID()]));
    // Do not replace a draft while a publication intent is occupied.
    await this.storage.transaction(async tx=>{require(!await tx.get('lock'));await tx.put('draft',{id,sub:input.sub,draft,baseCommit:current.commit,baseDigest:current.digest,expires:now+600000})});
    await this.storage.setAlarm(now+600000);
    const record=proposed.records.find(r=>r.id===draft.id);
    return json({id,record,article:projectRecord(record)});
   }
   require(Object.keys(input).length===2&&validPreview(input.id));
   const claim=await this.storage.transaction(async tx=>{
    const last=await tx.get('last');if(last?.id===input.id&&last.sub===input.sub)return {existing:last.result};
    const lock=await tx.get('lock');if(lock)return {existing:{status:'uncertain',message:'A previous release needs reconciliation.'}};
    const draft=await tx.get('draft');require(draft&&draft.id===input.id&&draft.sub===input.sub&&draft.expires>now);
    await tx.put('lock',{id:input.id,sub:input.sub,phase:'checking'});return {draft};
   });
   if(claim.existing)return json(claim.existing);
   const draft=claim.draft;let attempted=false,readback;
   try{
    const current=await publisher.read();
    require(current.commit===draft.baseCommit&&current.digest===draft.baseDigest);
    const next=await applyDraft(current.doc,draft.draft,this.clock());
    guardAgainstCollisions(releaseIdentities(next),await this.readIndex());
    // Durable intent precedes the only external PUT; unknown response never retries.
    await this.storage.put('lock',{id:input.id,sub:input.sub,phase:'sending'});
    attempted=true;readback=await publisher.write(current,next);
   }catch{
    if(attempted){const result={status:'uncertain',message:'Public release may exist. Reconcile the fixed branch before another attempt.'};
     await this.storage.put('last',{id:input.id,sub:input.sub,result});return json(result)}
    await this.storage.transaction(async tx=>{await tx.delete('lock');await tx.delete('draft')});return json({status:'stale',message:'No public write was attempted. Preview the current release again.'},409);
   }
   let result={status:'data-released-build-unconfirmed',noticeId:draft.draft.id,revision:draft.draft.expectedRevision+1,commit:readback.commit,digest:readback.digest};
   // First record the confirmed public data before the independent build request.
   await this.storage.transaction(async tx=>{await tx.put('last',{id:input.id,sub:input.sub,result});await tx.delete('draft');await tx.put('lock',{id:input.id,sub:input.sub,phase:'data-released'})});
   try{const buildId=await this.rebuild(this.env);result={...result,status:'build-requested',buildId}}
   catch{/* Data is confirmed; never claim site deployment. Owner can request a rebuild in dashboard. */}
   await this.storage.transaction(async tx=>{await tx.put('last',{id:input.id,sub:input.sub,result});await tx.delete('lock')});
   return json(result);
  }catch{return json({status:'denied',message:'Request denied or private notice state unavailable.'},400)}
 }
}
