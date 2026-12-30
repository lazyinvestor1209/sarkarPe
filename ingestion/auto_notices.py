"""Deterministic structured-fact notice publisher. Live sources are disabled by registry.
No raw article bodies, candidate data, model-authored numbers or source URLs are stored.
"""
import argparse, datetime as dt, hashlib, json, os, re, urllib.parse, urllib.request, urllib.error, urllib.robotparser, email.utils, time
from pathlib import Path
from ingestion import pib, scheduler, shar_html
UTC=dt.timezone.utc
IST=dt.timezone(dt.timedelta(hours=5,minutes=30))
ROOT=Path(__file__).resolve().parent.parent
REGISTRY=ROOT/"src/data/auto-source-registry.json"
MAX_BYTES=512*1024
MAX_RECORDS=400
MAX_FEED=60
MAX_HISTORY=30
MAX_MODEL_CALLS_PER_DAY=5
MAX_STATE_BYTES=2_000_000
ID=re.compile(r"[a-z0-9][a-z0-9-]{1,63}")
DATE=re.compile(r"\d{4}-\d{2}-\d{2}")
TIME=re.compile(r"([01]\d|2[0-3]):[0-5]\d")
FACTS={"title","agency","eligibility","qualification","vacancy","fee","age","salary","syllabus","howToApply","region","startDate","deadline","cutoffTime","deadlineText","educationTags"}
KINDS={"job","exam-application","admit-card","city-slip","correction","answer-key","result","cutoff","scorecard","merit-list","exam-date","admission","counselling","scholarship","scheme","syllabus","certificate","policy"}
SCOPES={"central","state","bank","contract","departmental","exam","public-service"}
EDUCATION={"class10","class12","iti","diploma","certificate","graduate","postgraduate","primary"}
# Individual-candidate result, scorecard, merit-list and cutoff effects stay
# links-only. This adapter accepts document-level aggregate notices only.
AUTO_KINDS=KINDS-{"result","scorecard","merit-list","cutoff"}
IDENTITY_RE=re.compile(r"\b[A-Z]{5}[0-9]{4}[A-Z]\b|\b[A-Z]{3}[0-9]{7}\b|\b[A-Z][0-9]{7}\b|\b(?:pan|passport|voter|epic|aadhaar|aadhar|roll|registration|application|candidate|student)\s*(?:id\b|no\.?\b|number\b|#|:)\s*[:#]?\s*[\w-]+|\b(?:candidate|student|applicant)\s+(?:name|details|list|record|marks|score|rank|selected|[A-Z][a-z]+\s+[A-Z][a-z]+)\b|\b(?:selected|shortlisted|qualified)\s+candidate(?:s)?\s+(?:list|name|roll)\b",re.I)
REQUIRED={"title","agency","eligibility"}
STYLES={"direct","checklist"}
SECTION_FIELDS=["title","agency","vacancy","qualification","age","salary","fee","eligibility","syllabus","howToApply","startDate","deadline","cutoffTime","deadlineText","region","educationTags"]

def canonical(value):
    return json.dumps(value,sort_keys=True,ensure_ascii=False,separators=(",",":"),allow_nan=False).encode("utf-8")
def digest(value):return hashlib.sha256(canonical(value)).hexdigest()
def date(value):
    if not isinstance(value,str) or not DATE.fullmatch(value):raise ValueError("invalid date")
    return dt.date.fromisoformat(value)
def text(value, maxlen=360):
    if not isinstance(value,str) or value!=value.strip() or not 1<=len(value)<=maxlen or any(ord(c)<32 for c in value):raise ValueError("invalid fact")
    # No markup, links in text, personal identifiers or prompt injection strings.
    if re.search(r"[<>\[\]@]|https?://|www\.|(?:\d[ -]?){10,}|\b(?:roll|registration|aadhaar|phone|mobile)\s*(?:no\.?|number|#|:)\s*\d",value,re.I) or IDENTITY_RE.search(value):
        raise ValueError("unsafe fact")
    return value
