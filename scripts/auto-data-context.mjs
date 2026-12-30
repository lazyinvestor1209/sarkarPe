// Private data reader runs only on explicitly armed production-main Workers Builds.
export function canReadPrivateNoticeData(env){return env.NOTICE_DATA_ENABLED==='true'&&env.WORKERS_CI==='1'&&env.WORKERS_CI_BRANCH==='main';}

// Separate public facts reader; cannot enable the private branch or preview data.
export function canReadPublicSharData(env){return env.NOTICE_PUBLIC_SHAR_DATA_ENABLED==='true'&&env.WORKERS_CI==='1'&&env.WORKERS_CI_BRANCH==='main';}
