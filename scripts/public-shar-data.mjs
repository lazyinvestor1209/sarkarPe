import {validatePublicSharArtifact,SHAR_PUBLIC_BRANCH} from '../src/data/public-shar-validator.mjs';
const repo='lazyinvestor1209/sarkarPe',repoId=1516419686;
export async function readPublicSharData(gitread,registry){
 const root='/repos/'+repo;
 const metadata=await gitread(root,null);
 if(metadata.id!==repoId||metadata.private!==false||metadata.default_branch!=='main'||metadata.full_name!==repo)throw Error('Unverified public repository');
 const ref=await gitread(root+'/git/ref/heads/'+SHAR_PUBLIC_BRANCH,null);
 if(ref.ref!=='refs/heads/'+SHAR_PUBLIC_BRANCH||ref.object?.type!=='commit'||!/^[a-f0-9]{40}$/.test(ref.object.sha))throw Error('Unverified public source ref');
 const sourceCommit=ref.object.sha;
 const doc=validatePublicSharArtifact(await gitread(root+'/contents/automated-notices.json?ref='+sourceCommit,null,true),registry);
 return {doc,sourceCommit};
}
