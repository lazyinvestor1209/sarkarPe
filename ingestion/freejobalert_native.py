"""Native scheduled aggregate-only secondary discovery. No release authority."""
import datetime as dt
import json
import os
from pathlib import Path
from ingestion import freejobalert_discovery as F, public_shar, public_shar_slots as slots

ROOT=Path(__file__).resolve().parent.parent
WORKFLOW="lazyinvestor1209/sarkarPe/.github/workflows/public-shar-review.yml@refs/heads/main"
COLLECTIONS={"30 22 * * *":"am-collect","30 11 * * *":"pm-collect"}

def eligible_slot(env,event,now):
    public_shar.event_gate(env,event)
    if (env.get("GITHUB_EVENT_NAME")!="schedule" or env.get("GITHUB_WORKFLOW_REF")!=WORKFLOW
            or env.get("NOTICE_PUBLIC_SHAR_POLL_ARMED")!="true"
            or event.get("schedule") not in COLLECTIONS):
        return None
    route=slots.route(env,event,now,{})
    if route is None or route[1]!=COLLECTIONS[event["schedule"]]:
        return None
    return route[0]

def approval(registry,now):
    if registry.get("schemaVersion")!=1:
        raise ValueError("secondary schema not approved")
    rows=[r for r in registry.get("entries",[]) if r.get("id")=="freejobalert-india"]
    if len(rows)!=1:
        raise ValueError("secondary approval missing")
    row=rows[0]; review=row.get("feedReview") or {}
    if (row.get("status")!="metadata-discovery-approved"
            or row.get("scope")!="official-source-discovery-only"
            or row.get("automationApproved") is not True or row.get("publicationApproved") is not False
            or row.get("url")!=F.FEED or row.get("policyUrl")!=F.POLICY
            or review.get("purpose")!="private-metadata-discovery-only"
            or review.get("reviewedOn")!="2026-12-31"
            or review.get("expiresBefore")!="2027-01-30T00:00:00Z"
            or review.get("robots")!=F.ROBOTS or review.get("policyMarkerSha256")!=F.POLICY_MARKER_SHA256
            or review.get("advertisement")!="https://www.freejobalert.com/llms.txt"
            or review.get("privacy")!="https://www.freejobalert.com/privacy-policy/"):
        raise ValueError("secondary exact approval changed")
    expires=dt.datetime.fromisoformat(review["expiresBefore"].replace("Z","+00:00"))
    if not dt.datetime(2026,12,31,tzinfo=dt.timezone.utc)<=now<expires:
        raise ValueError("secondary approval expired")
    return expires

def run(env,event,registry,official,now,fetch=F.fetch_reviewed_feed):
    """No mutations/file/network publication; only aggregate counts may leave memory."""
    try:slot=eligible_slot(env,event,now)
    except Exception:raise F.SourceHold('event-held') from None
    if slot is None:
        return {"status":"not-due"}
    try:expiry=approval(registry,now)
    except Exception:raise F.SourceHold('policy-approval-held') from None
    raw=fetch(now,expiry,policy_pin=F.POLICY_MARKER_SHA256)
    # Per-observation dedup only: public repository must not retain item hashes.
    try:
        seen,stats=F.observe(raw,{},official,now)
        if len(seen)!=stats["unique"]:raise ValueError("dedup count mismatch")
    except Exception:raise F.SourceHold("feed-shape") from None
    return {"status":"observed","slot":slot,"received":stats["received"],
            "excluded":stats["excluded"],"safeUnique":stats["unique"],
            "matched":stats["unique"]-stats["unmatched"],"unmatched":stats["unmatched"],
            "officialCollectorIds":stats["newOfficialCollectorIds"],
            "scope":"per-observation metadata only; independent primary validation required"}

def main():
    # All failure strings are fixed; exceptions may contain publisher content.
    try:
        event=json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text())
        registry=json.loads((ROOT/"ingestion/secondary-discovery-registry.json").read_text())
        official=json.loads((ROOT/"src/data/auto-source-registry.json").read_text())
        result=run(os.environ,event,registry,official,dt.datetime.now(dt.timezone.utc))
    except F.SourceHold as held:
        result={"status":held.code,"scope":"independent primary collection unchanged"}
    except Exception:
        result={"status":"unavailable-or-policy-held","scope":"independent primary collection unchanged"}
    print(json.dumps(result,sort_keys=True,separators=(",",":")))

if __name__=="__main__":
    main()