def exact_url(raw,host,prefix,allow_page=False):
    if not isinstance(raw,str):raise ValueError("source URL missing")
    u=urllib.parse.urlsplit(raw)
    if u.scheme!="https" or u.netloc!=host or u.username or u.password or u.query or "%" in u.path or "//" in u.path or any(s in (".","..") for s in u.path.split("/")) or not u.path.startswith(prefix) or not re.fullmatch(r"/[A-Za-z0-9_./-]+",u.path):
        raise ValueError("unapproved source URL")
    if re.search(r"(?:^|/)(?:candidate|student|scorecard|individual-result|login|account|profile|merit-list|roll-number)(?:[/_.-]|$)|(?:\d[ -]?){10,}",u.path,re.I) or IDENTITY_RE.search(u.path.replace("/"," ")):raise ValueError("candidate-specific source path")
    if u.fragment and not (allow_page and re.fullmatch(r"page=[1-9]\d{0,3}",u.fragment)):raise ValueError("unapproved source fragment")
    return raw
def load_registry():
    doc=json.loads(REGISTRY.read_text())
    if doc.get("version")!=1 or not isinstance(doc.get("sources"),list):raise ValueError("bad registry")
    specs={s["id"]:s for s in doc["sources"]}
    if len(specs)!=len(doc["sources"]):raise ValueError("duplicate source identity")
    return specs
def private_contract(spec):
    if spec.get("dataClassification")!="aggregate-public-notice-v1" or spec.get("privacyReviewed") is not True or spec.get("retentionApproved") is not True:raise ValueError("missing aggregate-only privacy review")
    fields=spec.get("allowedFieldsByKind")
    if not isinstance(fields,dict) or not fields or not set(fields)<=AUTO_KINDS:raise ValueError("nonpublic notice category")
    for kind,allowed in fields.items():
        if not isinstance(allowed,list) or len(allowed)!=len(set(allowed)) or not REQUIRED<=set(allowed)<=FACTS or kind in ("job","exam-application","admission") and "howToApply" not in allowed:raise ValueError("invalid source field allowlist")
    return fields

def approved_spec(spec,now,public_only=False):
    if spec.get("publicOnly") is True and not public_only:raise ValueError("public-only source cannot enter private ingestion")
    if public_only and (spec.get("publicOnly") is not True or spec.get("publicSafeReviewed") is not True or spec.get("id")!=shar_html.ID):raise ValueError("unapproved public-only source")
    if not ID.fullmatch(spec.get("id","")) or spec.get("mode") not in ("structured-json-v1",shar_html.MODE) or spec.get("automationApproved") is not True or spec.get("publicationApproved") is not True:
        raise ValueError("source not approved")
    for k in ("host","feed","robots","noticePathPrefix","policy","permissionReviewedAt","permissionExpiresAt","permissionEvidence","schemaEvidence"):
        if not isinstance(spec.get(k),str) or not spec[k]:raise ValueError("incomplete source review")
    if not re.fullmatch(r"[a-z0-9.-]+\.(gov|nic|ac)\.in",spec["host"]):raise ValueError("official host required")
    for k in ("feed","robots","policy","permissionEvidence","schemaEvidence"):exact_url(spec[k],spec["host"],"/")
    if spec["robots"]!="https://"+spec["host"]+"/robots.txt":raise ValueError("invalid robots")
    if not re.fullmatch(r"/[A-Za-z0-9_-]+(?:/[A-Za-z0-9_-]+)*/",spec["noticePathPrefix"]):raise ValueError("specific notice prefix required")
    if any(not re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})",spec[k]) for k in ("permissionReviewedAt","permissionExpiresAt")):raise ValueError("invalid permission timestamp")
    review=pib.instant(spec["permissionReviewedAt"]);expires=pib.instant(spec["permissionExpiresAt"])
    if not review<=now<expires or expires-review>dt.timedelta(days=30):raise ValueError("source permission stale")
    private_contract(spec)
    if spec["mode"]==shar_html.MODE:shar_html.contract(spec)
    elif spec.get("id")==shar_html.ID:raise ValueError("SHAR requires reviewed HTML mode")
    return spec

