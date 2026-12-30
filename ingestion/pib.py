"""Draft-only PIB RSS metadata adapter; never publishes or downloads bodies."""
import argparse
import datetime as dt
import email.utils
import hashlib
import json
import os
from pathlib import Path
import re
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser
import xml.etree.ElementTree as ET

FEED = "https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=1"
ROBOTS = "https://pib.gov.in/robots.txt"
AGENT = "SarkarPeSourceReview"
MAX_BYTES = 512 * 1024
MAX_CACHE_BYTES = 4 * 1024 * 1024
MIN_INTERVAL = 3600
STALE = 24 * 3600
TIMEOUT = 12
UTC = dt.timezone.utc

def iso(t):
    return t.astimezone(UTC).isoformat()

def instant(s):
    t = dt.datetime.fromisoformat(s)
    if t.tzinfo is None: raise ValueError("timezone required")
    return t.astimezone(UTC)

def digest(value):
    return hashlib.sha256(value).hexdigest()

def empty():
    return {"version": 1, "health": {"status": "never_checked"}, "items": {}}

def load(path):
    if not path.exists(): return empty()
    if path.stat().st_size > MAX_CACHE_BYTES: raise ValueError("cache too large")
    data = json.loads(path.read_text())
    if data.get("version") != 1 or not isinstance(data["health"], dict) or not isinstance(data["items"], dict):
        raise ValueError("unknown cache schema")
    return data

def serialized(state):
    return (json.dumps(state, indent=2, sort_keys=True, ensure_ascii=False) + "\n").encode("utf-8")

def validate_cache_size(state):
    if len(state["items"]) > 3000 or len(serialized(state)) > MAX_CACHE_BYTES:
        raise ValueError("cache bound reached; archive under editorial review")

def save(path, state):
    validate_cache_size(state)
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=path.parent)
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(serialized(state)); f.flush(); os.fsync(f.fileno())
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp): os.unlink(tmp)

def canonical_item(url):
    u = urllib.parse.urlsplit(url.strip())
    if u.scheme != "https" or u.netloc.lower() not in ("pib.gov.in", "www.pib.gov.in") or u.fragment:
        raise ValueError("unapproved item origin")
    if u.path.lower() not in ("/pressreleasepage.aspx", "/pressreleaseiframepage.aspx"):
        raise ValueError("unapproved item path")
    query = urllib.parse.parse_qs(u.query, strict_parsing=True)
    q = {k.lower(): v for k,v in query.items()}
    if len(q)!=len(query) or set(q)-{"prid","reg","lang"}: raise ValueError("unapproved query")
    if any(len(v)!=1 or not re.fullmatch(r"[0-9]{1,12}", v[0]) for v in q.values()):
        raise ValueError("invalid query value")
    prid=q.get("prid", [""])[0]
    if not prid or int(prid)==0: raise ValueError("missing PRID")
    return "pib:"+str(int(prid)), "https://pib.gov.in/PressReleasePage.aspx?PRID="+str(int(prid))

def parse_feed(raw, now):
    if len(raw)>MAX_BYTES or b"\x00" in raw:
        raise ValueError("invalid or oversized XML")
    try:
        txt=raw.decode("utf-8-sig")
    except UnicodeError as e: raise ValueError("UTF8 required") from e
    if re.search(r"<!\s*(DOCTYPE|ENTITY)\b",txt,re.I):
        raise ValueError("DTD/entity not allowed")
    root=ET.fromstring(txt)
    channels=root.findall("channel")
    if root.tag!="rss" or len(channels)!=1: raise ValueError("unknown RSS format")
    items=channels[0].findall("item")
    if not 1<=len(items)<=200: raise ValueError("unexpected RSS item count")
    result={}
    for item in items:
        def field(name):
            a=item.findall(name)
            if len(a)!=1 or list(a[0]) or not a[0].text: raise ValueError("missing or structured "+name)
            return a[0].text.strip()
        key,url=canonical_item(field("link"))
        stamp=email.utils.parsedate_to_datetime(field("pubDate"))
        if stamp is None or stamp.tzinfo is None or stamp>now+dt.timedelta(minutes=5):
            raise ValueError("invalid feed timestamp")
        stamp=stamp.astimezone(UTC)
        title=field("title")
        if not 1<=len(title)<=1000: raise ValueError("invalid title")
        # Do not copy titles, descriptions, article bodies, names, or identifiers
        # other than official PRID and release timestamp into the draft queue.
        row={"source":"PIB","source_url":url,"published_at":iso(stamp),
             "source_title_sha256":digest(title.encode()), "review_status":"pending",
             "summary":None}
        if key in result and result[key]!=row: raise ValueError("conflicting repeated PRID")
        result[key]=row
    return result

