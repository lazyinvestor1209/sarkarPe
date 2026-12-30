import fs from 'node:fs/promises';
import {validatePrivateAutoArtifact,validateReplacement,validateNewPublication} from '../src/data/auto-notice-validator.mjs';
import {planRelease} from './auto-release-planner.mjs';
const root=new URL('../',import.meta.url);
const registry=JSON.parse(await fs.readFile(new URL('src/data/auto-source-registry.json',root),'utf8'));
const MAX=2_000_000;
const [candidateFile,dataFile,markerFile]=process.argv.slice(2);
const url='https://sarkarpe.com/notice-data-status.json';
async function read(file){const s=await fs.stat(file);if(s.size>MAX)throw Error('Oversized data');return JSON.parse(await fs.readFile(file,'utf8'))}
async function readback(){try{const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(10000),headers:{Accept:'application/json','Cache-Control':'no-cache','User-Agent':'SarkarPePublicationCheck'}});if(!res.ok||Number(res.headers.get('content-length')||0)>1024)return null;const reader=res.body.getReader(),decoder=new TextDecoder();let text='',n=0;while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>1024){await reader.cancel();return null}text+=decoder.decode(value,{stream:true})}return JSON.parse(text+decoder.decode())}catch{return null}}
const write=(file,obj)=>fs.writeFile(file,JSON.stringify(obj,null,2)+'\n');
if(!candidateFile||!dataFile||!markerFile||process.env.NOTICE_AUTO_RELEASE_ARMED!=='true')throw Error('Automatic release disabled');
// This script runs on the dedicated publication branch worktree, never main.
const next=validatePrivateAutoArtifact(await read(candidateFile),registry);
const previous=validatePrivateAutoArtifact(await read(dataFile),registry);
validateReplacement(previous,next);
validateNewPublication(previous,next,registry);
const marker=await read(markerFile);
const actual=next.records.length?await readback():null;
const plan=planRelease(next,previous,marker,new Date(),actual);
if(plan.changed)await write(dataFile,next);
await write(markerFile,plan.marker);
console.log(plan.status);
