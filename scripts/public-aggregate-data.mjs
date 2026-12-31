import {renderAggregate,aggregateSourceEnabled} from '../src/data/public-aggregate-validator.mjs';
import {PublicSharReadError} from './public-shar-http.mjs';
const repo='lazyinvestor1209/sarkarPe',repoId=1516419686;
export async function readPublicAggregateData(gitread,registry,{now=new Date(),curated=[]}={}){
 if(!aggregateSourceEnabled(registry))throw new PublicSharReadError('context','validation');
 const root='/repos/'+repo,metadata=await gitread(root,null);
 if(metadata?.id!==repoId||metadata.private!==false||metadata.default_branch!=='main'||metadata.full_name!==repo)throw new PublicSharReadError('metadata','identity');
 const ref=await gitread(root+'/git/ref/heads/shar-public-data',null),sourceCommit=ref?.object?.sha;
 if(ref?.ref!=='refs/heads/shar-public-data'||ref.object?.type!=='commit'||!/^[a-f0-9]{40}$/.test(sourceCommit||''))throw new PublicSharReadError('ref','identity');
 const read=path=>gitread(root+'/contents/'+path+'?ref='+sourceCommit,null,true);
 const [state,shar,uppsc]=await Promise.all([read('aggregate-release.json'),read('public-shar-state.json'),read('uppsc-state.json')]);
 try{return {doc:renderAggregate(state,shar,uppsc,registry,now,curated),sourceCommit}}
 catch{throw new PublicSharReadError('artifact','validation')}
}
