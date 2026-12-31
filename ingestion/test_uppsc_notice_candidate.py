import unittest
from datetime import datetime
from ingestion.uppsc_public_probe import parse_board,digest
from ingestion.test_uppsc_public_probe import table
from ingestion.uppsc_notice_candidate import project_snapshot
NOW=datetime.fromisoformat("2026-12-31T03:58:15+00:00")
def fixture():
    return project_snapshot(parse_board(table()),NOW)
class TestProjection(unittest.TestCase):
    def test_review_only_actual_bound_fields(self):
        doc=fixture()
        self.assertEqual(doc["mode"],"review-only")
        self.assertEqual(doc["candidate"]["mode"],"candidate")
        r=doc["candidate"]["records"][0]
        self.assertEqual(r["notice"]["id"],"auto-15ddbc0be8f4ccc912cd45f4")
        self.assertEqual(r["notice"]["publishedAt"],"2026-11-20")
        self.assertEqual(r["notice"]["deadline"],"2027-01-02")
        self.assertIn("fee reconciliation closing 2027-01-08",r["notice"]["nextStep"])
        self.assertTrue(all(not k in r["notice"] for k in ("salary","vacancy","fee","cutoffTime","qualification","age")))
        self.assertIn("A-6/E-1/2026",r["detail"]["sections"][0]["locator"])
        self.assertEqual(doc["observations"][0]["sourceFingerprint"],"157bb5177a8272c32535d0ab8ee21ef963cc0d1b733cbd12b84288164ff264e9")
        self.assertEqual(fixture(),doc)
    def test_no_past_or_upcoming_first_candidate(self):
        for d in ("2026-11-19T01:00:00+00:00","2027-01-03T01:00:00+00:00"):
            self.assertEqual(project_snapshot(parse_board(table()),datetime.fromisoformat(d))["candidate"]["records"],[])
    def test_unbound_or_duplicate_source_rejected(self):
        a=parse_board(table())
        a["records"][0]["applicationCloseDate"]="2027-01-03"
        with self.assertRaises(ValueError):project_snapshot(a,NOW)
        a=parse_board(table());a["inspected"]=2;a["records"].append(a["records"][0])
        with self.assertRaises(ValueError):project_snapshot(a,NOW)
    def test_same_identity_on_synthetic_revision_candidate(self):
        a=fixture();b=project_snapshot(parse_board(table(closing="03/01/2027")),NOW)
        self.assertEqual(a["candidate"]["records"][0]["notice"]["id"],b["candidate"]["records"][0]["notice"]["id"])
        self.assertNotEqual(a["candidate"]["records"][0]["factDigest"],b["candidate"]["records"][0]["factDigest"])