def normalize_row(row,spec,now):
    if not isinstance(row,dict) or set(row)-{"reference","kind","scope","publishedAt","sourceUrl","revision","supersedes","facts","timing"} or not {"reference","kind","scope","publishedAt","sourceUrl","revision","facts","timing"}<=row.keys():raise ValueError("unknown notice shape")
    ref=text(row["reference"],100)
    if not ref.isascii() or "|" in ref:raise ValueError("unsupported reference")
    allowed=private_contract(spec).get(row["kind"])
    if not allowed or row["scope"] not in SCOPES or row["timing"] not in ("window","released","closed","announced"):raise ValueError("bad classification")
    when=date(row["publishedAt"])
    if when>now.astimezone(IST).date() or when.year<2000:raise ValueError("bad publication date")
    exact_url(row["sourceUrl"],spec["host"],spec["noticePathPrefix"],True)
    rev=row["revision"]
    if type(rev) is not int or not 1<=rev<=MAX_HISTORY:raise ValueError("bad revision")
    if rev==1 and row.get("supersedes") is not None or rev>1 and not re.fullmatch(r"[a-f0-9]{64}",row.get("supersedes","")):raise ValueError("missing revision lineage")
    facts={}
    if not isinstance(row["facts"],list) or not 1<=len(row["facts"])<=len(FACTS):raise ValueError("bad facts")
    for fact in row["facts"]:
        if not isinstance(fact,dict) or set(fact)!={"field","value","locator"}:raise ValueError("bad fact shape")
        field=fact["field"]
        if field not in allowed or field in facts:raise ValueError("invalid fact field")
        locator=text(fact["locator"],80)
        value=fact["value"]
        if field=="educationTags":
            if not isinstance(value,list) or not value or len(value)>7 or len(set(value))!=len(value) or not set(value)<=EDUCATION:raise ValueError("invalid education tags")
        else:
            text(value,140 if field in ("title","agency") else 240 if field in ("vacancy","fee","age","salary","region","qualification") else 600)
            if field in ("startDate","deadline"):date(value)
            if field=="cutoffTime" and not TIME.fullmatch(value):raise ValueError("bad cutoff")
        facts[field]={"value":value,"locator":locator}
    if not REQUIRED<=facts.keys():raise ValueError("missing mandatory facts")
    if row["kind"] in ("job","exam-application","admission") and "howToApply" not in facts:raise ValueError("missing procedure")
    values={k:v["value"] for k,v in facts.items()}
    if row["timing"]=="window" and "deadline" not in values:raise ValueError("window without deadline")
    if "deadline" in values:
        expected=values["deadline"]+(" at "+values["cutoffTime"]+" IST" if "cutoffTime" in values else " (exact time not verified)")
        if values.get("deadlineText")!=expected or date(values["deadline"])<when:raise ValueError("invalid deadline or inconsistent display date")
    if "startDate" in values and "deadline" in values and date(values["startDate"])>date(values["deadline"]):raise ValueError("reversed dates")
    if "cutoffTime" in values and "deadline" not in values:raise ValueError("cutoff without date")
    stable="auto-"+digest([spec["id"],ref.lower(),row["kind"]])[:24]
    normalized={"id":stable,"sourceId":spec["id"],"reference":ref,"kind":row["kind"],"scope":row["scope"],"publishedAt":row["publishedAt"],"sourceUrl":row["sourceUrl"],"revision":rev,"timing":row["timing"],"facts":facts}
    if rev>1:normalized["supersedes"]=row["supersedes"]
    return normalized
def parse_feed(raw,spec,now):
    if len(raw)>MAX_BYTES:raise ValueError("oversized source")
    def no_dupes(pairs):
        obj={}
        for k,v in pairs:
            if k in obj:raise ValueError("duplicate JSON member")
            obj[k]=v
        return obj
    doc=json.loads(raw,object_pairs_hook=no_dupes)
    if not isinstance(doc,dict) or set(doc)!={"version","notices"} or doc["version"]!=1 or not isinstance(doc["notices"],list) or len(doc["notices"])>MAX_FEED:raise ValueError("unknown structured source format")
    rows={}
    for row in doc["notices"]:
        normal=normalize_row(row,spec,now)
        if normal["id"] in rows and rows[normal["id"]]!=normal:raise ValueError("conflicting duplicate")
        rows[normal["id"]]=normal
    return rows

def blank_state(mode):
    return {"version":1,"mode":mode,"sources":{},"records":{},"quarantine":{},"model_days":{},"release":{}}
