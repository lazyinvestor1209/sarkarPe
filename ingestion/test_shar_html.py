"""Synthetic parser/permission/retention tests; never contact live source."""
import datetime as dt, unittest, copy
from ingestion import auto_notices as a, shar_html as s, scheduler
NOW=dt.datetime(2026,12,30,12,30,tzinfo=a.UTC)
def spec():
    return {**a.load_registry()[s.ID],"automationApproved":True,"publicationApproved":True,"privacyReviewed":True,"retentionApproved":True}
def html(closed=False,serial="09",end="31-12-2026"):
    status="closed" if closed else "open"
    return f"""<html><main id="main"><h1>Online recruitment: advertisement, important dates and instructions</h1>
<section aria-labelledby="h-open"><h2 id="h-open">Advertisement No. SDSC SHAR/RMT/{serial}/2026</h2>
<p>Online applications are invited for the posts of Synthetic Auditor against Advertisement No. SDSC SHAR/RMT/{serial}/2026 dated 30.12.2026.</p>
<a href="css/images/Advt{serial}_2026.pdf">View advertisement (PDF)</a><span class="rec-badge rec-badge--{status}">Applications {status}</span>
<p role="status">Online applications are {status}.</p></section>
<section aria-labelledby="h-dates"><table class="rec-datetable">
<tr><th>Registration starts on</th><td>30-12-2026 (10:00 hrs)</td></tr>
<tr><th>Registration closes on</th><td>{end} (23:59 hrs)</td></tr>
<tr><th>Payment closes on</th><td>{end} (23:59 hrs)</td></tr></table></section></main></html>""".encode()
def transport(body,code=200,robots=404,headers=None,calls=None):
    def fetch(sp,url,h):
        if calls is not None:calls.append((url,h))
        if url==s.ROBOTS:return robots,{"Content-Type":"text/plain"},b"User-agent: *\nDisallow: /Recruitment/"
        return code,{"Content-Type":"text/html","ETag":"test-etag",**(headers or {})},body
    return fetch
class Tests(unittest.TestCase):
    def test_one_source_public_only_registry(self):
        with self.assertRaises(ValueError):a.poll_source(a.blank_state("live"),a.load_registry()[s.ID],NOW,lambda *x:self.fail("public-only source was contacted through private path"))
        row=s.parse(html(),spec(),NOW)
        self.assertEqual(row["timing"],"window");self.assertEqual(row["reference"],"SDSC SHAR/RMT/09/2026")
        self.assertEqual(row["sourceUrl"],"https://apps.shar.gov.in/Recruitment/css/images/Advt09_2026.pdf")
        normal=a.normalize_row(row,spec(),NOW);rec=a.public_record(normal,NOW)
        self.assertNotIn("Synthetic Auditor",str(rec));self.assertNotIn("cutoffTime",rec["notice"])
        self.assertEqual(rec["notice"]["deadline"],"2026-12-31")
    def test_missing_or_unsafe_source_facts(self):
        for bad in (html().replace(b"Payment closes on",b"Unknown"),html().replace(b"31-12-2026",b"32-12-2026"),html().replace(b"Advt09_2026.pdf",b"Advt08_2026.pdf"),html().replace(b"Synthetic Auditor",b"Candidate Jane 1234567890"),html().replace(b"</main>",b"<script>bad</script></main>"),html().replace(b"</main>",b"<form></form></main>"),html().replace(b"</main>",b"</section></main>"),html().replace(b"Applications open",b"Applications closed"),html(closed=True)):
            with self.subTest(bad=bad[:100]),self.assertRaises(ValueError):s.parse(bad,spec(),NOW)
        for k,v in (("host","other.gov.in"),("robotsUnavailablePolicy","all-errors"),("feed",s.FEED+"?new")):
            with self.assertRaises(ValueError):s.parse(html(),dict(spec(),**{k:v}),NOW)
    def test_robot_gates_and_revision_dedup(self):
        for code in (200,301,401,403,429,503):
            with self.subTest(code=code):
                calls=[];st=a.blank_state("fixture")
                self.assertEqual(a.poll_source(st,spec(),NOW,transport(html(),robots=code,calls=calls),interval=30,public_only=True),"blocked_or_failed")
                self.assertEqual(len(calls),1);self.assertFalse(a.export_state(st)["records"])
        st=a.blank_state("fixture");calls=[]
        self.assertEqual(a.poll_source(st,spec(),NOW,transport(html(),calls=calls),interval=30,public_only=True),"ok")
        one=a.export_state(st);self.assertEqual(len(one["records"]),1)
        self.assertEqual(a.poll_source(st,spec(),NOW+dt.timedelta(minutes=29),transport(html(),calls=calls),interval=30,public_only=True),"backoff")
        self.assertEqual(a.poll_source(st,spec(),NOW+dt.timedelta(minutes=30),transport(b"",304,calls=calls),interval=30,public_only=True),"ok")
        self.assertEqual(calls[-1][1]["If-None-Match"],"test-etag")
        self.assertEqual(a.export_state(st),one)
        after=NOW+dt.timedelta(days=2)
        self.assertEqual(a.poll_source(st,spec(),after,transport(html(closed=True)),interval=30,public_only=True),"ok")
        two=a.export_state(st);self.assertEqual(len(two["records"]),1);self.assertEqual(two["records"][0]["revision"],2);self.assertEqual(two["records"][0]["notice"]["timing"],"closed")
        self.assertEqual(a.poll_source(st,spec(),after+dt.timedelta(minutes=30),transport(html(closed=True)),interval=30,public_only=True),"ok");self.assertEqual(a.export_state(st),two)
        self.assertEqual(a.poll_source(st,spec(),after+dt.timedelta(minutes=60),transport(html(closed=True,end="30-12-2026")),interval=30,public_only=True),"ok");self.assertEqual(a.export_state(st),two);self.assertTrue(st["quarantine"])
        self.assertEqual(a.poll_source(st,spec(),after+dt.timedelta(minutes=90),transport(html(closed=True,serial="10")),interval=30,public_only=True),"ok");self.assertEqual(len(a.export_state(st)["records"]),2)
    def test_optional_primary_slot_and_default(self):
        self.assertEqual(scheduler.poll_interval({}),60)
        self.assertEqual(scheduler.poll_interval({"NOTICE_POLL_INTERVAL_MINUTES":"30"}),30)
        with self.assertRaises(ValueError):scheduler.poll_interval({"NOTICE_POLL_INTERVAL_MINUTES":"5"})
        at=NOW.replace(minute=57)
        self.assertEqual(scheduler.slot(at,30),"2026-12-30T12:47Z")
        self.assertEqual(scheduler.slot(at+dt.timedelta(minutes=8),30),"2026-12-30T12:47Z")
        self.assertTrue(scheduler.poll_window(at,30));self.assertFalse(scheduler.poll_window(at))
        self.assertFalse(scheduler.poll_window(at+dt.timedelta(minutes=17),30))
        self.assertEqual(scheduler.slot(at),"2026-12-30T12:00Z")
if __name__=="__main__":unittest.main()
