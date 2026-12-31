// Private data reader runs only on explicitly armed production-main Workers Builds.
export function canReadPrivateNoticeData(env){return env.NOTICE_DATA_ENABLED==='true'&&env.WORKERS_CI==='1'&&env.WORKERS_CI_BRANCH==='main';}

// Separate public facts reader; cannot enable the private branch or preview data.
export function canReadPublicSharData(env){return env.NOTICE_PUBLIC_SHAR_DATA_ENABLED==='true'&&env.WORKERS_CI==='1'&&env.WORKERS_CI_BRANCH==='main';}

// Build diagnostics distinguish an enabled, empty data branch from disabled
// reads. The private branch SHA is never exported, even by an accidental caller.
export function noticeDataStatus(doc,mode='disabled',sourceCommit=null){
 if(!['disabled','private','public-shar','public-aggregate'].includes(mode)||!Array.isArray(doc?.records)||!/^[a-f0-9]{64}$/.test(doc?.digest||''))throw Error('Invalid notice data status');
 if(mode==='disabled'&&(doc.records.length!==0||sourceCommit!==null))throw Error('Disabled notice status must be empty');
 if(['public-shar','public-aggregate'].includes(mode)&&!/^[a-f0-9]{40}$/.test(sourceCommit||''))throw Error('Unverified public publication commit');
 return {version:1,digest:doc.digest,count:doc.records.length,mode,...(['public-shar','public-aggregate'].includes(mode)?{sourceCommit}:{})};
}
