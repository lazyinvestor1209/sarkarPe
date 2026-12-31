"""Public-only SHAR polling. Never reads owner drafts, secrets or raw stored HTML."""
import argparse, datetime as dt, json, os, re
from pathlib import Path
from ingestion import auto_notices as engine, pib, shar_html, public_shar_slots as slots
REPO="lazyinvestor1209/sarkarPe"
REPO_ID=1516419686
OWNER_ID="360935507"
PUBLIC_CRONS=slots.CRONS
PUBLIC_INTERVAL=60
POLL_SKIPPED=75
OUTSIDE_WINDOW=POLL_SKIPPED
HEALTH_FIELDS={"status","last_attempt_at","next_check_at","last_success_at","failures","last_observation","last_observed_id","last_observed_digest","last_collection_slot"}
STATUSES={"never_checked","ok","blocked_or_failed"}
OBSERVATIONS={"historical_closed_ignored","validated_listing","unconfirmed_revision_held"}

def event_gate(env,event):
    if env.get("GITHUB_REPOSITORY")!=REPO or env.get("GITHUB_REF")!="refs/heads/main" or env.get("GITHUB_RUN_ATTEMPT")!="1" or env.get("GITHUB_EVENT_NAME") not in ("schedule","workflow_dispatch"):raise ValueError("wrong public polling event")
    if env["GITHUB_EVENT_NAME"]=="schedule" and event.get("schedule") not in PUBLIC_CRONS:raise ValueError("wrong public schedule")
    repo=event.get("repository",{})
    if repo.get("id")!=REPO_ID or repo.get("full_name")!=REPO or repo.get("private") is not False or repo.get("default_branch")!="main":raise ValueError("exact public repository required")
    if env["GITHUB_EVENT_NAME"]=="workflow_dispatch" and env.get("GITHUB_ACTOR_ID")!=OWNER_ID:raise ValueError("owner dispatch only")

def empty():
    return {"version":1,"sourceId":shar_html.ID,"health":{"status":"never_checked"},"candidate":engine.artifact({},"live")}

def health_allowed(health):
    if not isinstance(health,dict) or set(health)-HEALTH_FIELDS or health.get("status") not in STATUSES:raise ValueError("unexpected public health data")
    if "failures" in health and (type(health["failures"]) is not int or not 0<=health["failures"]<=32):raise ValueError("invalid failures")
    if "last_observation" in health and health["last_observation"] not in OBSERVATIONS:raise ValueError("invalid observation")
    if "last_observed_id" in health and (not isinstance(health["last_observed_id"],str) or not re.fullmatch(r"auto-[a-f0-9]{24}",health["last_observed_id"])):raise ValueError("invalid observed source identity")
    if "last_observed_digest" in health and (not isinstance(health["last_observed_digest"],str) or not re.fullmatch(r"[a-f0-9]{64}",health["last_observed_digest"])):raise ValueError("invalid observed facts digest")
    for key in ("last_attempt_at","next_check_at","last_success_at"):
        if key in health:
            value=health[key]
            if not isinstance(value,str) or not re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|\+00:00)",value):raise ValueError("invalid public timestamp")
            pib.instant(value)
    if "last_collection_slot" in health:
        key=health["last_collection_slot"]
        if not slots.valid_key(key) or "last_attempt_at" not in health or slots.key_at(pib.instant(health["last_attempt_at"]))!=key:raise ValueError("invalid exact collection slot")
    return health

def import_state(document):
    # The workflow independently validates every prior record and its fact digest
    # with the static Node validator BEFORE it invokes this entry point.
    if not isinstance(document,dict) or set(document)!={"version","sourceId","health","candidate"} or document["version"]!=1 or document["sourceId"]!=shar_html.ID:raise ValueError("invalid public state")
    doc=document["candidate"]
    if set(doc)!={"version","mode","records","digest"} or doc["version"]!=1 or doc["mode"]!="live" or not isinstance(doc["records"],list) or len(doc["records"])>engine.MAX_RECORDS or engine.digest(doc["records"])!=doc["digest"]:raise ValueError("invalid candidate")
    state=engine.blank_state("live")
    state["sources"][shar_html.ID]=dict(health_allowed(document["health"]))
    for row in doc["records"]:
        key=row["notice"]["id"]
        if row["sourceId"]!=shar_html.ID or key in state["records"]:raise ValueError("foreign or duplicate record")
        # Revisions are immutable in the data ref history; the source can only
        # do a single open-to-closed advance for identical facts.
        state["records"][key]={"current":row,"history":[]}
    return state

