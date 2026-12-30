import {validatePublicSharArtifact,validatePublicSharState,validatePublicSharMarker,pendingPublicSharMatches,SHAR_PUBLIC_BRANCH} from '../src/data/public-shar-validator.mjs';
const repo='lazyinvestor1209/sarkarPe',repoId=1516419686;
export async function readPublicSharData(gitread,registry,options={}){
 const root='/repos/'+repo;
 const metadata=await gitread(root,null);
 if(metadata.id!==repoId||metadata.private!==false||metadata.default_branch!=='main'||metadata.full_name!==repo)throw Error('Unverified public repository');
 const ref=await gitread(root+'/git/ref/heads/'+SHAR_PUBLIC_BRANCH,null);
 if(ref.ref!=='refs/heads/'+SHAR_PUBLIC_BRANCH||ref.object?.type!=='commit'||!/^[a-f0-9]{40}$/.test(ref.object.sha))throw Error('Unverified public source ref');
 const sourceCommit=ref.object.sha;
 const doc=validatePublicSharArtifact(await gitread(root+'/contents/automated-notices.json?ref='+sourceCommit,null,true),registry,options);
 if(doc.records.length){
  // Pin marker and state to the same immutable commit. A spontaneous main
  // build must not newly render a stale pending artifact after source changes.
  const state=validatePublicSharState(await gitread(root+'/contents/public-shar-state.json?ref='+sourceCommit,null,true),registry,options);
  const marker=validatePublicSharMarker(await gitread(root+'/contents/release.json?ref='+sourceCommit,null,true),doc);
  if(marker.status!=='verified'&&!pendingPublicSharMatches(marker,state,doc,options.now||new Date()))throw Error('Pending public notice no longer observed');
 }
 return {doc,sourceCommit};
}
