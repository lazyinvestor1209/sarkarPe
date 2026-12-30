"""One-time owner-authorized orphan seed bootstrap; never poll or publish."""
import argparse, datetime as dt, json, os, re, subprocess, tempfile
from pathlib import Path
from ingestion import auto_notices as engine, public_shar as public
BRANCH="shar-public-data"
REF="refs/heads/"+BRANCH
SEEDS=("automated-notices.json","public-shar-state.json","release.json")
PREFIX="ingestion/bootstrap-shar-public-data/"
SEED_BLOBS={"automated-notices.json":"51438f88151a483827d86fd56086bbf614b43a87","public-shar-state.json":"13c1fb98d7152d3fcb0b39b7a692b428b0167f03","release.json":"9a49f396954208f0c86976317232d00c511ed574"}
CONFIRM="INITIALIZE PUBLIC SHAR"

def gate(env,event):
    if env.get("GITHUB_ACTIONS")!="true" or env.get("GITHUB_EVENT_NAME")!="workflow_dispatch":raise ValueError("bootstrap requires owner GitHub dispatch")
    public.event_gate(env,event)
    if event.get("inputs",{}).get("confirm")!=CONFIRM:raise ValueError("explicit bootstrap confirmation required")
    for flag in ("NOTICE_PUBLIC_SHAR_POLL_ARMED","NOTICE_PUBLIC_SHAR_RELEASE_ARMED"):
        if env.get(flag,"") not in ("","false"):raise ValueError("disable polling and release before bootstrap")

def validate_seeds(values):
    if set(values)!=set(SEEDS):raise ValueError("exact seed files required")
    state=public.empty()
    if values["public-shar-state.json"]!=state or values["automated-notices.json"]!=state["candidate"]:raise ValueError("only empty public seed allowed")
    marker={"version":1,"digest":state["candidate"]["digest"],"attempts":0,"dailyAttempts":0,"day":"2026-12-30","status":"ready","lastAttemptAt":None,"pendingObservation":None}
    if values["release.json"]!=marker:raise ValueError("invalid empty release seed")

def git(repo,*args,env=None,allow=False):
    result=subprocess.run(["git","-C",str(repo),*args],env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=False)
    if result.returncode and not allow:raise ValueError("git bootstrap validation failed")
    return result

def checked_sha(data):
    val=data.decode("ascii").strip()
    if not re.fullmatch(r"[a-f0-9]{40}",val):raise ValueError("expected Git commit/blob SHA")
    return val

def assert_absent(repo):
    result=git(repo,"ls-remote","--exit-code","origin",REF,allow=True)
    if result.returncode!=2 or result.stdout.strip():raise ValueError("public ref exists or cannot be checked")

def current_main(repo,head):
    remote=git(repo,"ls-remote","--exit-code","origin","refs/heads/main").stdout.decode("ascii").strip()
    if remote!=head+"\trefs/heads/main":raise ValueError("main changed during bootstrap")

def create_orphan(repo):
    head=checked_sha(git(repo,"rev-parse","HEAD").stdout)
    current_main(repo,head);assert_absent(repo)
    values={};blobs={}
    for name in SEEDS:
        path=PREFIX+name
        sha=checked_sha(git(repo,"rev-parse",head+":"+path).stdout)
        if sha!=SEED_BLOBS[name]:raise ValueError("seed does not match reviewed blob")
        if git(repo,"ls-tree",head,"--",path).stdout.decode("ascii").strip()!=f"100644 blob {sha}\t{path}":raise ValueError("nonregular seed")
        raw=git(repo,"show",head+":"+path).stdout
        if len(raw)>8192:raise ValueError("oversized seed")
        values[name]=json.loads(raw);blobs[name]=sha
    validate_seeds(values)
    with tempfile.TemporaryDirectory(prefix="shar-orphan-index-") as tmp:
        # Dedicated temporary index; never use the existing checkout index/tree.
        env={**os.environ,"GIT_INDEX_FILE":str(Path(tmp)/"index"),
             "GIT_AUTHOR_NAME":"SarkarPe public SHAR bootstrap","GIT_AUTHOR_EMAIL":"github-actions[bot]@users.noreply.github.com",
             "GIT_COMMITTER_NAME":"SarkarPe public SHAR bootstrap","GIT_COMMITTER_EMAIL":"github-actions[bot]@users.noreply.github.com"}
        git(repo,"read-tree","--empty",env=env)
        for name,sha in blobs.items():git(repo,"update-index","--add","--cacheinfo",f"100644,{sha},{name}",env=env)
        tree=checked_sha(git(repo,"write-tree",env=env).stdout)
        expected="\n".join(f"100644 blob {blobs[name]}\t{name}" for name in sorted(SEEDS))
        if git(repo,"ls-tree",tree,env=env).stdout.decode("ascii").strip()!=expected:raise ValueError("nonexact orphan seed tree")
        # No -p argument: a true initial commit, no main history.
        commit=checked_sha(git(repo,"commit-tree",tree,"-m","Initialize exact empty public SHAR data",env=env).stdout)
        if git(repo,"rev-list","--parents","-n","1",commit,env=env).stdout.decode("ascii").strip()!=commit:raise ValueError("bootstrap commit has a parent")
        if checked_sha(git(repo,"rev-parse",commit+"^{tree}",env=env).stdout)!=tree:raise ValueError("bootstrap tree mismatch")
        current_main(repo,head);assert_absent(repo)
        # No force, no other refs, and a concurrent different orphan cannot
        # fast-forward; a race fails closed.
        git(repo,"push","origin",commit+":"+REF,env=env)
        if git(repo,"ls-remote","--exit-code","origin",REF).stdout.decode("ascii").strip()!=commit+"\t"+REF:raise ValueError("bootstrap ref unconfirmed")
        return commit

def verify_production_remote(repo):
    expected='https://github.com/'+public.REPO
    remote=git(repo,'remote','get-url','origin').stdout.decode('ascii').strip()
    if remote not in (expected,expected+'.git'):raise ValueError('unverified remote')

def main():
    parser=argparse.ArgumentParser();parser.add_argument("--repo",type=Path,required=True);args=parser.parse_args()
    try:
        event=json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text());gate(os.environ,event)
        engine.approved_spec(engine.load_registry()[public.shar_html.ID],dt.datetime.now(engine.UTC),public_only=True)
        verify_production_remote(args.repo)
        sha=create_orphan(args.repo)
        print("Empty public SHAR orphan ref verified: "+sha)
    except (ValueError,TypeError,KeyError,OSError,subprocess.SubprocessError):raise SystemExit("Public SHAR bootstrap blocked; verify owner, approvals, exact seeds and absent ref")
if __name__=="__main__":main()