def poll(document,spec,now,fetch=engine.request):
    if spec.get("publicOnly") is not True or spec.get("publicSafeReviewed") is not True or spec.get("id")!=shar_html.ID:raise ValueError("public source not approved")
    engine.approved_spec(spec,now,public_only=True)
    state=import_state(document)
    state["sources"][shar_html.ID].pop("last_collection_slot",None)
    status=engine.poll_source(state,spec,now,fetch=fetch,interval=PUBLIC_INTERVAL,ignore_new_closed=True,public_only=True)
    if status=="backoff":return document,status
    h=state["sources"][shar_html.ID]
    # Only fixed status/timestamps/counts. Never persist upstream headers (even
    # ETags), arbitrary response text, opted-in model state or quarantine blobs.
    health={k:h[k] for k in HEALTH_FIELDS if k in h}
    if state["quarantine"]:
        health["last_observation"]="unconfirmed_revision_held";health.pop("last_observed_digest",None)
    if "failures" in health:health["failures"]=min(32,health["failures"])
    result={"version":1,"sourceId":shar_html.ID,"health":health_allowed(health),"candidate":engine.export_state(state)}
    if len(engine.canonical(result))>engine.MAX_STATE_BYTES:raise ValueError("public state bound")
    return result,status

def main(argv=None,env=None,clock=None):
    parser=argparse.ArgumentParser();parser.add_argument("--state",type=Path,required=True);parser.add_argument("--output",type=Path,required=True);parser.add_argument("--decision",type=Path,required=True);args=parser.parse_args(argv)
    env=os.environ if env is None else env
    stage="configuration"
    try:
        if env.get("NOTICE_PUBLIC_SHAR_POLL_ARMED")!="true":raise ValueError("public polling disabled")
        stage="event"
        event=json.loads(Path(env["GITHUB_EVENT_PATH"]).read_text());event_gate(env,event)
        now=(clock or (lambda:dt.datetime.now(engine.UTC)))()
        stage="state"
        paths=[args.state.resolve(),args.output.resolve(),args.decision.resolve()]
        if len(set(paths))!=3 or args.state.stat().st_size>engine.MAX_STATE_BYTES or any(p.is_relative_to(engine.ROOT/"src") for p in paths[1:]):raise ValueError("invalid public output")
        doc=json.loads(args.state.read_text());import_state(doc);health=doc["health"]
        plan=slots.route(env,event,now,health)
        if not plan:
            print("Public SHAR skipped: no current named IST slot");return POLL_SKIPPED
        slot,phase=plan
        spec=engine.load_registry()[shar_html.ID]
        stage="source"
        engine.approved_spec(spec,now,public_only=True)
        existing=health.get("last_collection_slot")
        if phase.endswith("-release"):
            # Release-only never polls the official source. The JS release gate
            # independently verifies the same slot, observation, expiry and exact
            # publication record before considering a build.
            if existing!=slot or health.get("status")!="ok" or not health.get("last_success_at") or not health.get("last_attempt_at") or pib.instant(health["last_success_at"])!=pib.instant(health["last_attempt_at"]) or not dt.timedelta(0)<=now-pib.instant(health["last_success_at"])<=dt.timedelta(minutes=slots.FRESH_MINUTES):
                print("Public SHAR release skipped: no fresh successful collection for this slot");return POLL_SKIPPED
            engine.write_json(args.decision,{"action":"release","slot":slot,"release":True})
            print("Public SHAR release-only: verified collection slot");return 0
        if existing is not None and existing>=slot:
            print("Public SHAR poll skipped: named collection already recorded");return POLL_SKIPPED
        result,status=poll(doc,spec,now)
        if status=="backoff":
            print("Public SHAR poll skipped: durable source cooldown still active");return POLL_SKIPPED
        if status not in ("ok","blocked_or_failed"):raise ValueError("unknown collection outcome")
        result["health"]["last_collection_slot"]=slot
        health_allowed(result["health"])
        if len(engine.canonical(result))>engine.MAX_STATE_BYTES:raise ValueError("public state bound")
        stage="output"
        engine.write_json(args.output,result)
        engine.write_json(args.decision,{"action":"collect","slot":slot,"release":phase=="pm-collect" and status=="ok"})
        print("Public SHAR poll: "+status+"; validated candidate records="+str(len(result["candidate"]["records"])))
        return 0
    except (ValueError,TypeError,KeyError,OSError):
        raise SystemExit("Public SHAR poll blocked; stage="+stage+"; source or state unverified")
if __name__=="__main__":raise SystemExit(main())
