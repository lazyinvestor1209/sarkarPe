import datetime as dt
import hashlib
import json
import tempfile
import unittest
from pathlib import Path
from ingestion import notice_queue as nq, scheduler as sc, pib

NOW=dt.datetime(2026,12,29,12,30,tzinfo=pib.UTC)
ENV={"GITHUB_EVENT_NAME":"issues","GITHUB_REPOSITORY":nq.REPO,"GITHUB_REF":"refs/heads/main",
     "GITHUB_RUN_ATTEMPT":"1","GITHUB_ACTOR_ID":str(nq.OWNER_ID)}
VALUES={"Action":"add","Notice ID":"none","Kind":"result","Category":"Synthetic test category","Agency":"NTA",
        "Official reference":"SYNTHETIC-TEST-2026","Title":"Synthetic notice test, not real",
        "Published date":"2026-12-28","Source URL":"https://www.nta.gov.in/notices/synthetic-test-only",
        "Summary":"This is a fictional notice fixture for unit tests, not an actual result.","Review confirmation":nq.CONFIRM}
def body(values):return "\n\n".join("### "+key+"\n\n"+values[key] for key in nq.FIELDS)
def payload(values=VALUES):
    stamp=nq.iso(NOW-dt.timedelta(minutes=2))
    return {"repository":{"id":nq.REPO_ID,"full_name":nq.REPO,"private":True,"default_branch":"main"},
            "action":"opened","sender":{"id":nq.OWNER_ID,"type":"User"},
            "issue":{"id":200,"number":1,"title":"[Notice draft] Synthetic fixture","body":body(values),
                     "created_at":stamp,"updated_at":stamp,"user":{"id":nq.OWNER_ID},"state":"open"}}