def artifact(records,mode):
    rows=sorted(records.values(),key=lambda r:r["notice"]["id"])
    return {"version":1,"mode":mode,"records":rows,"digest":digest(rows)}
def public_record(normal, now, chooser=None):
    facts=normal["facts"];v={k:f["value"] for k,f in facts.items()}
    available=[field for field in SECTION_FIELDS if field in facts]
    plan={"style":"direct","order":available}
    if chooser:
        try:
            proposed=chooser({"kind":normal["kind"],"fields":available})
            # AI has no source URL, notice text, identity records or facts. It chooses a
            # known style and precise order only, never authoritatively supplies content.
            if set(proposed)=={"style","order"} and proposed["style"] in STYLES and isinstance(proposed["order"],list) and all(isinstance(v,str) for v in proposed["order"]) and len(proposed["order"])==len(available) and set(proposed["order"])==set(available):
                plan=proposed
        except (ValueError,TypeError,KeyError,OSError,urllib.error.URLError):pass
    summary=(v["agency"]+" issued a notice for "+v["title"]+". Check the official announcement and any later changes before acting."
      if plan["style"]=="direct" else "Review the documented requirements, dates and next steps for "+v["title"]+" in the "+v["agency"]+" notice.")
    label={"window":"Stated application or action deadline","released":"Stated examination or notice date","closed":"Past stated deadline","announced":"Dates to verify"}[normal["timing"]]
    notice={"id":normal["id"],"kind":normal["kind"],"scope":normal["scope"],"agency":v["agency"],"title":v["title"],
      "summary":summary,"eligibility":v["eligibility"],"nextStep":v.get("howToApply","Open the official announcement and follow its instructions."),
      "windowLabel":label,"timing":normal["timing"],"publishedAt":normal["publishedAt"],"checkedAt":now.astimezone(IST).date().isoformat(),"sourceUrl":normal["sourceUrl"]}
    for k in ("region","qualification","vacancy","fee","age","startDate","deadline","cutoffTime","deadlineText","educationTags"):
        if k in v:notice[k]=v[k]
    detail={"reviewedAt":notice["checkedAt"],"intro":summary,"sections":[{"field":k,"value":facts[k]["value"],"locator":facts[k]["locator"]} for k in plan["order"]],"sourceUrl":normal["sourceUrl"]}
    record={"notice":notice,"detail":detail,"sourceId":normal["sourceId"],"reference":normal["reference"],"revision":normal["revision"],"factDigest":digest(normal)}
    if normal["revision"]>1:record["supersedes"]=normal["supersedes"]
    return record
def apply_rows(state,rows,now,chooser=None):
    # Last good record retained if a new revision lacks an explicit lineage.
    for key,normal in rows.items():
        old=state["records"].get(key);new_hash=digest(normal)
        if old and old["current"]["factDigest"]==new_hash:continue
        if (not old and normal["revision"]!=1) or (old and (normal["revision"]!=old["current"]["revision"]+1 or normal.get("supersedes")!=old["current"]["factDigest"])):
            state["quarantine"][key]={"digest":new_hash,"reason":"unconfirmed_revision","checkedAt":now.astimezone(IST).date().isoformat()}
            continue
        if len(state["records"])>=MAX_RECORDS and not old:raise ValueError("record bound reached")
        row=public_record(normal,now,chooser)
        history=[] if not old else old["history"]+[old["current"]]
        if len(history)>=MAX_HISTORY:raise ValueError("revision bound reached")
        state["records"][key]={"current":row,"history":history}
        state["quarantine"].pop(key,None)
def export_state(state):
    return artifact({k:v["current"] for k,v in state["records"].items()},state["mode"])

