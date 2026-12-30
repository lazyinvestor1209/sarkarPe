// Private data reader runs only on explicitly armed production-main Workers Builds.
export function canReadPrivateNoticeData(env){return env.NOTICE_DATA_ENABLED==='true'&&env.WORKERS_CI==='1'&&env.WORKERS_CI_BRANCH==='main';}
