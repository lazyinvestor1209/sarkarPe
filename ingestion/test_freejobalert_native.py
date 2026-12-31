import datetime as dt
import email.message
import io
import contextlib
import urllib.error
import json
from pathlib import Path
import unittest
from unittest.mock import patch
from ingestion import freejobalert_native as N, freejobalert_discovery as F, public_shar as S

ROOT=Path(__file__).resolve().parent.parent
REG=json.loads((ROOT/"ingestion/secondary-discovery-registry.json").read_text())
OFF=json.loads((ROOT/"src/data/auto-source-registry.json").read_text())
NOW=dt.datetime(2026,12,31,11,30,tzinfo=dt.timezone.utc)
ENV={"GITHUB_REPOSITORY":S.REPO,"GITHUB_REF":"refs/heads/main","GITHUB_RUN_ATTEMPT":"1",
     "GITHUB_EVENT_NAME":"schedule","GITHUB_WORKFLOW_REF":N.WORKFLOW,"NOTICE_PUBLIC_SHAR_POLL_ARMED":"true"}
EVENT={"schedule":"30 11 * * *","repository":{"id":S.REPO_ID,"full_name":S.REPO,"private":False,"default_branch":"main"}}
def rss(title="UPPSC synthetic public recruitment"):
    url="https://www.freejobalert.com/articles/synthetic-recruitment-1234567"
    item=f"<item><title>{title}</title><link>{url}</link><guid>{url}</guid><pubDate>Thu, 31 Dec 2026 06:30:00 GMT</pubDate><description>NEVER_PERSIST_THIS</description></item>"
    return f'<rss version="2.0"><channel><link>https://www.freejobalert.com/</link>{item}{item}</channel></rss>'.encode()