class Tests(unittest.TestCase):
    def test_owner_gate_and_current_readback(self):
        data=payload()
        issue=nq.event_gate(data,NOW,ENV)
        nq.validate_current_issue(issue,issue)
        for wrong in (dict(ENV,GITHUB_RUN_ATTEMPT="2"),dict(ENV,GITHUB_ACTOR_ID="999"),dict(ENV,GITHUB_REF="refs/heads/other")):
            with self.assertRaises(ValueError):nq.event_gate(data,NOW,wrong)
        for wrong in (dict(data,action="edited"),dict(data,repository=dict(data["repository"],private=False)),dict(data,sender={"id":999,"type":"User"})):
            with self.assertRaises(ValueError):nq.event_gate(wrong,NOW,ENV)
        with self.assertRaises(ValueError):nq.event_gate(data,NOW+dt.timedelta(hours=1),ENV)
        with self.assertRaises(ValueError):nq.validate_current_issue(issue,dict(issue,body="modified"))
    def test_queue_replay_correction_retraction(self):
        queue=nq.blank_queue(); issue=payload()["issue"]
        self.assertEqual(nq.ingest(queue,issue,NOW,"100"),"queued")
        self.assertEqual(nq.ingest(queue,issue,NOW,"100"),"duplicate_event")
        self.assertEqual(nq.ingest(queue,dict(issue,id=201),NOW,"101"),"duplicate_notice")
        key=next(iter(queue["notices"]))
        values=dict(VALUES,Action="correct",**{"Notice ID":key,"Summary":"Revised synthetic test only."})
        self.assertEqual(nq.ingest(queue,dict(issue,id=202,body=body(values)),NOW,"102"),"queued")
        self.assertEqual(len(queue["notices"][key]["history"]),1)
        self.assertEqual(nq.publication_candidate(queue,NOW),[])
        values["Action"]="retract"
        self.assertEqual(nq.ingest(queue,dict(issue,id=203,body=body(values)),NOW,"103"),"queued")
        self.assertEqual(queue["notices"][key]["state"],"retraction_pending")
        self.assertEqual(nq.publication_candidate(queue,NOW),[])
    def test_strict_url_plain_fields(self):
        for field,value in (("Source URL","https://neet.nta.nic.in/result/"),("Source URL","https://evil.example/test"),
                            ("Source URL","https://www.nta.gov.in/test?token=secret"),("Summary","<script>bad</script>"),
                            ("Published date","2027-01-01"),("Review confirmation","no"),("Summary","Candidate roll number: 1234567890")):
            with self.assertRaises(ValueError):nq.validate_draft(dict(VALUES,**{field:value}),NOW)
    def test_scheduler_dedup_and_missing_permission(self):
        state=sc.empty_state();calls=[]
        def fetch(*a):calls.append(a);raise AssertionError("must not contact source")
        self.assertEqual(sc.poll(state,NOW,"1",False,fetch=fetch),"disabled")
        self.assertFalse(state["slots"])
        self.assertEqual(sc.poll(state,NOW,"2",True,None,fetch),"blocked_or_failed")
        self.assertEqual(sc.poll(state,NOW+dt.timedelta(minutes=8),"3",True,None,fetch),"duplicate_slot")
        self.assertEqual(sc.poll(state,NOW+dt.timedelta(hours=1),"4",True,None,fetch),"backoff")
        self.assertFalse(calls);self.assertTrue(state["slots"][sc.slot(NOW)]["source_stale"])
        with tempfile.TemporaryDirectory() as d:
            path=Path(d)/"state.json";sc.write_state(path,state);self.assertEqual(sc.load(path),state)
    def test_poll_first_attempt_and_window(self):
        env=dict(ENV,GITHUB_EVENT_NAME="schedule")
        sc.poll_event_gate(env,payload())
        with self.assertRaises(ValueError):sc.poll_event_gate(dict(env,GITHUB_RUN_ATTEMPT="2"),payload())
        state=sc.empty_state()
        self.assertEqual(sc.poll(state,NOW.replace(minute=55),"1",True),"outside_window")
        self.assertFalse(state["slots"])
    def test_prior_review_preserved_during_correction_and_retraction(self):
        queue=nq.blank_queue();issue=payload()["issue"]
        nq.ingest(queue,issue,NOW,"1")
        key=next(iter(queue["notices"]));entry=queue["notices"][key]
        entry["state"]="reviewed";entry["independent_review"]={"decision":"pass","digest":hashlib.sha256(json.dumps(entry["draft"],sort_keys=True,ensure_ascii=False).encode()).hexdigest(),"checkedAt":"2026-12-29"}
        previous=nq.publication_candidate(queue,NOW)
        values=dict(VALUES,Action="correct",**{"Notice ID":key,"Summary":"Revised synthetic test only."})
        nq.ingest(queue,dict(issue,id=202,body=body(values)),NOW,"2")
        self.assertEqual(nq.publication_candidate(queue,NOW),previous)
        values["Action"]="retract"
        nq.ingest(queue,dict(issue,id=203,body=body(values)),NOW,"3")
        self.assertEqual(nq.publication_candidate(queue,NOW),previous)
        self.assertEqual(queue["notices"][key]["state"],"retraction_pending")

    def test_export_requires_exact_independent_review(self):
        queue=nq.blank_queue();nq.ingest(queue,payload()["issue"],NOW,"1")
        key=next(iter(queue["notices"]));entry=queue["notices"][key]
        entry["state"]="reviewed";entry["independent_review"]={"decision":"pass","digest":"bad","checkedAt":"2026-12-29"}
        with self.assertRaises(ValueError):nq.publication_candidate(queue,NOW)
        entry["independent_review"]["digest"]=hashlib.sha256(json.dumps(entry["draft"],sort_keys=True,ensure_ascii=False).encode()).hexdigest()
        self.assertEqual(nq.publication_candidate(queue,NOW)[0]["recordType"],"notice")
        self.assertEqual(nq.publication_candidate(queue,NOW)[0]["status"],"verified")
if __name__=="__main__":unittest.main()
