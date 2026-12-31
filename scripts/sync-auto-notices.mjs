import fs from 'node:fs/promises';
import {readPublicAggregateData} from './public-aggregate-data.mjs';
import {aggregateConfigured} from '../src/data/public-aggregate-validator.mjs';
import {readPublicSharData} from './public-shar-data.mjs';
import {readGitHubPublicJson,PublicSharReadError,formatPublicSharFailure} from './public-shar-http.mjs';
import {canReadPrivateNoticeData,canReadPublicSharData,noticeDataStatus} from './auto-data-context.mjs';
import {validateAutoArtifact,validatePrivateAutoArtifact,emptyAutoArtifact} from '../src/data/auto-notice-validator.mjs';
const root=new URL('../',import.meta.url);
const registry=JSON.parse(await fs.readFile(new URL('src/data/auto-source-registry.json',root),'utf8'));
const repo='lazyinvestor1209/sarkarPe',repoId=1516419686;
const DATA_BRANCH='notice-public-data';
const MAX=2_000_000;
async function gitread(path,token,raw=false){
 if(!path.startsWith('/repos/'+repo))throw Error('Wrong source repository');
 const res=await fetch('https://api.github.com'+path,{redirect:'error',signal:AbortSignal.timeout(12000),headers:{...(token?{Authorization:'Bearer '+token}:{}),Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json','User-Agent':'SarkarPeReadOnlyBuild'}});
 if(!res.ok||Number(res.headers.get('content-length')||0)>MAX)throw Error('Automatic published data unavailable');
 const reader=res.body.getReader();const decoder=new TextDecoder();let out='',n=0;
 while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>MAX){await reader.cancel();throw Error('Automatic data too large')}out+=decoder.decode(value,{stream:true})}
 return JSON.parse(out+decoder.decode());
}
let doc=emptyAutoArtifact(),sourceCommit=null,mode='disabled',publicAttempt=false;
try{
 const privateRead=canReadPrivateNoticeData(process.env),publicSharRead=canReadPublicSharData(process.env);
 publicAttempt=publicSharRead;
 if(aggregateConfigured(registry)&&process.env.WORKERS_CI==='1'&&process.env.WORKERS_CI_BRANCH==='main'&&!publicSharRead)throw new PublicSharReadError('context','conflicting-flags');
 if(privateRead&&publicSharRead)throw new PublicSharReadError('context','conflicting-flags');
 if(privateRead){
  const token=process.env.NOTICE_DATA_READ_TOKEN;if(!token)throw Error('Read-only data credential missing');
  const metadata=await gitread('/repos/'+repo,token);
  if(metadata.id!==repoId||metadata.private!==true||metadata.default_branch!=='main')throw Error('Unverified repository');
  const ref=await gitread('/repos/'+repo+'/git/ref/heads/'+DATA_BRANCH,token);
  if(ref.ref!=='refs/heads/'+DATA_BRANCH||ref.object?.type!=='commit'||!/^[a-f0-9]{40}$/.test(ref.object.sha))throw Error('Unverified publication ref');
  sourceCommit=ref.object.sha;
  doc=validatePrivateAutoArtifact(await gitread('/repos/'+repo+'/contents/automated-notices.json?ref='+sourceCommit,token,true),registry);
  mode='private';
 }else if(publicSharRead){
  // Public, non-sensitive facts only. No read token, owner draft or private ref.
  if(aggregateConfigured(registry)){
   ({doc,sourceCommit}=await readPublicAggregateData(readGitHubPublicJson,registry));mode='public-aggregate';
  }else{({doc,sourceCommit}=await readPublicSharData(readGitHubPublicJson,registry));mode='public-shar';}
 }
 try{validateAutoArtifact(doc,registry);}catch(error){if(mode==='public-shar'||mode==='public-aggregate')throw new PublicSharReadError('artifact','validation');throw error;}
 const status=noticeDataStatus(doc,mode,sourceCommit);
 // Failure before write stops the build and leaves existing production untouched.
 await fs.writeFile(new URL('src/data/automated-notices.json',root),JSON.stringify(doc,null,2)+'\n');
 await fs.writeFile(new URL('public/notice-data-status.json',root),JSON.stringify(status)+'\n');
 console.log('Automatic notice data validated: '+doc.records.length+' source-checked records'+(sourceCommit?' from pinned publication commit':' (disabled)'));
}catch(error){if(publicAttempt)console.error('Public SHAR diagnostic: '+formatPublicSharFailure(error));console.error('Automatic notice data blocked; previous deployment retained. Check the read-only publication branch, permissions and validation.');process.exitCode=1}
