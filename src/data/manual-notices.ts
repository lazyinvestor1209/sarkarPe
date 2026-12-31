import data from './manual-notices.json' with {type:'json'};
import {validateRelease,projectRecord,releaseIdentities} from './manual-notice-contract.mjs';
const checked=await validateRelease(data);
const projected=checked.records.flatMap((r:any)=>{const p=projectRecord(r);return p?[p]:[]});
export const manualNotices=projected.map((p:any)=>p.notice);
export const manualDetails=Object.fromEntries(projected.map((p:any)=>[p.notice.id,p.detail]));
export const manualIdentityRows=releaseIdentities(checked);
const objects=new Map(projected.map((p:any)=>[p.notice.id,p]));
export function manualIdentity(n:{id:string}){return objects.get(n.id)?.notice===n}
export function manualSyllabusFor(n:{id:string}){return manualIdentity(n)?objects.get(n.id)?.syllabusUrl:undefined}
