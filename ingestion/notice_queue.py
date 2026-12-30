"""Private durable notice review queue; never publishes to website or main."""
import datetime as dt
import hashlib
import json
import re
import urllib.parse

UTC=dt.timezone.utc
OWNER_ID=360935507
REPO_ID=1516419686
REPO="lazyinvestor1209/sarkarPe"
KINDS={"result","job","admit-card","answer-key","scheme","policy"}
FIELDS=("Action","Notice ID","Kind","Category","Agency","Official reference","Title","Published date","Source URL","Summary","Review confirmation")
CONFIRM="I verified the official source and wrote an original summary without personal data."
# Restrictive central official hosts only, current public hyperlink policy reviewed.
# Membership never authorizes automated access, retrieval of candidate data or republication.
LINK_POLICIES={
 "nta.gov.in":"https://www.nta.gov.in/policies/hyperlinking/",
 "www.nta.gov.in":"https://www.nta.gov.in/policies/hyperlinking/",
 "www.upsc.gov.in":"https://cms.upsc.gov.in/website-policies/",
 "cms.upsc.gov.in":"https://cms.upsc.gov.in/website-policies/",
}
# Only exact source policy + separately verified adapter can enable automatic data.
AUTOMATIC_PUBLICATION_SOURCES=frozenset()
MAX_NOTICES=1000
MAX_EVENTS=2000
IDENTITY_RE=re.compile(r"\b[A-Z]{5}[0-9]{4}[A-Z]\b|\b[A-Z]{3}[0-9]{7}\b|\b[A-Z][0-9]{7}\b|\b(?:pan|passport|voter|epic|aadhaar|aadhar|roll|registration|application|candidate|student)\s*(?:id\b|no\.?\b|number\b|#|:)\s*[:#]?\s*[\w-]+|\b(?:candidate|student|applicant)\s+(?:name|details|list|record|marks|score|rank|selected|[A-Z][a-z]+\s+[A-Z][a-z]+)\b|\b(?:selected|shortlisted|qualified)\s+candidate(?:s)?\s+(?:list|name|roll)\b",re.I)
PRIVATE_PATH=re.compile(r"(?:^|/)(?:candidate|student|scorecard|individual-result|login|account|profile|merit-list|roll-number)(?:[/_.-]|$)|(?:^|/)\d{10,}(?:\.[A-Za-z0-9]+)?(?:/|$)",re.I)

def utcstamp(value):
    result=dt.datetime.fromisoformat(value.replace("Z","+00:00"))
    if result.tzinfo is None: raise ValueError("timestamp missing timezone")
    return result.astimezone(UTC)

def iso(now): return now.astimezone(UTC).isoformat()
def key_for(agency, reference, kind):
    value="|".join(v.casefold().strip() for v in (agency,reference,kind))
    return "notice-"+hashlib.sha256(value.encode("utf-8")).hexdigest()[:24]

def blank_queue():return {"version":1,"notices":{},"events":{}}

def clean(value,limit):
    if not isinstance(value,str) or not 1<=len(value.strip())<=limit:raise ValueError("field length invalid")
    if any(ord(ch)<32 or ord(ch)==127 for ch in value) or re.search(r"[<>\[\]@]|https?://|www\.|^#{1,6}\s",value,re.I):
        raise ValueError("unsafe text")
    # Avoid obvious candidate identity/contact sequences; human review remains mandatory.
    if re.search(r"(?<!\w)(?:\d[ -]?){10,}(?!\w)|\b(?:roll|registration|aadhaar|phone|mobile)\s*(?:no\.?|number|#|:)\s*\d",value,re.I) or IDENTITY_RE.search(value):
        raise ValueError("possible private identifying data")
    return value.strip()

