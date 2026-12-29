import datetime as dt
import json
from pathlib import Path
import tempfile
import unittest
from ingestion import pib

NOW=dt.datetime(2026,12,29,12,tzinfo=pib.UTC)
RAW=(Path(__file__).parent/"fixtures/pib-synthetic.xml").read_bytes()
ROBOTS=b"User-agent: *\nAllow: /"
APPROVAL={"source":"PIB","feed":pib.FEED,"automation_permitted":True,
"reviewed_by":"SYNTHETIC TEST ONLY","permission_evidence_https":"https://pib.gov.in/synthetic-test-not-permission",
"reviewed_at":pib.iso(NOW-dt.timedelta(days=1)),"expires_at":pib.iso(NOW+dt.timedelta(days=1))}
class Tests(unittest.TestCase):
    def test_metadata_and_dedup(self):
        state=pib.empty(); rows=pib.parse_feed(RAW,NOW)
        self.assertEqual(set(rows),{"pib:123456","pib:123457"})
        pib.update(state,rows,NOW); pib.update(state,rows,NOW)
        self.assertEqual(len(state["items"]),2)
        serialized=json.dumps(state)
        self.assertNotIn("Synthetic example",serialized)
        self.assertNotIn("Never retain",serialized)
        rev=RAW.replace(b"Synthetic example one",b"changed title")
        pib.update(state,pib.parse_feed(rev,NOW),NOW)
        self.assertEqual(len(state["items"]["pib:123456"]["revisions"]),1)
        self.assertIsNone(state["items"]["pib:123456"]["summary"])
    def test_reject_xml_and_url(self):
        for invalid in [b'<!DOCTYPE rss [<!ENTITY x SYSTEM "file:///etc/passwd">]>'+RAW,
            b"<html/>",RAW.replace(b"123456",b"123457"),RAW.replace(b"https://pib.gov.in",b"https://evil.example"),
            RAW.replace(b"PRID=123456",b"PRID=123456&amp;token=abc"),
            RAW.replace(b"2024",b"2034"),b"x"*(pib.MAX_BYTES+1)]:
            with self.assertRaises((ValueError,pib.ET.ParseError)):pib.parse_feed(invalid,NOW)
    def test_permission_and_robots_fail_closed(self):
        calls=[]
        def fetch(*args):calls.append(args); return 200,{},b"User-agent: *\nDisallow: /"
        state=pib.check(pib.empty(),NOW,fetch=fetch)
        self.assertFalse(calls)
        self.assertEqual(state["health"]["status"],"blocked_or_failed")
        state=pib.check(pib.empty(),NOW,APPROVAL,fetch)
        self.assertEqual([c[0] for c in calls],[pib.ROBOTS])
        self.assertEqual(state["items"],{})
        self.assertFalse(pib.robots_ok(b"<html>not robots</html>"))
        self.assertFalse(pib.robots_ok(b"User-agent: *\nCrawl-delay: 7200\nAllow: /"))
    def test_cache_validators_retry_stale(self):
        calls=[]
        def fetch(url,headers):
            calls.append((url,headers))
            if url==pib.ROBOTS:return 200,{},ROBOTS
            return 200,{"Content-Type":"application/rss+xml","ETag":"\"abc\"","Last-Modified":"Mon, 01 Jan 2024 00:00:00 GMT"},RAW
        state=pib.check(pib.empty(),NOW,APPROVAL,fetch)
        self.assertEqual(state["health"]["status"],"ok")
        self.assertFalse(pib.report(state,NOW)["stale"])
        pib.check(state,NOW+dt.timedelta(minutes=15),APPROVAL,fetch)
        self.assertEqual(len(calls),2)
        def cached(url,headers):
            if url==pib.ROBOTS:return 200,{},ROBOTS
            self.assertEqual(headers["If-None-Match"],'"abc"')
            self.assertIn("If-Modified-Since",headers)
            return 304,{},b""
        later=NOW+dt.timedelta(hours=1)
        pib.check(state,later,APPROVAL,cached)
        self.assertEqual(state["health"]["last_success_at"],pib.iso(later))
        before=json.dumps(state["items"])
        def bad(url,headers):
            if url==pib.ROBOTS:return 200,{},ROBOTS
            return 429,{"Retry-After":"10800"},b""
        pib.check(state,later+dt.timedelta(hours=1),APPROVAL,bad)
        self.assertEqual(json.dumps(state["items"]),before)
        self.assertEqual(state["health"]["next_check_at"],pib.iso(later+dt.timedelta(hours=4)))
        self.assertTrue(pib.report(state,later+dt.timedelta(hours=25))["stale"])
    def test_atomic_cache_and_invalid_xml(self):
        state=pib.empty()
        def good(url,h):return (200,{},ROBOTS) if url==pib.ROBOTS else (200,{"Content-Type":"text/xml"},RAW)
        pib.check(state,NOW,APPROVAL,good); before=json.dumps(state["items"])
        def bad(url,h):return (200,{},ROBOTS) if url==pib.ROBOTS else (200,{"Content-Type":"text/xml"},b"<bad>")
        pib.check(state,NOW+dt.timedelta(hours=1),APPROVAL,bad)
        self.assertEqual(json.dumps(state["items"]),before)
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/"cache.json"; pib.save(path,state); self.assertEqual(pib.load(path),state)
    def test_approval_expiry(self):
        for bad in ({},dict(APPROVAL,expires_at=pib.iso(NOW)),dict(APPROVAL,permission_evidence_https="https://example.org")):
            with self.assertRaises(ValueError):pib.reviewed_permission(bad,NOW)

    def test_robots_conservative_subset_and_delay(self):
        for text in (b"User-agent: *\nDisallow: /*?*Lang=1",
                     b"User-agent: *\nDisallow: /RssMain.aspx$",
                     b"User-agent: *\nDisallow: /RssMain.aspx?ModId=6&Lang=1&Regid=1",
                     b"User-agent: *\nDisallow /\nAllow: /",
                     b"User-agent: *\nCrawl-delay: 1\nAllow: /",
                     b"User-agent: *\nRequest-rate: 1/10\nAllow: /"):
            self.assertFalse(pib.robots_ok(text))
            calls=[]
            def fetch(url,headers):
                calls.append(url)
                return 200,{},text
            state=pib.check(pib.empty(),NOW,APPROVAL,fetch)
            self.assertEqual(calls,[pib.ROBOTS])
            self.assertTrue(pib.report(state,NOW)["stale"])
        self.assertTrue(pib.robots_ok(b"User-agent: *\nCrawl-delay: 0\nDisallow: /unrelated"))

    def test_robots_requires_applicable_explicit_policy(self):
        for text in (
            b"User-agent: SomeOtherBot\nAllow: /",
            b"User-agent: *",
            b"User-agent: *\nCrawl-delay: 0",
            b"User-agent: *\nAllow:",
            b"User-agent: *\nCrawl-delay: 0\nUser-agent: OtherBot\nAllow: /",
            b"User-agent: *\nAllow: /\nUser-agent: SarkarPeSourceReview",
        ):
            calls=[]
            def fetch(url,headers):
                calls.append(url); return 200,{},text
            self.assertFalse(pib.robots_ok(text))
            self.assertEqual(pib.check(pib.empty(),NOW,APPROVAL,fetch)["health"]["status"],"blocked_or_failed")
            self.assertEqual(calls,[pib.ROBOTS])
        self.assertTrue(pib.robots_ok(b"User-agent: *\nDisallow:"))
        self.assertTrue(pib.robots_ok(b"User-agent: SarkarPeSourceReview\nAllow: /"))
        self.assertTrue(pib.robots_ok(b"User-agent: OtherBot\nUser-agent: *\nAllow: /"))
        self.assertFalse(pib.robots_ok(b"User-agent: OtherBot\nAllow: /\nUser-agent: *"))

    def test_throttle_robots_and_long_retry(self):
        for code in (429,503):
            calls=[]
            def throttled(url,h):
                calls.append(url)
                return code,{"Retry-After":"172800"},b""
            state=pib.check(pib.empty(),NOW,APPROVAL,throttled)
            self.assertEqual(calls,[pib.ROBOTS])
            self.assertEqual(state["health"]["next_check_at"],pib.iso(NOW+dt.timedelta(days=2)))
        def feed_throttled(url,h):
            if url==pib.ROBOTS: return 200,{},ROBOTS
            return 503,{"Retry-After": "Thu, 31 Dec 2026 12:00:00 GMT"},b""
        state=pib.check(pib.empty(),NOW,APPROVAL,feed_throttled)
        self.assertEqual(state["health"]["next_check_at"],pib.iso(NOW+dt.timedelta(days=2)))

    def test_change_time_and_stale_news(self):
        state=pib.empty()
        rows=pib.parse_feed(RAW,NOW)
        pib.update(state,rows,NOW)
        changed=pib.parse_feed(RAW.replace(b"Synthetic example one",b"new title"),NOW)
        later=NOW+dt.timedelta(hours=1)
        pib.update(state,changed,later)
        pib.update(state,changed,later+dt.timedelta(hours=1))
        self.assertEqual(state["items"]["pib:123456"]["latest_changed_at"],pib.iso(later))
        def good(url,h):
            return (200,{},ROBOTS) if url==pib.ROBOTS else (200,{"Content-Type":"application/rss+xml","ETag":"fixture"},RAW)
        state=pib.check(pib.empty(),NOW,APPROVAL,good)
        self.assertFalse(pib.report(state,NOW)["stale"])
        self.assertTrue(pib.report(state,NOW)["publication_stale"])
        def unchanged(url,h):
            return (200,{},ROBOTS) if url==pib.ROBOTS else (304,{},b"")
        pib.check(state,later,APPROVAL,unchanged)
        self.assertFalse(pib.report(state,later)["stale"])
        self.assertTrue(pib.report(state,later)["publication_stale"])
        def denied(url,h):return 200,{},b"User-agent: *\nDisallow: /"
        pib.check(state,later+dt.timedelta(hours=1),APPROVAL,denied)
        self.assertTrue(pib.report(state,later+dt.timedelta(hours=1))["stale"])

    def test_exact_serialized_size_bound(self):
        from unittest.mock import patch
        state=pib.empty()
        state["items"]["synthetic"]={"note":"नमस्ते"}
        size=len(pib.serialized(state))
        with tempfile.TemporaryDirectory() as tmp, patch.object(pib,"MAX_CACHE_BYTES",size):
            path=Path(tmp)/"cache.json"
            pib.save(path,state)
            self.assertEqual(path.stat().st_size,size)
            with patch.object(pib,"MAX_CACHE_BYTES",size-1):
                with self.assertRaises(ValueError): pib.save(path,state)
            self.assertEqual(path.read_bytes(),pib.serialized(state))
        with self.assertRaises(ValueError):
            pib.reviewed_permission(dict(APPROVAL,verified_at=pib.iso(NOW+dt.timedelta(minutes=1))),NOW)

if __name__=="__main__":unittest.main()