def gemini_chooser(state,now,token,model,fetch=None):
    # Model/API usage is explicit, optional and bounded. No retry on quota/error.
    if not token or not re.fullmatch(r"gemini-[a-z0-9.-]{1,70}",model or ""):return None
    day=now.astimezone(UTC).date().isoformat()
    def choose(request):
        if state["model_days"].get(day,0)>=MAX_MODEL_CALLS_PER_DAY:raise ValueError("model budget reached")
        state["model_days"][day]=state["model_days"].get(day,0)+1
        for k in sorted(state["model_days"])[:-7]:del state["model_days"][k]
        body={"contents":[{"parts":[{"text":"Choose a reading order and one style for this notice type. Output only JSON with style direct/checklist and order containing each supplied field exactly once. No factual text. "+canonical(request).decode()}]}],"generationConfig":{"responseMimeType":"application/json","maxOutputTokens":256,"temperature":0}}
        url="https://generativelanguage.googleapis.com/v1beta/models/"+model+":generateContent"
        headers={"x-goog-api-key":token,"Content-Type":"application/json"}
        if fetch:return fetch(url,headers,body)
        req=urllib.request.Request(url,data=canonical(body),headers=headers,method="POST")
        with urllib.request.build_opener(pib.NoRedirect(),urllib.request.ProxyHandler({})).open(req,timeout=10) as res:
            raw=res.read(32_001)
            if len(raw)>32_000:raise ValueError("model response too large")
        return json.loads(json.loads(raw)["candidates"][0]["content"]["parts"][0]["text"])
    return choose

def robots_permit(raw,url):
    # Same conservative subset as PIB: no unsupported wildcards, nonzero delay,
    # ambiguous directives or implicit permit. Deny any matching prefix.
    if len(raw)>MAX_BYTES or b"\x00" in raw:return False
    src=raw.decode("utf-8-sig");agent="SarkarPeSourceReview"
    groups={};current=[];done=False;seen=set()
    for line in src.splitlines():
        line=line.partition("#")[0].strip()
        if not line:continue
        key,sep,val=line.partition(":")
        if not sep:return False
        key=key.strip().lower();val=val.strip()
        if key=="user-agent":
            if not re.fullmatch(r"\*|[A-Za-z0-9_-]+",val):return False
            if done:current=[];done=False
            current.append(val.lower());seen.add(val.lower())
        elif key=="sitemap":
            if not val.startswith("https://"):return False
        elif key in ("allow","disallow"):
            if not current or val and not re.fullmatch(r"/[A-Za-z0-9_./-]*",val):return False
            done=True
            if val or key=="disallow":
                for a in current:groups.setdefault(a,[]).append((key,val))
            if key=="disallow" and val and urllib.parse.urlsplit(url).path.startswith(val):return False
        elif key=="crawl-delay" and val=="0" and current:done=True
        else:return False
    selected=agent.lower() if agent.lower() in seen else "*"
    if not groups.get(selected):return False
    parser=urllib.robotparser.RobotFileParser();parser.parse(src.splitlines())
    return parser.can_fetch(agent,url)
def request(spec,url,headers,opener=None):
    if url not in (spec["feed"],spec["robots"]):raise ValueError("unreviewed URL")
    req=urllib.request.Request(url,headers={"User-Agent":"SarkarPeSourceReview","Accept-Encoding":"identity",**headers})
    if opener is None:opener=urllib.request.build_opener(pib.NoRedirect(),urllib.request.ProxyHandler({}))
    try:response=opener.open(req,timeout=12)
    except urllib.error.HTTPError as err:response=err
    with response:
        status=response.code;h=dict(response.headers.items())
        if status!=200:return status,h,b""
        if response.headers.get("Content-Encoding","identity").lower()!="identity":raise ValueError("compressed response")
        start=time.monotonic();raw=bytearray()
        while True:
            chunk=response.read(min(16384,MAX_BYTES+1-len(raw)))
            if not chunk:break
            raw.extend(chunk)
            if len(raw)>MAX_BYTES or time.monotonic()-start>12:raise ValueError("source response limit")
        return status,h,bytes(raw)

def reconcile_shar(normal,state):
    """HTML has no explicit revision counter or correction lineage.
    Retain identical known facts across polls. The only inferred revision is an
    explicitly observed open-to-closed transition for the same exact facts and
    official advertisement. Other changed fields remain quarantined.
    """
    old=state["records"].get(normal["id"],{}).get("current")
    if not old:return normal
    n=old["notice"];d=old["detail"]
    prior={"id":n["id"],"sourceId":old["sourceId"],"reference":old["reference"],"kind":n["kind"],"scope":n["scope"],"publishedAt":n["publishedAt"],"sourceUrl":n["sourceUrl"],"revision":old["revision"],"timing":n["timing"],
           "facts":{s["field"]:{"value":s["value"],"locator":s["locator"]} for s in d["sections"]}}
    if old["revision"]>1:prior["supersedes"]=old["supersedes"]
    if digest(prior)!=old["factDigest"]:raise ValueError("invalid retained source lineage")
    candidate=dict(normal,revision=old["revision"])
    if old["revision"]>1:candidate["supersedes"]=old["supersedes"]
    if digest(candidate)==old["factDigest"]:return candidate
    if prior["timing"]=="window" and candidate["timing"]=="closed" and digest(dict(candidate,timing="window"))==old["factDigest"] and old["revision"]<MAX_HISTORY:
        return dict(candidate,revision=old["revision"]+1,supersedes=old["factDigest"])
    return normal