def safe_source(raw):
    u=urllib.parse.urlsplit(raw.strip())
    if u.scheme!="https" or u.netloc.lower() not in LINK_POLICIES or u.fragment or u.query or u.username or u.password:
        raise ValueError("source URL requires verified allowed official link policy; no credentials or query")
    path=u.path
    if not path.startswith("/") or "%" in path or "//" in path or ".." in path.split("/") or not re.fullmatch(r"/[A-Za-z0-9_./-]*",path):
        raise ValueError("unsupported source path")
    # Generic official source directory is not a verified individual notice.
    if path=="/":raise ValueError("specific official notice path required")
    if PRIVATE_PATH.search(path) or IDENTITY_RE.search(path.replace("/"," ")):raise ValueError("possible candidate-specific source path")
    return urllib.parse.urlunsplit(("https",u.netloc.lower(),path,"",""))

def parse_issue(body):
    if not isinstance(body,str) or len(body)>4000:raise ValueError("issue body size")
    parts=re.split(r"(?m)^### ([A-Za-z ]+)\s*$",body.strip())
    if parts[0].strip() or tuple(parts[1::2])!=FIELDS:raise ValueError("unknown form schema")
    return {name:val.strip() for name,val in zip(parts[1::2],parts[2::2])}

def event_gate(payload, now, env):
    if env.get("GITHUB_EVENT_NAME")!="issues" or env.get("GITHUB_REPOSITORY")!=REPO or env.get("GITHUB_REF")!="refs/heads/main":
        raise ValueError("wrong issue event route")
    if env.get("GITHUB_RUN_ATTEMPT")!="1" or env.get("GITHUB_ACTOR_ID")!=str(OWNER_ID):
        raise ValueError("owner first run required")
    repo=payload.get("repository",{}); i=payload.get("issue",{}); sender=payload.get("sender",{})
    if repo.get("id")!=REPO_ID or repo.get("full_name")!=REPO or repo.get("private") is not True or repo.get("default_branch")!="main":
        raise ValueError("wrong or nonprivate repository")
    if payload.get("action")!="opened" or sender.get("id")!=OWNER_ID or sender.get("type")!="User" or i.get("user",{}).get("id")!=OWNER_ID:
        raise ValueError("unauthorized issue")
    if not isinstance(i.get("id"),int) or i["id"]<=0 or not isinstance(i.get("number"),int) or i["number"]<=0 or i.get("pull_request"):
        raise ValueError("not an issue")
    if not isinstance(i.get("title"),str) or not i["title"].startswith("[Notice draft] "):
        raise ValueError("wrong issue title")
    created=utcstamp(i["created_at"]); updated=utcstamp(i["updated_at"])
    if updated!=created or not dt.timedelta(0)<=now-created<=dt.timedelta(minutes=30):
        raise ValueError("edited, replayed or stale issue")
    return i

def validate_current_issue(event_issue,current):
    for field in ("id","number","title","body","created_at","updated_at"):
        if current.get(field)!=event_issue.get(field):raise ValueError("issue changed since event")
    if current.get("user",{}).get("id")!=OWNER_ID or current.get("state")!="open" or current.get("pull_request"):
        raise ValueError("issue no longer eligible")

def validate_draft(values, now):
    if values["Review confirmation"]!=CONFIRM:raise ValueError("explicit review confirmation missing")
    action=values["Action"]
    if action not in ("add","correct","retract"):raise ValueError("invalid action")
    kind=values["Kind"]
    if kind not in KINDS:raise ValueError("invalid kind")
    agency=clean(values["Agency"],100); reference=clean(values["Official reference"],120)
    if not agency.isascii() or not reference.isascii() or "|" in agency or "|" in reference:raise ValueError("source identity must be ASCII for consistent key")
    row={"kind":kind,"agency":agency,"category":clean(values["Category"],80),
         "title":clean(values["Title"],140),"summary":clean(values["Summary"],500),
         "reference":reference,"sourceUrl":safe_source(values["Source URL"])}
    date=values["Published date"]
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}",date):raise ValueError("exact publication date required")
    when=dt.date.fromisoformat(date)
    if when>now.date() or when.year<2000:raise ValueError("invalid publication date")
    row["publishedAt"]=date
    key=key_for(agency,reference,kind)
    target=values["Notice ID"]
    if action=="add" and target!="none":raise ValueError("new draft must use none")
    if action!="add" and (not re.fullmatch(r"notice-[a-f0-9]{24}",target) or key!=target):
        raise ValueError("correction or retraction must retain exact source identity")
    return action,key,row

