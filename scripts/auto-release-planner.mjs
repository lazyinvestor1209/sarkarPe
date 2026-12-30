export function markerValid(m){return m&&m.version===1&&/^[a-f0-9]{64}$/.test(m.digest)&&Number.isSafeInteger(m.attempts)&&m.attempts>=0&&m.attempts<=3&&['ready','intent','accepted','ambiguous','verified','paused'].includes(m.status)&&/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(m.day)&&Number.isSafeInteger(m.dailyAttempts)&&m.dailyAttempts>=0&&m.dailyAttempts<=4&&(m.attempts===0||Number.isFinite(Date.parse(m.lastAttemptAt)))}
export function planRelease(next,previous,marker,now,actual){
 if(!markerValid(marker)||marker.digest!==previous.digest||!(now instanceof Date)||!Number.isFinite(+now))throw Error('Unverified release marker');
 marker={...marker};const day=now.toISOString().slice(0,10),changed=next.digest!==previous.digest;
 if(marker.day!==day){marker.day=day;marker.dailyAttempts=0}
 if(changed)marker={version:1,digest:next.digest,attempts:0,status:'ready',lastAttemptAt:null,day,dailyAttempts:marker.dailyAttempts};
 if(!next.records.length)return {marker,status:'empty',changed};
 if(actual?.version===1&&actual.digest===next.digest&&actual.count===next.records.length){marker.status='verified';return {marker,status:'verified',changed}}
 if(marker.status==='verified'){
  if(actual?.version===1&&typeof actual.digest==='string'&&(actual.digest!==next.digest||actual.count!==next.records.length))marker.status='paused';
  return {marker,status:actual?'readback_changed':'readback_unavailable',changed};
 }
 if(marker.status==='paused'||marker.attempts>=3||marker.dailyAttempts>=4||marker.attempts&&now-Date.parse(marker.lastAttemptAt)<2*3600000)return {marker,status:'waiting',changed};
 marker.attempts++;marker.dailyAttempts++;marker.lastAttemptAt=now.toISOString();marker.status='intent';
 return {marker,status:'intent',changed};
}
export function allowedHook(url){return typeof url==='string'&&/^https:\/\/api\.cloudflare\.com\/client\/v4\/workers\/builds\/deploy_hooks\/[A-Za-z0-9_-]{20,128}$/.test(url)}
