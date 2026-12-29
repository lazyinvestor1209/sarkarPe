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

if __name__=="__main__":unittest.main()
