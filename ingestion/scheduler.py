"""Private hourly source review scheduler. No public writes; disabled by default."""
import argparse
import datetime as dt
import json
import os
from pathlib import Path
import urllib.request
from ingestion import pib,notice_queue as nq

MAX_STATE=1_500_000
def empty_state():return {"version":1,"slots":{},"pib":pib.empty(),"owner_queue":nq.blank_queue()}
def poll_interval(env):
    value=env.get("NOTICE_POLL_INTERVAL_MINUTES","60") or "60"
    if value not in ("30","60"):raise ValueError("unsupported polling cadence")
    return int(value)
def slot(now,interval=60):
    at=now.astimezone(pib.UTC)
    if interval==60:return at.strftime("%Y-%m-%dT%H:00Z")
    if interval!=30:raise ValueError("unsupported polling cadence")
    anchor=(int(at.timestamp())-1020)//1800*1800+1020
    return dt.datetime.fromtimestamp(anchor,pib.UTC).strftime("%Y-%m-%dT%H:%MZ")
def poll_window(now,interval=60):
    minute=now.astimezone(pib.UTC).minute
    if interval==60:return 17<=minute<55
    if interval!=30:raise ValueError("unsupported polling cadence")
    return (minute-17)%30<27
def load(path):
    if not path.exists():return empty_state()
    if path.stat().st_size>MAX_STATE:raise ValueError("private state too large")
    value=json.loads(path.read_text())
    if value.get("version")!=1 or set(value)!={"version","slots","pib","owner_queue"}:raise ValueError("unknown scheduler state")
    return value

def write_state(path,state):
    import tempfile
    raw=pib.serialized(state)
    if len(raw)>MAX_STATE:raise ValueError("private state capacity reached")
    fd,tmp=tempfile.mkstemp(dir=path.parent)
    try:
        with os.fdopen(fd,"wb") as handle:handle.write(raw);handle.flush();os.fsync(handle.fileno())
        os.replace(tmp,path)
    finally:
        if os.path.exists(tmp):os.unlink(tmp)

def poll(state, now, run_id, armed=False, permission=None, fetch=pib.request,interval=60):
    k=slot(now,interval)
    if k in state["slots"]:return "duplicate_slot"
    if not armed:return "disabled"
    if not poll_window(now,interval):return "outside_window"
    before=state["pib"]["health"].get("last_attempt_at")
    pib.check(state["pib"],now,permission,fetch)
    report=pib.report(state["pib"],now)
    changed=before!=state["pib"]["health"].get("last_attempt_at")
    state["slots"][k]={"run_id":str(run_id),"status":report["health"] if changed else "backoff",
                          "source_stale":report["stale"],"publication_stale":report["publication_stale"],
                          "checked_at":pib.iso(now)}
    for old in sorted(state["slots"])[:-(192 if interval==30 else 96)]:del state["slots"][old]
    return state["slots"][k]["status"]

def read_current_issue(number, token):
    if not token:raise ValueError("issue read token required")
    req=urllib.request.Request("https://api.github.com/repos/"+nq.REPO+"/issues/"+str(number),
      headers={"Authorization":"Bearer "+token,"Accept":"application/vnd.github+json","User-Agent":"SarkarPeReviewQueue"})
    opener=urllib.request.build_opener(pib.NoRedirect(),urllib.request.ProxyHandler({}))
    with opener.open(req,timeout=10) as res:
        data=res.read(100_001)
        if len(data)>100_000:raise ValueError("issue response too large")
        return json.loads(data)

def poll_event_gate(env,event):
    if env.get("GITHUB_REPOSITORY")!=nq.REPO or env.get("GITHUB_REF")!="refs/heads/main" or env.get("GITHUB_RUN_ATTEMPT")!="1" or env.get("GITHUB_EVENT_NAME") not in ("schedule","workflow_dispatch"):
        raise ValueError("unapproved scheduler route")
    repo=event.get("repository",{})
    if repo.get("id")!=nq.REPO_ID or repo.get("private") is not True or repo.get("default_branch")!="main":
        raise ValueError("private repository required")

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("mode",choices=("poll","owner-issue"))
    parser.add_argument("--state",type=Path,required=True)
    parser.add_argument("--permission",type=Path)
    args=parser.parse_args();now=dt.datetime.now(pib.UTC)
    state=load(args.state)
    try:
        if args.mode=="poll":
            if os.getenv("NOTICE_INGESTION_ARMED")!="true":print("Source polling disabled");return
            event=json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text())
            poll_event_gate(os.environ,event)
            permission=json.loads(args.permission.read_text()) if args.permission and args.permission.exists() else None
            result=poll(state,now,os.environ["GITHUB_RUN_ID"],True,permission,interval=poll_interval(os.environ))
        else:
            if os.getenv("NOTICE_OWNER_QUEUE_ARMED")!="true":print("Owner queue disabled");return
            payload=json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text())
            issue=nq.event_gate(payload,now,os.environ)
            nq.validate_current_issue(issue,read_current_issue(issue["number"],os.getenv("NOTICE_READ_TOKEN")))
            result=nq.ingest(state["owner_queue"],issue,now,os.environ["GITHUB_RUN_ID"])
        # Validate any separately approved, exact-digest records before committing.
        # The source and owner-form pipeline cannot promote records themselves.
        candidate=nq.publication_candidate(state["owner_queue"],now)
        write_state(args.state,state)
        write_state(args.state.with_name("publication-candidate.json"),{"version":1,"notices":candidate})
        print("Private queue operation: "+result)
    except (ValueError,KeyError,OSError,TypeError):
        # Do not log issue body, token, URL or sensitive upstream data.
        raise SystemExit("Private notice operation blocked; inspect reviewed source policy and event integrity.")

if __name__=="__main__":main()
