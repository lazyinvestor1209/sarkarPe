// Temporary CI readback of public dependency metadata only; no credentials.
import fs from 'node:fs';
const lock=JSON.parse(fs.readFileSync('package-lock.json','utf8'));
for(const pkg of Object.values(lock.packages||{}))if(pkg.resolved){
 const url=new URL(pkg.resolved);
 if(url.protocol!=='https:'||url.hostname!=='registry.npmjs.org'||url.username||url.password||url.search||url.hash)throw new Error('Unexpected lockfile source; inspect privately.');
}
const base64=Buffer.from(JSON.stringify(lock)).toString('base64');
const chunks=base64.match(/.{1,900}/g)||[];
console.log('SARKARPE_LOCK_COUNT='+chunks.length);
for(let i=0;i<chunks.length;i++)console.log('SARKARPE_LOCK_'+String(i).padStart(4,'0')+'='+chunks[i]);
