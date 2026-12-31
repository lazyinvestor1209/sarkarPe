"""Unwired private discovery from the publisher-advertised RSS feed.
No article retrieval, publication, public state or AI. A lead is never a
verified notice or a source URL to fetch.
"""
import datetime as dt
import email.utils
import hashlib
import re
import urllib.parse
import urllib.error
import urllib.request
import urllib.robotparser
import xml.etree.ElementTree as ET

FEED = "https://www.freejobalert.com/feed/"
ROBOTS = "https://www.freejobalert.com/robots.txt"
AGENT = "SarkarPeSecondaryDiscovery"
MAX_BYTES = 256 * 1024
MAX_ITEMS = 200
MAX_SEEN = 2000
TTL = dt.timedelta(days=7)
UTC = dt.timezone.utc
URL = re.compile(r"https://www\.freejobalert\.com/articles/[a-z0-9-]{1,190}-[0-9]{5,9}")
# Exclude candidate-level and ambiguous identity metadata even if the number is
# short. Slugs are checked with hyphens converted to spaces, not just titles.
UNSAFE = re.compile(
    r"\b(?:scorecard|score card|merit.list|cutoff|cut.off|candidate[s]?|student[s]?|applicant[s]?|"
    r"personal details|application status|login|password|otp|rank[s]?|marks|score[s]?|result[s]?)\b|"
    r"\b(?:roll|registration|application|enrolment|enrollment)\s*(?:id\b|no\.?\b|number\b|#|:)|"
    r"\b(?:name|details|roll)\s*(?:list\b|id\b|no\.?\b|number\b|#|:)|"
    r"[<>@]|(?:\d[ -]?){10,}", re.I
)
ROUTES = (
    (re.compile(r"\b(?:SDSC SHAR|Satish Dhawan Space Centre)\b", re.I),
     "sdsc-shar-recruitment", "shar-html-v1", "https://apps.shar.gov.in/Recruitment/main.jsp"),
    (re.compile(r"\b(?:UPPSC|Uttar Pradesh Public Service Commission)\b", re.I),
     "uppsc-recruitment", "uppsc-table-v1", "https://uppsc.up.nic.in/CandidatePages/Notifications.aspx"),
)

def instant(value):
    if not isinstance(value, dt.datetime) or value.tzinfo is None:
        raise ValueError("timezone required")
    return value.astimezone(UTC)

def digest(value):
    return hashlib.sha256(value.encode("utf8")).hexdigest()

def field(item, name):
    matches = item.findall(name)
    if len(matches) != 1 or list(matches[0]) or not matches[0].text:
        raise ValueError("invalid RSS metadata field")
    return matches[0].text.strip()

def parse_feed(raw, now):
    now = instant(now)
    if type(raw) is not bytes or not 1 <= len(raw) <= MAX_BYTES or b"\x00" in raw:
        raise ValueError("invalid feed bytes")
    txt = raw.decode("utf-8-sig")
    if re.search(r"<!\s*(DOCTYPE|ENTITY)\b", txt, re.I):
        raise ValueError("DTD/entities not allowed")
    root = ET.fromstring(txt)
    channels = root.findall("channel")
    if root.tag != "rss" or root.get("version") != "2.0" or len(channels) != 1:
        raise ValueError("unrecognized RSS envelope")
    channel = channels[0]
    if field(channel, "link").rstrip("/") != "https://www.freejobalert.com":
        raise ValueError("publisher identity mismatch")
    nodes = channel.findall("item")
    if not 1 <= len(nodes) <= MAX_ITEMS:
        raise ValueError("unexpected RSS item count")
    leads = {}
    rejected = 0
    for node in nodes:
        try:
            title, link, guid, date = (field(node, x) for x in ("title", "link", "guid", "pubDate"))
            if len(title) > 280 or not title or any(ord(c)<32 for c in title) or not URL.fullmatch(link) or guid != link:
                raise ValueError("invalid bounded lead")
            stamp = instant(email.utils.parsedate_to_datetime(date))
            if stamp > now + dt.timedelta(minutes=5) or stamp < now - TTL:
                raise ValueError("lead date outside retention")
            if UNSAFE.search(title) or UNSAFE.search(urllib.parse.urlsplit(link).path.replace("-", " ")):
                raise ValueError("individual or result-related entry excluded")
        except (ValueError, TypeError, OverflowError):
            rejected += 1
            continue
        key = digest(link)
        record = {"source": "freejobalert-india", "title": title, "link": link,
                  "guid": guid, "publishedAt": stamp.isoformat()}
        prior = leads.get(key)
        if prior is not None and prior != record:
            raise ValueError("conflicting duplicate lead")
        leads[key] = record
    if not leads and rejected == len(nodes):
        raise ValueError("no safe current metadata")
    return leads, {"received": len(nodes), "excluded": rejected,
                   "unique": len(leads), "feedSha256": hashlib.sha256(raw).hexdigest()}

