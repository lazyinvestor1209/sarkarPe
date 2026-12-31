import copy, datetime as dt, json, unittest
from ingestion import auto_notices as a
NOW=dt.datetime(2026,12,30,8,30,tzinfo=a.UTC)
FIXTURE=json.loads((a.ROOT/"ingestion/fixtures/structured-notice-synthetic.json").read_text())
SPEC={"id":"synthetic-official","host":"fixture.invalid.gov.in","noticePathPrefix":"/notices/","dataClassification":"aggregate-public-notice-v1","privacyReviewed":True,"retentionApproved":True,"allowedFieldsByKind":{"job":sorted(a.FACTS)}}
def normalize(row=None):return a.normalize_row(copy.deepcopy(row or FIXTURE["notices"][0]),SPEC,NOW)
def registry_spec():
    return {**SPEC,"id":"test-source","host":"test.gov.in","noticePathPrefix":"/notices/","mode":"structured-json-v1","automationApproved":True,"publicationApproved":True,
     "feed":"https://test.gov.in/feed","robots":"https://test.gov.in/robots.txt","policy":"https://test.gov.in/policy","permissionEvidence":"https://test.gov.in/permission","schemaEvidence":"https://test.gov.in/schema",
     "permissionReviewedAt":"2026-12-29T00:00:00+00:00","permissionExpiresAt":"2027-01-10T00:00:00+00:00"}