def ingest(queue, issue, now, run_id):
    event=str(issue["id"])
    if event in queue["events"]:return "duplicate_event"
    action,key,row=validate_draft(parse_issue(issue["body"]),now)
    old=queue["notices"].get(key)
    if action=="add" and old:
        if old["draft"]==row:return "duplicate_notice"
        raise ValueError("use explicit correction for existing source identity")
    if action!="add" and not old:raise ValueError("notice to modify does not exist")
    if old and old["state"]=="retraction_pending":raise ValueError("retraction pending independent review")
    if len(queue["events"])>=MAX_EVENTS or (not old and len(queue["notices"])>=MAX_NOTICES):
        raise ValueError("private queue full; archive with review")
    last_approved=None if not old else old.get("last_approved")
    if old and old["state"]=="reviewed":
        # Preserve the exact prior reviewed record while a correction/retraction awaits review.
        checked_export(key,old["draft"],old.get("independent_review"),now)
        last_approved={"draft":old["draft"],"independent_review":old["independent_review"]}
    history=[] if not old else old["history"]+[{"draft":old["draft"],"state":old["state"],"recorded_at":old["recorded_at"]}]
    queue["notices"][key]={"draft":row,"state":"retraction_pending" if action=="retract" else "review_pending",
                             "source_policy":"explicit_link_only","recorded_at":iso(now),"history":history,
                             "issue_id":issue["id"],"run_id":str(run_id),"last_approved":last_approved}
    queue["events"][event]={"notice_id":key,"action":action,"run_id":str(run_id),"recorded_at":iso(now)}
    return "queued"

def checked_export(key,row,approval,now):
    if not isinstance(approval,dict) or approval.get("decision")!="pass" or approval.get("digest")!=hashlib.sha256(json.dumps(row,sort_keys=True,ensure_ascii=False).encode()).hexdigest():
        raise ValueError("review approval mismatch")
    if key!=key_for(row["agency"],row["reference"],row["kind"]) or safe_source(row["sourceUrl"])!=row["sourceUrl"]:
        raise ValueError("reviewed identity or URL drift")
    for field,limit in (("category",80),("agency",100),("reference",120),("title",140),("summary",500)):
        if clean(row[field],limit)!=row[field]:raise ValueError("reviewed text drift")
    checked=approval.get("checkedAt")
    if not isinstance(checked,str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}",checked) or dt.date.fromisoformat(checked)>now.date() or dt.date.fromisoformat(checked)<dt.date.fromisoformat(row["publishedAt"]):
        raise ValueError("invalid review date")
    return {k:row[k] for k in ("kind","category","title","agency","summary","sourceUrl","publishedAt")} | {"id":key,"recordType":"notice","status":"verified","checkedAt":checked}

def publication_candidate(queue, now):
    # A new independent review can replace the previous record; pending revisions
    # or retractions preserve the prior exact approved bytes. No supplied issue
    # or adapter can create independent review/retraction approvals.
    ready=[]
    for key,item in queue["notices"].items():
        if item["state"]=="reviewed":
            ready.append(checked_export(key,item["draft"],item.get("independent_review"),now))
        elif item.get("last_approved") is not None:
            previous=item["last_approved"]
            ready.append(checked_export(key,previous["draft"],previous.get("independent_review"),now))
    if len(ready)>30:raise ValueError("publication candidate cap exceeded; split review")
    return sorted(ready,key=lambda row:(row["publishedAt"],row["id"]),reverse=True)