class NativeDiscovery(unittest.TestCase):
    def test_named_slots(self):
        self.assertEqual(N.eligible_slot(ENV,EVENT,NOW),"2026-12-31:pm")
        am=dt.datetime(2026,12,30,22,30,tzinfo=dt.timezone.utc)
        self.assertEqual(N.eligible_slot(ENV,{**EVENT,"schedule":"30 22 * * *"},am),"2026-12-31:am")
        self.assertIsNone(N.eligible_slot(ENV,{**EVENT,"schedule":"30 23 * * *"},am+dt.timedelta(hours=1)))
        self.assertIsNone(N.eligible_slot(ENV,{**EVENT,"schedule":"30 22 * * *"},NOW))
        self.assertIsNone(N.eligible_slot({**ENV,"GITHUB_WORKFLOW_REF":"other"},EVENT,NOW))
        self.assertIsNone(N.eligible_slot({**ENV,"NOTICE_PUBLIC_SHAR_POLL_ARMED":"false"},EVENT,NOW))
        with self.assertRaises(ValueError):N.eligible_slot({**ENV,"GITHUB_RUN_ATTEMPT":"2"},EVENT,NOW)
        manual={**ENV,"GITHUB_EVENT_NAME":"workflow_dispatch","GITHUB_ACTOR_ID":S.OWNER_ID}
        self.assertIsNone(N.eligible_slot(manual,EVENT,NOW))
    def test_native_aggregate_only(self):
        calls=[]
        def fetch(now,expiry,**kwargs):
            calls.append((now,expiry,kwargs))
            return rss()
        got=N.run(ENV,EVENT,REG,OFF,NOW,fetch)
        self.assertEqual(len(calls),1)
        self.assertEqual(calls[0][2],{"policy_pin":F.POLICY_MARKER_SHA256})
        self.assertEqual(got["received"],2); self.assertEqual(got["safeUnique"],1)
        self.assertEqual(got["matched"],1); self.assertEqual(got["officialCollectorIds"],["uppsc-recruitment"])
        self.assertEqual(set(got),{"status","slot","received","excluded","safeUnique","matched","unmatched","officialCollectorIds","scope"})
        self.assertNotIn("NEVER_PERSIST",repr(got)); self.assertNotIn("freejobalert.com",repr(got))
        self.assertNotIn("feedSha",repr(got))
        self.assertEqual(N.run(ENV,{**EVENT,"schedule":"30 23 * * *"},REG,OFF,NOW,fetch),{"status":"not-due"})
        self.assertEqual(len(calls),1)
    def test_exact_approval(self):
        for changed in ({"url":"https://example.invalid/feed"},{"publicationApproved":True},{"automationApproved":False}):
            reg=json.loads(json.dumps(REG));reg["entries"][0].update(changed)
            with self.assertRaises(ValueError):N.approval(reg,NOW)
        reg=json.loads(json.dumps(REG));reg["entries"][0]["feedReview"]["policyMarkerSha256"]="0"*64
        with self.assertRaises(ValueError):N.approval(reg,NOW)
        with self.assertRaises(ValueError):N.approval(REG,dt.datetime(2027,1,30,tzinfo=dt.timezone.utc))
    def test_policy_marker_and_restriction_cues(self):
        start="If any website wants to link"
        end="Never publish full article from our site without our permission."
        # Synthetic marker fixture, not the actual publisher's policy body.
        block=start+" synthetic marker "+end
        html=lambda content: ('<article id="post-1081830"><div class="entry-content"><p>'+
            "synthetic filler "*40+'</p><p>'+content+'</p></div></article>').encode()
        pin=F.digest(block)
        self.assertTrue(F.verify_policy(html(block),pin))
        with self.assertRaises(ValueError):F.verify_policy(html(block+" Automated access prohibited."),pin)
        with self.assertRaises(ValueError):F.verify_policy(html(block+" Commercial use prohibited."),pin)
        with self.assertRaises(ValueError):F.verify_policy(html(block.replace("synthetic","changed")),pin)
        with self.assertRaises(ValueError):F.verify_policy(html(block).replace(b'post-1081830',b'post-0'),pin)
    def test_workflow_has_no_new_cron_or_release_authority(self):
        workflow=(ROOT/".github/workflows/public-shar-review.yml").read_text()
        primary,secondary=workflow.split("  secondary_discovery:\n",1)
        self.assertEqual(primary.count("    - cron:"),3)
        self.assertIn("30 22 * * *",secondary);self.assertIn("30 11 * * *",secondary)
        self.assertNotIn("30 23 * * *",secondary);self.assertNotIn("workflow_dispatch",secondary)
        self.assertIn("contents: read",secondary);self.assertNotIn("contents: write",secondary)
        self.assertIn("timeout --signal=TERM --kill-after=2s 45s",secondary)
        self.assertIn("persist-credentials: false",secondary)
        for forbidden in ("secrets.", "git push", "upload-artifact", "actions/cache", "DEPLOY_HOOK", "needs:", "trigger-auto-publication"):
            self.assertNotIn(forbidden,secondary)
        self.assertNotIn("needs: secondary_discovery",primary)
    def test_fixed_stage_codes_and_safe_logging(self):
        class Resp(io.BytesIO):
            def __init__(self,raw,mime,url):
                super().__init__(raw);self.url=url;self.status=200
                self.headers=email.message.Message();self.headers["Content-Type"]=mime
            def geturl(self):return self.url
        class Opener:
            def __init__(self,failed=None,mode="transport"):self.failed=failed;self.mode=mode
            def open(self,req,timeout):
                url=req.full_url
                if self.failed==url:
                    if self.mode=="transport":raise urllib.error.URLError("SENSITIVE_TITLE_OR_URL")
                    if self.mode=="response":return Resp(b"x","text/html" if url!=F.POLICY else "text/plain",url)
                    if self.mode=="bounds":return Resp(b"x"*(F.MAX_BYTES+2),{F.ROBOTS:"text/plain",F.POLICY:"text/html",F.FEED:"text/xml"}[url],url)
                return Resp(*({F.ROBOTS:(b"User-agent: *\nAllow: /\n","text/plain"),
                               F.POLICY:(b"synthetic policy","text/html"),F.FEED:(rss(),"text/xml")}[url]),url)
        until=dt.datetime(2027,1,30,tzinfo=dt.timezone.utc)
        with patch.object(F,"verify_policy",return_value=True):
            for stage,url in (("robots",F.ROBOTS),("policy",F.POLICY),("feed",F.FEED)):
                for mode in ("transport","response","bounds"):
                    with self.subTest(stage=stage,mode=mode),self.assertRaises(F.SourceHold) as caught:
                        F.fetch_reviewed_feed(NOW,until,Opener(url,mode),policy_pin=F.POLICY_MARKER_SHA256)
                    self.assertEqual(caught.exception.code,stage+"-"+mode)
                    self.assertNotIn("SENSITIVE",str(caught.exception))
        with patch.object(F,"verify_policy",side_effect=ValueError("SENSITIVE_POLICY_BODY")):
            with self.assertRaises(F.SourceHold) as caught:
                F.fetch_reviewed_feed(NOW,until,Opener(),policy_pin=F.POLICY_MARKER_SHA256)
            self.assertEqual(caught.exception.code,"policy-drift")
        with self.assertRaises(F.SourceHold) as caught:
            N.run(ENV,EVENT,REG,OFF,NOW,lambda *a,**k:b"<SENSITIVE_INVALID_XML")
        self.assertEqual(caught.exception.code,"feed-shape")
        for code in ("policy-drift","feed-transport","robots-bounds"):
            output=io.StringIO()
            with patch.dict(N.os.environ,{"GITHUB_EVENT_PATH":"/not-read"}),patch.object(N.Path,"read_text",return_value="{}"),patch.object(N,"run",side_effect=F.SourceHold(code)),contextlib.redirect_stdout(output):
                N.main()
            self.assertEqual(json.loads(output.getvalue()),{"status":code,"scope":"independent primary collection unchanged"})
        with self.assertRaises(ValueError):F.SourceHold("SENSITIVE_TITLE_OR_URL")
    def test_fetch_policy_before_feed(self):
        class Resp(io.BytesIO):
            def __init__(self,raw,mime,url):
                super().__init__(raw);self.url=url;self.status=200
                self.headers=email.message.Message();self.headers["Content-Type"]=mime
            def geturl(self):return self.url
        class Opener:
            def __init__(self,robots=b"User-agent: *\nAllow: /\n"):self.calls=[];self.robots=robots
            def open(self,req,timeout):
                url=req.full_url;self.calls.append(url)
                return Resp(*({F.ROBOTS:(self.robots,"text/plain"),F.POLICY:(b"synthetic policy","text/html"),
                               F.FEED:(rss(),"text/xml")}[url]),url)
        until=dt.datetime(2027,1,30,tzinfo=dt.timezone.utc)
        good=Opener()
        with patch.object(F,"verify_policy",return_value=True) as check:
            self.assertEqual(F.fetch_reviewed_feed(NOW,until,good,policy_pin=F.POLICY_MARKER_SHA256),rss())
            check.assert_called_once_with(b"synthetic policy",F.POLICY_MARKER_SHA256)
        self.assertEqual(good.calls,[F.ROBOTS,F.POLICY,F.FEED])
        bad=Opener()
        with patch.object(F,"verify_policy",side_effect=ValueError("held")):
            with self.assertRaises(ValueError):F.fetch_reviewed_feed(NOW,until,bad,policy_pin=F.POLICY_MARKER_SHA256)
        self.assertEqual(bad.calls,[F.ROBOTS,F.POLICY])
        no=Opener(b"User-agent: *\nDisallow: /policy/\n")
        with self.assertRaises(ValueError):F.fetch_reviewed_feed(NOW,until,no,policy_pin=F.POLICY_MARKER_SHA256)
        self.assertEqual(no.calls,[F.ROBOTS])

if __name__=="__main__":unittest.main()