def poll_source(state,spec,now,fetch=request,chooser=None,interval=60,ignore_new_closed=False,public_only=False):
    # Never call transport on a link-only or unreviewed source.
    approved_spec(spec,now,public_only=public_only)
    health=state["sources"].setdefault(spec["id"],{"status":"never_checked"})
    if health.get("next_check_at") and pib.instant(health["next_check_at"])>now:return "backoff"
    if interval not in (30,60):raise ValueError("unreviewed cadence")
    every=interval if spec["mode"]==shar_html.MODE else 60
    health["last_attempt_at"]=pib.iso(now);health["next_check_at"]=pib.iso(now+dt.timedelta(minutes=every))
    try:
        code,h,raw=fetch(spec,spec["robots"],{"Accept":"text/plain"})
        pib.honor_throttle(code,h,now,health)
        # Only the independently reviewed exact SHAR host may treat an actual 404
        # robots resource as unavailable under RFC 9309. Never bypass 401/403,
        # redirects, network/5xx errors or an available disallow policy.
        unavailable=spec["mode"]==shar_html.MODE and code==404 and not pib.header(h,"Location")
        if not unavailable and (code!=200 or (pib.header(h,"Content-Type") or "").split(";")[0].lower()!="text/plain" or not robots_permit(raw,spec["feed"])):raise ValueError("robots unavailable or denied")
        headers={"Accept":"text/html" if spec["mode"]==shar_html.MODE else "application/json"}
        if health.get("etag"):headers["If-None-Match"]=health["etag"]
        if health.get("last_modified"):headers["If-Modified-Since"]=health["last_modified"]
        code,h,raw=fetch(spec,spec["feed"],headers)
        pib.honor_throttle(code,h,now,health)
        if code==200:
            media=(pib.header(h,"Content-Type") or "").split(";")[0].lower()
            if spec["mode"]==shar_html.MODE:
                if media!="text/html":raise ValueError("unknown HTML format")
                parsed=normalize_row(shar_html.parse(raw,spec,now),spec,now)
                if ignore_new_closed and parsed["timing"]=="closed" and parsed["id"] not in state["records"]:
                    rows={};health["last_observation"]="historical_closed_ignored";health["last_observed_id"]=parsed["id"];health.pop("last_observed_digest",None)
                else:
                    rows={parsed["id"]:reconcile_shar(parsed,state)}
                    if ignore_new_closed:
                        health["last_observation"]="validated_listing";health["last_observed_id"]=parsed["id"];health["last_observed_digest"]=digest(rows[parsed["id"]])
            else:
                if media!="application/json":raise ValueError("unknown format")
                rows=parse_feed(raw,spec,now)
            candidate=json.loads(json.dumps(state))
            apply_rows(candidate,rows,now,None if spec["mode"]==shar_html.MODE else chooser)
            if len(canonical(candidate))>MAX_STATE_BYTES:raise ValueError("state bound")
            state["records"]=candidate["records"];state["quarantine"]=candidate["quarantine"]
            health["etag"]=pib.header(h,"ETag");health["last_modified"]=pib.header(h,"Last-Modified");health["seen_ids"]=list(rows)
            # Refresh stale checked dates only for items actually seen unchanged.
            for key,row in rows.items():
                current=state["records"].get(key,{}).get("current")
                if current and current["factDigest"]==digest(row) and (now.astimezone(IST).date()-date(current["notice"]["checkedAt"])).days>=3:
                    current["notice"]["checkedAt"]=now.astimezone(IST).date().isoformat()
        elif code==304 and health.get("last_success_at") and isinstance(health.get("seen_ids"),list):
            for key in health["seen_ids"]:
                current=state["records"].get(key,{}).get("current")
                if current and key not in state["quarantine"] and (now.astimezone(IST).date()-date(current["notice"]["checkedAt"])).days>=3:
                    if spec["mode"]==shar_html.MODE and current["notice"]["timing"]=="window" and now.astimezone(IST).date()>date(current["notice"]["deadline"]):continue
                    current["notice"]["checkedAt"]=now.astimezone(IST).date().isoformat()
        else:raise ValueError("unverified 304")
        health.update(status="ok",last_success_at=pib.iso(now),failures=0)
        return "ok"
    except (ValueError,KeyError,TypeError,UnicodeError,OSError,urllib.error.URLError):
        health["failures"]=health.get("failures",0)+1;health["status"]="blocked_or_failed"
        health["next_check_at"]=max(health["next_check_at"],pib.iso(now+dt.timedelta(hours=min(24,2**min(health["failures"],5)))))
        return "blocked_or_failed"
