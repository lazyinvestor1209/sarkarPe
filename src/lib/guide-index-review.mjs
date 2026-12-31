// A source change on an eligible English guide requires a fresh exact review.
// This runs at build time only, not in browser code. Held guides remain independent.
import {createHash} from 'node:crypto';
import {REVIEWED_GUIDE_ROUTES} from './index-policy.mjs';
export const REVIEWED_GUIDE_SOURCE_PINS=Object.freeze({
 "aadhaar-mobile-update": "c705a3511262f0b7b955c0a4e4714d15add90d912e4a8a06889b16567fe54b47",
 "aadhaar-address-update": "2e9cadecf91d59bbc019403eb36a031a4e9687a6ebf2d98feef2c036114fdc06",
 "aadhaar-enrolment": "7636d1978499da13b7a86049cd5efb09f1b0266f17323e82bbc2234a171d9d29",
 "land-records": "1cf0d8fac3cf4a676047803ff63c6156c332eb093f8e8e9562091a6ccc0c6c3d"
});
export function validateReviewedGuideSources(guides){
 const routes=['/government-services/',...Object.keys(REVIEWED_GUIDE_SOURCE_PINS).map(id=>'/government-services/'+id+'/')];
 if(routes.length!==REVIEWED_GUIDE_ROUTES.length||routes.some(path=>!REVIEWED_GUIDE_ROUTES.includes(path)))throw new Error('Reviewed service route/source pin mismatch');
 for(const [id,digest] of Object.entries(REVIEWED_GUIDE_SOURCE_PINS)){
  const records=guides.filter(g=>g.id===id);
  if(records.length!==1||!records[0].sources.length||records[0].sources.some(s=>s.mode!=='link')||createHash('sha256').update(JSON.stringify(records[0]),'utf8').digest('hex')!==digest)throw new Error('Service guide changed; review the exact source before indexing: '+id);
 }
}
