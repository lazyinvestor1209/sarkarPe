import datetime as dt
import email.message
import io
import json
from pathlib import Path
import unittest
from xml.sax.saxutils import escape
from ingestion import freejobalert_discovery as F

NOW=dt.datetime(2026,12,31,6,40,tzinfo=dt.timezone.utc)
UNTIL=dt.datetime(2027,1,30,tzinfo=dt.timezone.utc)
REGISTRY=json.loads((Path(__file__).resolve().parent.parent/"src/data/auto-source-registry.json").read_text())
def item(title,slug="synthetic-up-probe-1234567",date="Thu, 31 Dec 2026 06:30:00 GMT",link=None,guid=None):
    link=link or ("https://www.freejobalert.com/articles/"+slug)
    guid=guid or link
    return "<item><title>"+escape(title)+"</title><link>"+escape(link)+"</link><guid>"+escape(guid)+"</guid><pubDate>"+date+"</pubDate><description>SECRET synthetic body not retained</description></item>"
def feed(*items):
    return ('<rss version="2.0"><channel><link>https://www.freejobalert.com/</link>'+''.join(items)+'</channel></rss>').encode()

class FeedTests(unittest.TestCase):
    def test_exact_routes_metadata_and_repeat(self):
        raw=feed(item("UPPSC synthetic announcement"),item("SDSC SHAR synthetic announcement","shar-1234568"),
                 item("Unmatched synthetic recruitment","other-1234569"),
                 item("UPPSC candidate scorecard result","uppsc-result-1234570"))
        leads,d=F.parse_feed(raw,NOW)
        self.assertEqual(d["received"],4);self.assertEqual(d["excluded"],1)
        self.assertNotIn("SECRET",repr(leads))
        self.assertEqual(set(next(iter(leads.values()))),{"source","title","link","guid","publishedAt"})
        state,result=F.observe(raw,{},REGISTRY,NOW)
        self.assertEqual(result["new"],3); self.assertEqual(result["unmatched"],1)
        self.assertEqual(result["newOfficialCollectorIds"],["sdsc-shar-recruitment","uppsc-recruitment"])
        self.assertNotIn("freejobalert",repr(state));self.assertNotIn("UPPSC",repr(state))
        repeated,second=F.observe(raw,state,REGISTRY,NOW)
        self.assertEqual(repeated,state);self.assertEqual(second["new"],0)
        self.assertEqual(second["newOfficialCollectorIds"],[])
        updated,third=F.observe(feed(item("UPPSC new synthetic announcement","up-1234571")),state,REGISTRY,NOW)
        self.assertEqual(third["new"],1);self.assertEqual(len(updated),4)
    def test_official_permissions_fail_closed(self):
        for mutation in ({"automationApproved":False},{"publicationApproved":"true"},{"feed":"https://example.invalid/"},
                         {"permissionExpiresAt":"2026-12-30T00:00:00Z"}):
            registry=json.loads(json.dumps(REGISTRY))
            row=next(r for r in registry["sources"] if r["id"]=="uppsc-recruitment");row.update(mutation)
            self.assertIsNone(F.official_route("UPPSC job",registry,NOW))
        self.assertIsNone(F.official_route("UPPSC SDSC SHAR job",REGISTRY,NOW))
        self.assertIsNone(F.official_route("SSC job",REGISTRY,NOW))
    def test_unsafe_xml_and_urls(self):
        with self.assertRaises(ValueError):F.parse_feed(b'<!DOCTYPE a>'+feed(item("UPPSC job")),NOW)
        with self.assertRaises(ValueError):F.parse_feed(b'x'*(F.MAX_BYTES+1),NOW)
        with self.assertRaises(ValueError):F.parse_feed(feed(item("UPPSC job",link="https://example.invalid/x")),NOW)
        with self.assertRaises(ValueError):F.parse_feed(feed(item("UPPSC job",guid="https://example.invalid/x")),NOW)
        with self.assertRaises(ValueError):F.parse_feed(feed(item("UPPSC job",date="Thu, 31 Dec 2026 07:30:00 GMT")),NOW)
        with self.assertRaises(ValueError):F.parse_feed(feed(item("UPPSC job"),item("different UPPSC job")),NOW)
        with self.assertRaises(ValueError):F.observe(feed(item("UPPSC job")),{"unsafe":"2026-12-31T06:40:00+00:00"},REGISTRY,NOW)
    def test_short_identity_labels_and_slugs_fail_closed(self):
        titles=["UPPSC candidate roll no 1234","UPPSC candidate Jane Doe",
                "UPPSC registration ID 12","UPPSC application no. 1234",
                "UPPSC roll number 1234","UPPSC applicant details",
                "UPPSC student name","UPPSC applicant ID 42",
                "UPPSC marks 10","UPPSC score 7","UPPSC rank 2",
                "UPPSC registration: 12","UPPSC application #7"]
        slugs=["uppsc-candidate-jane-doe-1234567","uppsc-roll-no-1234-1234567",
               "uppsc-registration-id-12-1234567","uppsc-application-number-5-1234567",
               "uppsc-applicant-details-1234567","uppsc-marks-45-1234567"]
        for title in titles:
            with self.subTest(title=title),self.assertRaises(ValueError):
                F.parse_feed(feed(item(title)),NOW)
        for slug in slugs:
            with self.subTest(slug=slug),self.assertRaises(ValueError):
                F.parse_feed(feed(item("UPPSC public recruitment",slug)),NOW)
        raw=feed(item("UPPSC public recruitment"),item("UPPSC roll no 1234","unsafe-1234568"))
        state,stats=F.observe(raw,{},REGISTRY,NOW)
        self.assertEqual(stats["new"],1); self.assertEqual(stats["excluded"],1)
        self.assertEqual(len(state),1);self.assertNotIn("1234",repr(stats))
    def test_fetch_contract(self):
        class Response(io.BytesIO):
            def __init__(self, raw, mime, url):
                super().__init__(raw); self.url=url;self.status=200
                self.headers=email.message.Message();self.headers["Content-Type"]=mime
            def geturl(self):return self.url
        class Opener:
            def __init__(self, robots, redirect=False):self.robots=robots;self.redirect=redirect;self.calls=[]
            def open(self, req, timeout):
                self.calls.append(req.full_url)
                self.req=req
                if req.full_url==F.ROBOTS:return Response(self.robots,"text/plain",F.ROBOTS)
                return Response(feed(item("UPPSC test")),"text/xml","https://example.invalid/" if self.redirect else F.FEED)
        ok=Opener(b"User-agent: *\nAllow: /\nDisallow: /api/\n")
        self.assertEqual(F.fetch_reviewed_feed(NOW,UNTIL,ok),feed(item("UPPSC test")))
        self.assertEqual(ok.calls,[F.ROBOTS,F.FEED])
        self.assertEqual(ok.req.get_header("User-agent"),F.AGENT)
        no=Opener(b"User-agent: *\nDisallow: /feed/\n")
        with self.assertRaises(ValueError):F.fetch_reviewed_feed(NOW,UNTIL,no)
        self.assertEqual(no.calls,[F.ROBOTS])
        with self.assertRaises(ValueError):F.fetch_reviewed_feed(NOW,UNTIL,Opener(b"User-agent: *\nAllow: /\n",True))
        with self.assertRaises(ValueError):F.fetch_reviewed_feed(NOW,UNTIL+dt.timedelta(days=1),ok)

if __name__ == "__main__":
    unittest.main()
