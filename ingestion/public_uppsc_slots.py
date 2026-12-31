"""Aggregate coordinator UPPSC poll: once per explicit named slot; no writes outside output."""
import argparse, datetime as dt, json, os
from pathlib import Path
from ingestion import public_shar, public_shar_slots as slots
from ingestion.uppsc_public_probe import run_probe, ProbeFailure
from ingestion.uppsc_notice_candidate import project_snapshot
SOURCE="uppsc-recruitment"
def state_valid(state):
    if set(state)!={"version","sourceId","lastCollectionSlot","status","attemptedAt","review"} or state["version"]!=1 or state["sourceId"]!=SOURCE or state["status"] not in ("never_checked","ok","blocked_or_failed"):
        raise ValueError("Unexpected UPPSC state")
    if state["status"]=="never_checked":
        if any(state[k] is not None for k in ("lastCollectionSlot","attemptedAt","review")):raise ValueError("Unexpected empty state")
    elif not slots.valid_key(state["lastCollectionSlot"]):
        raise ValueError("Invalid slot")
    return state
def collect(state,slot,now,probe=run_probe):
    state_valid(state)
    if slot!=slots.key_at(now) or state["lastCollectionSlot"] and state["lastCollectionSlot"]>=slot:
        return None
    observed=now.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    try:
        raw=probe()
        if raw["boardStatus"]!=200 or raw["robotsStatus"]!=404 or raw["copyrightStatus"]!=200 or raw["linkPolicyStatus"]!=200 or raw["repeatNewOrChanged"]!=0:raise ValueError("source evidence changed")
        review=project_snapshot({"inspected":raw["inspected"],"records":[x["record"] for x in raw["changes"]]},now)
    except (ValueError,ProbeFailure,KeyError,TypeError):
        return dict(state,lastCollectionSlot=slot,status="blocked_or_failed",attemptedAt=observed)
    return dict(state,lastCollectionSlot=slot,status="ok",attemptedAt=observed,review=review)
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--state",required=True);ap.add_argument("--output",required=True)
    args=ap.parse_args()
    registry=public_shar.engine.load_registry()
    spec=registry[SOURCE]
    if not spec.get("publicOnly") or spec.get("mode")!="uppsc-table-v1" or not all(spec.get(k) is True for k in ("publicSafeReviewed","publicationApproved","automationApproved","retentionApproved","privacyReviewed")):
        raise ValueError("UPPSC polling disabled")
    env=os.environ;event=json.loads(Path(env["GITHUB_EVENT_PATH"]).read_text())
    public_shar.event_gate(env,event)
    now=dt.datetime.now(dt.timezone.utc)
    begin=public_shar.pib.instant(spec["permissionReviewedAt"]);end=public_shar.pib.instant(spec["permissionExpiresAt"])
    if not begin<=now<end or end-begin>dt.timedelta(days=30):raise ValueError("UPPSC approval stale")
    state=state_valid(json.loads(Path(args.state).read_text()))
    route=slots.route(env,event,now,{"last_collection_slot":state["lastCollectionSlot"]})
    if route is None or not route[1].endswith("-collect"):return
    result=collect(state,route[0],now)
    if result is not None:Path(args.output).write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
if __name__=="__main__":
    try:main()
    except Exception:
        raise SystemExit("UPPSC collection context or state blocked; no publication.") from None
