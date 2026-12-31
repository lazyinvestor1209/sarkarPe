import fs from 'node:fs/promises';
import {emptyRelease} from '../src/data/manual-notice-contract.mjs';
import {PublicRelease} from '../owner_notice_v2/public-release.mjs';
export const enabled=env=>env.NOTICE_MANUAL_DATA_ENABLED==='true'&&env.WORKERS_CI==='1'&&env.WORKERS_CI_BRANCH==='main';
let doc=emptyRelease();
try{
 if(enabled(process.env))doc=(await new PublicRelease().read()).doc;
 await fs.writeFile(new URL('../src/data/manual-notices.json',import.meta.url),JSON.stringify(doc,null,2)+'\n');
 console.log('Manual notice records validated: '+doc.records.length+(enabled(process.env)?' (public release)':' (disabled)'));
}catch{console.error('Manual notice public release unavailable; previous website deployment retained.');process.exitCode=1}
