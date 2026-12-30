import fs from 'node:fs/promises';
import {allowedHook} from './auto-release-planner.mjs';
const [markerFile]=process.argv.slice(2);
if(process.env.NOTICE_AUTO_RELEASE_ARMED!=='true'||!markerFile)throw Error('Release disabled');
const marker=JSON.parse(await fs.readFile(markerFile,'utf8'));
if(marker.version!==1||marker.status!=='intent'||!/^[a-f0-9]{64}$/.test(marker.digest)||!Number.isSafeInteger(marker.attempts)||marker.attempts<1||marker.attempts>3)throw Error('No persisted intent');
const url=process.env.NOTICE_DEPLOY_HOOK_URL||'';
// Secret hook only, no redirects, no arbitrary destinations or log output.
if(!allowedHook(url))throw Error('Verified Cloudflare hook missing');
let status='ambiguous';
try{const res=await fetch(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),headers:{Accept:'application/json'}});if(res.ok)status='accepted'}catch{}
marker.status=status;
await fs.writeFile(markerFile,JSON.stringify(marker,null,2)+'\n');
console.log('Automatic publication request '+status+'; deployment readback is separate');
