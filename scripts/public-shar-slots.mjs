// Fixed India time (UTC+05:30), matching ingestion/public_shar_slots.py.
const OFFSET=19800000,HOUR=3600000,MINUTE=60000;
export const FRESH_MINUTES=120;
export const SOURCE_ID='sdsc-shar-recruitment';
export const SCHEDULES=Object.freeze({'30 22 * * *':'am-collect','30 23 * * *':'am-release','30 11 * * *':'pm-collect'});
export function validSlot(key){
 if(typeof key!=='string'||!/^\d{4}-\d\d-\d\d:(?:am|pm)$/.test(key))return false;
 const date=new Date(key.slice(0,10)+'T00:00:00Z');return Number.isFinite(+date)&&date.toISOString().slice(0,10)===key.slice(0,10);
}
export function slotAt(now){
 const local=new Date(+now+OFFSET);if(!Number.isFinite(+local))throw Error('Invalid slot time');
 const hour=local.getUTCHours();
 if(hour<4)return new Date(+local-24*HOUR).toISOString().slice(0,10)+':pm';
 return local.toISOString().slice(0,10)+(hour<17?':am':':pm');
}
export function slotStart(slot,release=false){
 if(!validSlot(slot))throw Error('Invalid slot');
 const hour=slot.endsWith(':am')?(release?5:4):17;
 return Date.parse(slot.slice(0,10)+'T'+String(hour).padStart(2,'0')+':00:00Z')-OFFSET;
}
export function releaseDue(slot,now){return validSlot(slot)&&slotAt(now)===slot&&+now>=slotStart(slot,true)}
export function freshCollection(health,slot,now){
 const attempt=Date.parse(health?.last_attempt_at),success=Date.parse(health?.last_success_at);
 return health?.last_collection_slot===slot&&releaseDue(slot,now)&&health.status==='ok'&&Number.isFinite(attempt)&&attempt===success&&slotAt(attempt)===slot&&0<=+now-success&&+now-success<=FRESH_MINUTES*MINUTE;
}