def update(state, rows, now):
    for key,row in rows.items():
        old=state["items"].get(key)
        if not old:
            state["items"][key]={**row,"first_seen_at":iso(now),"last_seen_at":iso(now),"latest_changed_at":iso(now),"revisions":[]}
        else:
            if any(old[k]!=row[k] for k in ("published_at","source_title_sha256","source_url")):
                old["revisions"].append({k:old[k] for k in ("published_at","source_title_sha256","source_url","summary","review_status")})
                old.update(row)
                old["latest_changed_at"]=iso(now)
            old["last_seen_at"]=iso(now)
    validate_cache_size(state)

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):
        raise ValueError("redirect forbidden")

def request(url, headers):
    if url not in (FEED, ROBOTS): raise ValueError("unapproved request")
    req=urllib.request.Request(url,headers={"User-Agent":AGENT, "Accept-Encoding":"identity",**headers})
    opener=urllib.request.build_opener(NoRedirect(),urllib.request.ProxyHandler({}))
    try: response=opener.open(req,timeout=TIMEOUT)
    except urllib.error.HTTPError as e: response=e
    with response:
        status=response.code
        if status!=200: return status,dict(response.headers.items()),b""
        if response.headers.get("Content-Encoding","identity").lower()!="identity":
            raise ValueError("compressed payload forbidden")
        start=time.monotonic()
        chunks=[]; size=0
        while True:
            chunk=response.read(min(16384,MAX_BYTES+1-size))
            if not chunk: break
            size+=len(chunk); chunks.append(chunk)
            if size>MAX_BYTES or time.monotonic()-start>TIMEOUT:
                raise ValueError("response limit exceeded")
        data=b"".join(chunks)
        if len(data)>MAX_BYTES: raise ValueError("oversized response")
        return status,dict(response.headers.items()),data

def header(h,name):
    return next((v for k,v in h.items() if k.lower()==name.lower()),None)

def reviewed_permission(approval, now):
    # Permission to poll must be separately verified and time bounded by the
    # owner/editor; no default approval, no implicit authorization from RSS.
    if not approval or approval.get("source")!="PIB" or approval.get("feed")!=FEED:
        raise ValueError("PIB permission not reviewed")
    if approval.get("automation_permitted") is not True or not approval.get("reviewed_by") or not approval.get("permission_evidence_https"):
        raise ValueError("PIB permission not reviewed")
    u=urllib.parse.urlsplit(approval["permission_evidence_https"])
    if u.scheme!="https" or u.netloc.lower() not in ("pib.gov.in","www.pib.gov.in") or u.username or u.password:
        raise ValueError("official permission evidence required")
    issued=instant(approval["reviewed_at"])
    expires=instant(approval["expires_at"])
    if not issued<=now<expires or expires-issued>dt.timedelta(days=30) or ("verified_at" in approval and instant(approval["verified_at"])>now):
        raise ValueError("PIB review stale")

def robots_ok(raw):
    """Conservative supported subset only: simple ASCII paths and zero delay.

    Unknown policy syntax blocks the source rather than guessing RFC behavior.
    A positive crawl delay or request-rate requires a future two-stage poller;
    this implementation performs no feed request in that case.
    """
    if b"\x00" in raw: return False
    txt=raw.decode("utf-8-sig")
    have_agent=False
    applicable_agents=set()
    seen_agents=set()
    group_agents=set()
    group_has_directive=False
    for line in txt.splitlines():
        line=line.partition("#")[0].strip()
        if not line: continue
        field,sep,value=line.partition(":")
        if not sep: return False
        field=field.strip().lower(); value=value.strip()
        if field=="user-agent":
            if not re.fullmatch(r"\*|[A-Za-z0-9_-]+",value): return False
            have_agent=True
            if group_has_directive:
                group_agents=set()
                group_has_directive=False
            group_agents.add(value.lower())
            seen_agents.add(value.lower())
        elif field=="sitemap":
            if not value.startswith("https://"): return False
        elif not have_agent: return False
        elif field in ("allow","disallow"):
            # No wildcard, end-anchor, escaped or non-ASCII patterns. Reject
            # anywhere, including other groups, rather than infer applicability.
            if value and not re.fullmatch(r"/[A-Za-z0-9_./?=&-]*",value): return False
            group_has_directive=True
            # Explicit empty Disallow is the conventional allow-all policy.
            # Empty Allow alone has no meaningful rule and is insufficient.
            if value or field=="disallow":
                applicable_agents.update(group_agents)
        elif field=="crawl-delay":
            if value!="0": return False
            group_has_directive=True
        elif field=="request-rate":
            return False
        else:
            return False
    selected=AGENT.lower() if AGENT.lower() in seen_agents else "*"
    if not have_agent or selected not in applicable_agents: return False
    r=urllib.robotparser.RobotFileParser()
    r.parse(txt.splitlines())
    # Additional conservative denial: any matching simple disallow prefix
    # from any group blocks the exact request even if a more specific allow.
    target=urllib.parse.urlsplit(FEED)
    path=target.path+"?"+target.query
    for line in txt.splitlines():
        field,_,value=line.partition("#")[0].partition(":")
        if field.strip().lower()=="disallow" and value.strip() and path.startswith(value.strip()):
            return False
    return r.can_fetch(AGENT,FEED)

