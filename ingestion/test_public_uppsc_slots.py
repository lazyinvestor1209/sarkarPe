import datetime as dt,unittest
from ingestion.public_uppsc_slots import collect
from ingestion.uppsc_public_probe import parse_board,compare,ProbeFailure
from ingestion.test_uppsc_public_probe import table
def empty():return {"version":1,"sourceId":"uppsc-recruitment","lastCollectionSlot":None,"status":"never_checked","attemptedAt":None,"review":None}
def probe():
    snap=parse_board(table());first=compare([],snap)
    return {"boardStatus":200,"robotsStatus":404,"copyrightStatus":200,"linkPolicyStatus":200,"repeatNewOrChanged":0,"inspected":snap["inspected"],**first}
class TestSlots(unittest.TestCase):
    def test_independent_source_failure_and_repeat(self):
        now=dt.datetime(2026,12,30,22,35,tzinfo=dt.timezone.utc)
        prior=collect(empty(),"2026-12-31:am",now,probe)
        self.assertEqual(prior["status"],"ok")
        self.assertEqual(len(prior["review"]["candidate"]["records"]),1)
        self.assertIsNone(collect(prior,"2026-12-31:am",now,lambda:self.fail("duplicate poll")))
        def failed():raise ProbeFailure("bounded failure")
        future=dt.datetime(2026,12,31,11,35,tzinfo=dt.timezone.utc)
        state=collect(prior,"2026-12-31:pm",future,failed)
        self.assertEqual(state["status"],"blocked_or_failed")
        self.assertEqual(state["review"],prior["review"])
        self.assertIsNone(collect(state,"2026-12-31:pm",future,lambda:self.fail("duplicate failure poll")))
