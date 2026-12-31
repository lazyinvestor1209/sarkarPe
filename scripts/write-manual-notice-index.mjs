// Only explicitly activated prod-main builds emit the public dedup index.
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {validateIdentityIndex} from '../src/data/manual-notice-contract.mjs';
const enabled=process.env.NOTICE_MANUAL_DATA_ENABLED==='true'&&process.env.WORKERS_CI==='1'&&process.env.WORKERS_CI_BRANCH==='main';
try{
 if(enabled){
  const {nonManualIdentityRows}=await import('../src/data/action-notices.ts');
  const index={version:1,generatedAt:new Date().toISOString(),records:nonManualIdentityRows};
  validateIdentityIndex(index);
  await fs.writeFile(new URL('../dist/manual-notice-identity-index.json',import.meta.url),JSON.stringify(index,null,2)+'\n');
  const data=JSON.parse(await fs.readFile(new URL('../src/data/manual-notices.json',import.meta.url),'utf8'));
  const canonical=JSON.stringify(data,null,2)+'\n';
  await fs.writeFile(new URL('../dist/manual-notice-data-status.json',import.meta.url),JSON.stringify({version:1,sequence:data.sequence,count:data.records.filter(r=>r.status==='active').length,digest:createHash('sha256').update(canonical).digest('hex')})+'\n');
 }else{
  await fs.rm(new URL('../dist/manual-notice-identity-index.json',import.meta.url),{force:true});
  await fs.rm(new URL('../dist/manual-notice-data-status.json',import.meta.url),{force:true});
 }
}catch{console.error('Manual notice identity/status validation failed; previous deployment retained.');process.exitCode=1}