def read_state(path,mode):
    if not path.exists():return blank_state(mode)
    if path.stat().st_size>MAX_STATE_BYTES:raise ValueError("state too large")
    value=json.loads(path.read_text())
    if set(value)!=set(blank_state(mode)) or value["version"]!=1 or value["mode"]!=mode:raise ValueError("wrong state schema/mode")
    return value
def write_json(path,value):
    import tempfile
    raw=canonical(value)+b"\n"
    if len(raw)>MAX_STATE_BYTES:raise ValueError("artifact too large")
    path.parent.mkdir(parents=True,exist_ok=True)
    fd,tmp=tempfile.mkstemp(dir=path.parent)
    try:
        with os.fdopen(fd,"wb") as f:f.write(raw);f.flush();os.fsync(f.fileno())
        os.replace(tmp,path)
    finally:
        if os.path.exists(tmp):os.unlink(tmp)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--state",type=Path,required=True);parser.add_argument("--output",type=Path,required=True)
    parser.add_argument("--fixture",type=Path)
    parser.add_argument("--live",action="store_true")
    args=parser.parse_args()
    if bool(args.fixture)==args.live:parser.error("choose fixture or explicit live")
    now=dt.datetime.now(UTC);mode="fixture" if args.fixture else "live"
    try:
        for path in (args.state,args.output):
            if path.resolve().is_relative_to(ROOT/"src"):raise ValueError("private/fixture output must not target source files")
        state=read_state(args.state,mode)
        if args.fixture:
            spec={"id":"synthetic-official","host":"fixture.invalid.gov.in","noticePathPrefix":"/notices/","dataClassification":"aggregate-public-notice-v1","privacyReviewed":True,"retentionApproved":True,"allowedFieldsByKind":{"job":sorted(FACTS)}}
            apply_rows(state,parse_feed(args.fixture.read_bytes(),spec,now),now)
        else:
            if os.getenv("NOTICE_AUTO_DRAFT_ARMED")!="true":print("Automatic fact pipeline disabled");return
            event=json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text());scheduler.poll_event_gate(os.environ,event)
            interval=scheduler.poll_interval(os.environ)
            if not scheduler.poll_window(now,interval):raise ValueError("outside scheduler window")
            chooser=gemini_chooser(state,now,os.getenv("NOTICE_GEMINI_KEY"),os.getenv("NOTICE_GEMINI_MODEL")) if os.getenv("NOTICE_GEMINI_ARMED")=="true" else None
            for spec in load_registry().values():
                if spec.get("publicOnly") is True or spec.get("automationApproved") is not True or spec.get("publicationApproved") is not True:continue
                try:poll_source(state,spec,now,chooser=chooser,interval=interval)
                except ValueError:
                    state["sources"].setdefault(spec["id"],{})["status"]="permission_blocked"
        write_json(args.state,state);write_json(args.output,export_state(state))
        print("Structured notice pipeline: "+mode+"; records="+str(len(state["records"]))+"; no source text logged")
    except (ValueError,TypeError,KeyError,OSError):raise SystemExit("Structured notice pipeline blocked; state or source validation failed.")
if __name__=="__main__":main()