class Tests(unittest.TestCase):
    def test_no_private_source_can_poll(self):
        specs=a.load_registry()
        self.assertEqual(set(specs),{"pib","nta","ssc","upsc","state-goa-gssc","state-meghalaya","sdsc-shar-recruitment","uppsc-recruitment"})
        approved=[s for s in specs.values() if s.get("automationApproved") or s.get("publicationApproved")]
        self.assertEqual([s['id'] for s in approved],['sdsc-shar-recruitment','uppsc-recruitment']);self.assertTrue(all(s['publicOnly'] is True for s in approved))
        uppsc=specs['uppsc-recruitment']
        self.assertEqual(uppsc['mode'],'uppsc-table-v1');self.assertIs(uppsc['publicOnly'],True)
        for flag in ('automationApproved','publicationApproved','retentionApproved','privacyReviewed','publicSafeReviewed'):
            self.assertIs(uppsc[flag],True)
        forced=dict(uppsc,automationApproved=True,publicationApproved=True,retentionApproved=True,privacyReviewed=True,publicSafeReviewed=True)
        with self.assertRaisesRegex(ValueError,'public-only source cannot enter private ingestion'):
            a.approved_spec(forced,NOW)
        with self.assertRaisesRegex(ValueError,'unapproved public-only source'):
            a.approved_spec(forced,NOW,public_only=True)
        for spec in specs.values():
            with self.assertRaises(ValueError):a.poll_source(a.blank_state("live"),spec,NOW,lambda *x:self.fail("unapproved source contacted"))
    def test_facts_and_model_untrusted(self):
        normal=normalize()
        record=a.public_record(normal,NOW,lambda q:{"style":"checklist","order":["fee","invalid"],"vacancy":"9000"})
        self.assertEqual(record["notice"]["vacancy"],"2 fictional positions")
        self.assertNotIn("9000",json.dumps(record))
        self.assertEqual(record["detail"]["sourceUrl"],normal["sourceUrl"])
        self.assertIn("salary",{s["field"] for s in record["detail"]["sections"]})
        self.assertIn("syllabus",{s["field"] for s in record["detail"]["sections"]})
        valid=a.public_record(normal,NOW,lambda q:{"style":"checklist","order":list(reversed(q["fields"]))})
        self.assertNotEqual(valid["notice"]["summary"],record["notice"]["summary"])
        self.assertEqual(valid["notice"]["fee"],record["notice"]["fee"])
    def test_malformed_facts_url_and_dates(self):
        for update in ({"sourceUrl":"https://evil.invalid/notices/test"},{"sourceUrl":"https://fixture.invalid.gov.in/notices/test?token=abc"},{"sourceUrl":"https://fixture.invalid.gov.in/notices/../secret"},{"publishedAt":"2027-02-01"},{"timing":"bogus"}):
            with self.assertRaises(ValueError):normalize(dict(FIXTURE["notices"][0],**update))
        for value in ("<script>bad</script>","roll number: 1234567890","candidate@host","https://other.invalid/","Candidate Jane Example, PAN ABCDE1234F selected","Passport A1234567","EPIC ABC1234567","candidate name list","registration number: CND-42"):
            row=copy.deepcopy(FIXTURE["notices"][0]);row["facts"][0]["value"]=value
            with self.subTest(value=value):
                with self.assertRaises(ValueError):normalize(row)
        with self.assertRaises(ValueError):a.parse_feed(b'{"version":1,"version":2,"notices":[]}',SPEC,NOW)
    def test_aggregate_contract_and_privacy(self):
        for kind in ("result","scorecard","merit-list","cutoff"):
            with self.assertRaises(ValueError):normalize(dict(FIXTURE["notices"][0],kind=kind))
        for source in ("https://fixture.invalid.gov.in/notices/123456789012.pdf","https://fixture.invalid.gov.in/notices/candidate/Jane-Example.pdf","https://fixture.invalid.gov.in/notices/ABCDE1234F.pdf"):
            with self.assertRaises(ValueError):normalize(dict(FIXTURE["notices"][0],sourceUrl=source))
        wrong={**SPEC,"allowedFieldsByKind":{"job":["title","agency","eligibility","howToApply"]}}
        with self.assertRaises(ValueError):a.normalize_row(FIXTURE["notices"][0],wrong,NOW)
        for override in ({"privacyReviewed":False},{"retentionApproved":False},{"automationApproved":False},{"permissionExpiresAt":"2026-12-30T00:00:00+00:00"},{"schemaEvidence":"https://other.invalid/schema"},{"allowedFieldsByKind":{"result":["title","agency","eligibility"]}}):
            with self.assertRaises(ValueError):a.approved_spec({**registry_spec(),**override},NOW)
    def test_revisions_preserve_last_good(self):
        state=a.blank_state("fixture");one=normalize();a.apply_rows(state,{one["id"]:one},NOW)
        first=a.export_state(state);a.apply_rows(state,{one["id"]:one},NOW)
        self.assertEqual(a.export_state(state),first)
        row=copy.deepcopy(FIXTURE["notices"][0]);row["facts"][4]["value"]="3 fictional positions"
        two=normalize(row);a.apply_rows(state,{two["id"]:two},NOW)
        self.assertEqual(a.export_state(state),first);self.assertIn(two["id"],state["quarantine"])
        row["revision"]=2;row["supersedes"]=first["records"][0]["factDigest"];two=normalize(row)
        a.apply_rows(state,{two["id"]:two},NOW);second=a.export_state(state)
        self.assertEqual(second["records"][0]["revision"],2)
        self.assertEqual(second["records"][0]["notice"]["vacancy"],"3 fictional positions")
        self.assertEqual(second["mode"],"fixture");self.assertEqual(len(state["records"][two["id"]]["history"]),1)
    def test_robots_throttle_conditional(self):
        spec=registry_spec();state=a.blank_state("live");calls=[]
        row=copy.deepcopy(FIXTURE["notices"][0]);row["sourceUrl"]="https://test.gov.in/notices/test"
        source=json.dumps({"version":1,"notices":[row]}).encode()
        def fetch(spec,url,headers):
            calls.append((url,headers))
            if url==spec["robots"]:return 200,{"Content-Type":"text/plain"},b"User-agent: *\nDisallow:\n"
            return 200,{"Content-Type":"application/json","ETag":"etag-1"},source
        self.assertEqual(a.poll_source(state,spec,NOW,fetch),"ok");self.assertEqual(len(calls),2)
        self.assertEqual(a.poll_source(state,spec,NOW+dt.timedelta(minutes=30),fetch),"backoff")
        original=a.export_state(state)
        def throttle(spec,url,headers):
            calls.append((url,headers));return 429,{"Retry-After":"7200"},b""
        self.assertEqual(a.poll_source(state,spec,NOW+dt.timedelta(hours=1),throttle),"blocked_or_failed")
        self.assertEqual(a.export_state(state),original)
        for body in (b"User-agent: other\nDisallow:\n",b"User-agent: *\nDisallow: /feed\n",b"User-agent: *\nDisallow: /*\n",b"User-agent: *\nCrawl-delay: 1\nDisallow:\n"):
            self.assertFalse(a.robots_permit(body,spec["feed"]))
    def test_model_call_capped_and_no_facts_in_request(self):
        state=a.blank_state("fixture");calls=[]
        def transport(url,headers,body):
            calls.append(body);self.assertNotIn("fictional positions",json.dumps(body))
            return {"style":"direct","order":[]}
        choose=a.gemini_chooser(state,NOW,"synthetic-token","gemini-test",transport)
        for _ in range(8):a.public_record(normalize(),NOW,choose)
        self.assertEqual(len(calls),a.MAX_MODEL_CALLS_PER_DAY)
if __name__=="__main__":unittest.main()