def official_route(title, registry, now):
    """Only suggest exact approved aggregate collectors, never the lead URL."""
    now = instant(now)
    matches = [(source_id, mode, feed) for patt, source_id, mode, feed in ROUTES if patt.search(title)]
    if len(matches) != 1 or registry.get("version") != 1 or registry.get("publicAggregateVersion") != 1:
        return None
    source_id, mode, feed = matches[0]
    rows = [r for r in registry.get("sources", []) if r.get("id") == source_id]
    if len(rows) != 1:
        return None
    row = rows[0]
    if (row.get("mode") != mode or row.get("feed") != feed or
            row.get("dataClassification") != "aggregate-public-notice-v1" or
            any(row.get(k) is not True for k in ("publicOnly", "publicSafeReviewed", "automationApproved",
                "publicationApproved", "privacyReviewed", "retentionApproved"))):
        return None
    try:
        reviewed = instant(dt.datetime.fromisoformat(row["permissionReviewedAt"].replace("Z", "+00:00")))
        expires = instant(dt.datetime.fromisoformat(row["permissionExpiresAt"].replace("Z", "+00:00")))
    except (ValueError, TypeError, AttributeError, KeyError):
        return None
    return source_id if reviewed <= now < expires else None

def observe(raw, previous_seen, registry, now):
    """Pure lead detection: only opaque URL digests and timestamps persist.
    Unmatched leads are counted, not published. All official validation and
    publication stay in the existing independently approved primary pipeline.
    """
    now = instant(now)
    if not isinstance(previous_seen, dict) or len(previous_seen) > MAX_SEEN:
        raise ValueError("invalid dedup state")
    seen = {}
    for key, value in previous_seen.items():
        if not isinstance(key, str) or not re.fullmatch(r"[0-9a-f]{64}", key) or not isinstance(value, str):
            raise ValueError("invalid dedup entry")
        stamp = instant(dt.datetime.fromisoformat(value))
        if stamp > now:
            raise ValueError("future dedup stamp")
        if stamp >= now-TTL:
            seen[key] = stamp.isoformat()
    leads, stats = parse_feed(raw, now)
    ids = set()
    new = unmatched = 0
    for key, record in leads.items():
        if key in seen:
            continue
        new += 1
        seen[key] = now.isoformat()
        target = official_route(record["title"], registry, now)
        if target is None:
            unmatched += 1
        else:
            ids.add(target)
    if len(seen) > MAX_SEEN:
        raise ValueError("dedup state limit; no partial write")
    return seen, {**stats, "new": new, "unmatched": unmatched,
                  "newOfficialCollectorIds": sorted(ids)}

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise ValueError("source redirect rejected")

def fetch_reviewed_feed(now, review_expires, opener=None):
    """Explicit callable for a separate reviewed run. Never invoked by import.
    Fixed URLs, no redirects, no cookies or credentials, no retries, no body
    URL traversal. Policy approval expires; robots must affirmatively permit.
    """
    now, review_expires = instant(now), instant(review_expires)
    reviewed = dt.datetime(2026, 12, 31, tzinfo=UTC)
    # Caller cannot extend the exact dated review.
    if not reviewed <= now < review_expires <= reviewed + dt.timedelta(days=30):
        raise ValueError("source policy review expired or invalid")
    opener = opener or urllib.request.build_opener(NoRedirect())
    def get(url, accepted, cap):
        req = urllib.request.Request(url, headers={"User-Agent": AGENT, "Accept": ", ".join(accepted)})
        with opener.open(req, timeout=12) as res:
            content_type = res.headers.get_content_type()
            if res.status != 200 or res.geturl() != url or content_type not in accepted:
                raise ValueError("unexpected source response")
            raw = res.read(cap+1)
            if not raw or len(raw) > cap:
                raise ValueError("invalid source size")
            return raw
    robots = get(ROBOTS, ("text/plain",), 32*1024)
    txt = robots.decode("utf8")
    if not re.search(r"(?im)^User-agent:\s*\*\s*$", txt):
        raise ValueError("robots wildcard rule absent")
    rp = urllib.robotparser.RobotFileParser()
    rp.parse(txt.splitlines())
    if not rp.can_fetch(AGENT, FEED):
        raise ValueError("feed disallowed")
    return get(FEED, ("application/rss+xml", "application/xml", "text/xml"), MAX_BYTES)