def honor_throttle(code, headers, now, health):
    if code not in (429,503): return
    deadline=now+dt.timedelta(seconds=MIN_INTERVAL*2)
    retry=header(headers,"Retry-After")
    if retry:
        try:
            seconds=int(retry)
            if seconds>=0:
                try: deadline=max(deadline,now+dt.timedelta(seconds=seconds))
                except OverflowError: deadline=dt.datetime.max.replace(tzinfo=UTC)
        except ValueError:
            try:
                supplied=email.utils.parsedate_to_datetime(retry)
                if supplied is not None and supplied.tzinfo is not None:
                    deadline=max(deadline,supplied.astimezone(UTC))
            except (ValueError,TypeError,OverflowError): pass
    health["next_check_at"]=max(health["next_check_at"],iso(deadline))
    raise ValueError("source temporarily unavailable")

def check(state, now, approval=None, fetch=request):
    health=state["health"]
    if health.get("next_check_at") and instant(health["next_check_at"])>now:
        return state
    health["last_attempt_at"]=iso(now)
    health["next_check_at"]=iso(now+dt.timedelta(seconds=MIN_INTERVAL))
    try:
        reviewed_permission(approval,now)
        code,h,raw=fetch(ROBOTS,{"Accept":"text/plain"})
        honor_throttle(code,h,now,health)
        if code!=200 or not robots_ok(raw): raise ValueError("robots permission unavailable or denied")
        headers={"Accept":"application/rss+xml, application/xml, text/xml"}
        if health.get("etag"): headers["If-None-Match"]=health["etag"]
        if health.get("last_modified"): headers["If-Modified-Since"]=health["last_modified"]
        code,h,raw=fetch(FEED,headers)
        honor_throttle(code,h,now,health)
        if code==200:
            media=(header(h,"Content-Type") or "").split(";")[0].lower()
            if media not in ("application/rss+xml","application/xml","text/xml"): raise ValueError("invalid content type")
            rows=parse_feed(raw,now)
            # Transactional: malformed/cache-overflow result never overwrites last good.
            candidate=json.loads(json.dumps(state))
            update(candidate,rows,now)
            ch=candidate["health"]
            ch["etag"]=header(h,"ETag")
            ch["last_modified"]=header(h,"Last-Modified")
            ch["latest_source_at"]=max(row["published_at"] for row in rows.values())
            ch.update(status="ok",last_success_at=iso(now),failures=0,error=None)
            validate_cache_size(candidate)
            state["items"]=candidate["items"]
            health.update(ch)
        elif code!=304 or not health.get("last_success_at"):
            raise ValueError("unexpected feed status")
        health.update(status="ok",last_success_at=iso(now),failures=0,error=None)
    except (ValueError,KeyError,TypeError,UnicodeError,ET.ParseError,OSError,urllib.error.URLError):
        health["failures"]=health.get("failures",0)+1
        health["status"]="blocked_or_failed"
        health["error"]="source preflight or fetch failed; prior queue retained"
        backoff=min(86400,MIN_INTERVAL*2**min(health["failures"],5))
        health["next_check_at"]=max(health["next_check_at"],iso(now+dt.timedelta(seconds=backoff)))
    return state

def report(state,now):
    h=state["health"]
    last=h.get("last_success_at")
    return {"mode":"draft_only","publication":False,"queue_count":len(state["items"]),
            "health":h["status"],"stale":h["status"]!="ok" or not last or (now-instant(last)).total_seconds()>STALE,
            "publication_stale":not h.get("latest_source_at") or (now-instant(h["latest_source_at"])).total_seconds()>STALE,
            "last_success_at":last,"latest_source_at":h.get("latest_source_at"),
            "next_check_at":h.get("next_check_at")}

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--fixture",type=Path)
    parser.add_argument("--cache",type=Path,required=True)
    parser.add_argument("--live-read",action="store_true")
    parser.add_argument("--reviewed-permission",type=Path)
    args=parser.parse_args()
    if bool(args.fixture)==args.live_read: parser.error("choose fixture OR explicit live-read")
    now=dt.datetime.now(UTC)
    state=load(args.cache)
    mode="fixture" if args.fixture else "live"
    if state.get("mode",mode)!=mode:
        parser.error("fixture and live metadata caches must be separate")
    state["mode"]=mode
    if args.fixture:
        rows=parse_feed(args.fixture.read_bytes(),now)
        update(state,rows,now)
        state["health"]={"status":"fixture_only"}
    else:
        approval=json.loads(args.reviewed_permission.read_text()) if args.reviewed_permission else None
        check(state,now,approval)
    save(args.cache,state)
    print(json.dumps(report(state,now),sort_keys=True))

if __name__=="__main__": main()
