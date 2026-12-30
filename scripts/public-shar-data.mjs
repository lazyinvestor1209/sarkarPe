import {validatePublicSharArtifact,validatePublicSharState,validatePublicSharMarker,pendingPublicSharMatches,SHAR_PUBLIC_BRANCH} from '../src/data/public-shar-validator.mjs';
import {PublicSharReadError} from './public-shar-http.mjs';
const repo='lazyinvestor1209/sarkarPe',repoId=1516419686;
export async function readPublicSharData(gitread,registry,options={}){
 const root='/repos/'+repo;
 const metadata=await gitread(root,null);
 if(metadata?.id!==repoId||metadata.private!==false||metadata.default_branch!=='main'||metadata.full_name!==repo)throw new PublicSharReadError('metadata','identity');
 const ref=await gitread(root+'/git/ref/heads/'+SHAR_PUBLIC_BRANCH,null);
 if(ref?.ref!=='refs/heads/'+SHAR_PUBLIC_BRANCH||ref.object?.type!=='commit'||!/^[a-f0-9]{40}$/.test(ref.object.sha))throw new PublicSharReadError('ref','identity');
 const sourceCommit=ref.object.sha;
 const artifact=await gitread(root+'/contents/automated-notices.json?ref='+sourceCommit,null,true);
 let doc;try{doc=validatePublicSharArtifact(artifact,registry,options);}catch{throw new PublicSharReadError('artifact','validation');}
 if(doc.records.length){
  // Pin marker and state to the same immutable commit. A spontaneous main
  // build must not newly render a stale pending artifact after source changes.
  const rawState=await gitread(root+'/contents/public-shar-state.json?ref='+sourceCommit,null,true);
  let state;try{state=validatePublicSharState(rawState,registry,options);}catch{throw new PublicSharReadError('state','validation');}
  const rawMarker=await gitread(root+'/contents/release.json?ref='+sourceCommit,null,true);
  let marker;try{marker=validatePublicSharMarker(rawMarker,doc);if(marker.status!=='verified'&&!pendingPublicSharMatches(marker,state,doc,options.now||new Date()))throw Error('Stale pending');}catch{throw new PublicSharReadError('marker','validation');}
 }
 return {doc,sourceCommit};
}
