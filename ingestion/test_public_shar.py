import datetime as dt, unittest, json, io
from pathlib import Path
from tempfile import TemporaryDirectory
from contextlib import redirect_stdout
from unittest.mock import patch
from ingestion import public_shar as p, auto_notices as a, shar_html as s, public_shar_slots as slots
from ingestion.test_shar_html import NOW,spec,html,transport
def approved():return {**spec(),"publicSafeReviewed":True}
class PublicSHARTests(unittest.TestCase):
    def test_disabled_and_private_gate_still_separate(self):
        canonical=a.load_registry()[s.ID]
        self.assertTrue(all(canonical.get(key) is True for key in ('publicOnly','publicSafeReviewed','automationApproved','publicationApproved','privacyReviewed','retentionApproved')))
        with self.assertRaises(ValueError):a.poll_source(a.blank_state('live'),canonical,NOW,lambda *args:self.fail('private transport called'))
        with self.assertRaises(ValueError):p.poll(p.empty(),{**canonical,'publicOnly':False},NOW,lambda *args:self.fail('nonpublic source contacted'))
        for review in (False,None):
            with self.assertRaises(ValueError):p.poll(p.empty(),{**approved(),"publicSafeReviewed":review},NOW,lambda *args:self.fail("unexpected fetch"))
        env={"GITHUB_REPOSITORY":p.REPO,"GITHUB_REF":"refs/heads/main","GITHUB_RUN_ATTEMPT":"1","GITHUB_EVENT_NAME":"schedule"}
        event={"schedule":"30 22 * * *","repository":{"id":p.REPO_ID,"full_name":p.REPO,"private":False,"default_branch":"main"}}
        p.event_gate(env,event)
        p.event_gate(dict(env,GITHUB_EVENT_NAME='workflow_dispatch',GITHUB_ACTOR_ID=p.OWNER_ID),{"repository":event["repository"]})
        for stale in ("17 * * * *","17,47 * * * *","47 * * * *",None):
            with self.assertRaises(ValueError):p.event_gate(env,{**event,"schedule":stale})
        self.assertEqual(p.PUBLIC_INTERVAL,60)
        for bad in (dict(env,GITHUB_REF="refs/heads/other"),dict(env,GITHUB_RUN_ATTEMPT="2"),dict(env,GITHUB_EVENT_NAME="issues"),dict(env,GITHUB_EVENT_NAME="workflow_dispatch",GITHUB_ACTOR_ID="0")):
            with self.assertRaises(ValueError):p.event_gate(bad,event)
        with self.assertRaises(ValueError):p.event_gate(env,{"repository":{**event["repository"],"private":True}})
        with self.assertRaises(ValueError):a.scheduler.poll_event_gate(env,event)
    def test_named_slots_release_only_and_duplicate_cooldown(self):
        with TemporaryDirectory() as temporary:
            root=Path(temporary);state=root/"state.json";output=root/"output.json";decision=root/"decision.json";event_path=root/"event.json"
            state.write_text(json.dumps(p.empty()))
            repo={"id":p.REPO_ID,"full_name":p.REPO,"private":False,"default_branch":"main"}
            env={"GITHUB_REPOSITORY":p.REPO,"GITHUB_REF":"refs/heads/main","GITHUB_RUN_ATTEMPT":"1","GITHUB_EVENT_NAME":"schedule","GITHUB_EVENT_PATH":str(event_path),"NOTICE_PUBLIC_SHAR_POLL_ARMED":"true"}
            args=["--state",str(state),"--output",str(output),"--decision",str(decision)]
            am=dt.datetime(2026,12,30,22,30,tzinfo=a.UTC)
            pm=dt.datetime(2026,12,31,11,30,tzinfo=a.UTC)
            calls=[];actual_poll=p.poll
            def run(at,cron,expected=0,robots=404,dispatch=None):
                e={"repository":repo,"schedule":cron}
                current=env
                if dispatch is not None:
                    e["inputs"]=dispatch;current={**env,"GITHUB_EVENT_NAME":"workflow_dispatch","GITHUB_ACTOR_ID":p.OWNER_ID}
                event_path.write_text(json.dumps(e))
                with patch.object(p,"poll",side_effect=lambda doc,source,now:actual_poll(doc,source,now,transport(html(),robots=robots,calls=calls))):
                    with redirect_stdout(io.StringIO()):self.assertEqual(p.main(args,current,lambda:at),expected)
                if expected==p.POLL_SKIPPED:
                    self.assertFalse(output.exists());self.assertFalse(decision.exists());return None
                if output.exists():
                    state.write_bytes(output.read_bytes());output.unlink()
                result=json.loads(decision.read_text());decision.unlink();return result
            self.assertEqual(slots.key_at(am),"2026-12-31:am")
            self.assertEqual(slots.key_at(pm),"2026-12-31:pm")
            self.assertEqual(run(am,"30 22 * * *"),{"action":"collect","slot":"2026-12-31:am","release":False})
            self.assertEqual(len(calls),2)
            first=state.read_bytes()
            self.assertEqual(json.loads(first)["health"]["last_collection_slot"],"2026-12-31:am")
            run(am+dt.timedelta(minutes=20),"30 22 * * *",p.POLL_SKIPPED)
            run(am+dt.timedelta(minutes=30),"30 23 * * *",p.POLL_SKIPPED)
            run(am+dt.timedelta(minutes=50),"30 22 * * *",p.POLL_SKIPPED,dispatch={"phase":"am-collect","date":"2026-12-31"})
            self.assertEqual(state.read_bytes(),first);self.assertEqual(len(calls),2)
            self.assertEqual(run(am+dt.timedelta(hours=1),"30 23 * * *"),{"action":"release","slot":"2026-12-31:am","release":True})
            self.assertEqual(state.read_bytes(),first);self.assertEqual(len(calls),2)
            run(pm,"30 22 * * *",p.POLL_SKIPPED) # stale AM schedule cannot become PM
            run(pm,"30 11 * * *",p.POLL_SKIPPED,dispatch={"phase":"pm-collect","date":"2026-12-30"})
            self.assertEqual(run(pm,"30 11 * * *"),{"action":"collect","slot":"2026-12-31:pm","release":True})
            self.assertEqual(len(calls),4)
            second=state.read_bytes()
            run(pm+dt.timedelta(minutes=40),"30 11 * * *",p.POLL_SKIPPED)
            run(pm+dt.timedelta(hours=8),"30 11 * * *",p.POLL_SKIPPED)
            self.assertEqual(state.read_bytes(),second);self.assertEqual(len(calls),4)
            self.assertEqual(run(pm+dt.timedelta(minutes=30),"30 11 * * *",dispatch={"phase":"pm-release","date":"2026-12-31"}),{"action":"release","slot":"2026-12-31:pm","release":True})
            self.assertEqual(len(calls),4)
            # A fresh next slot may record a source failure; that consumes the
            # named collection and cannot turn into a release or second fetch.
            later=am+dt.timedelta(days=1)
            self.assertEqual(run(later,"30 22 * * *",robots=403)["release"],False)
            self.assertEqual(json.loads(state.read_text())["health"]["status"],"blocked_or_failed")
            failed=state.read_bytes()
            run(later+dt.timedelta(hours=1),"30 23 * * *",p.POLL_SKIPPED)
            run(later+dt.timedelta(hours=3),"30 22 * * *",p.POLL_SKIPPED)
            self.assertEqual(state.read_bytes(),failed);self.assertEqual(len(calls),5)
    def test_late_native_collection_and_named_recovery(self):
        local=dt.datetime(2026,12,30,22,30,tzinfo=a.UTC)
        env={"GITHUB_EVENT_NAME":"schedule"}
        self.assertEqual(slots.route(env,{"schedule":"30 22 * * *"},local+dt.timedelta(hours=2),{}),("2026-12-31:am","am-collect"))
        self.assertIsNone(slots.route(env,{"schedule":"30 23 * * *"},local+dt.timedelta(hours=14),{}))
        self.assertEqual(slots.key_at(dt.datetime(2026,12,31,21,0,tzinfo=a.UTC)),"2026-12-31:pm")
        self.assertFalse(slots.valid_key("2026-02-30:am"))
        env={"GITHUB_EVENT_NAME":"workflow_dispatch"}
        self.assertEqual(slots.route(env,{"inputs":{"phase":"am-collect","date":"2026-12-31"}},local+dt.timedelta(minutes=15),{}),("2026-12-31:am","am-collect"))
        self.assertIsNone(slots.route(env,{"inputs":{"phase":"am-collect","date":"2026-12-30"}},local+dt.timedelta(minutes=15),{}))
        workflow=(a.ROOT/".github/workflows/public-shar-review.yml").read_text()
        for cron in slots.CRONS:self.assertIn(cron,workflow)
        self.assertNotIn("17 * * * *",workflow)
        self.assertIn('steps.public_poll.outputs.release_slot !=',workflow)
        self.assertIn('if [ "$code" = 75 ]; then',workflow)
    def test_closed_ignored_open_retained_and_revised(self):
        later=NOW+dt.timedelta(days=2)
        zero,status=p.poll(p.empty(),approved(),later,transport(html(closed=True)))
        self.assertEqual(status,"ok");self.assertEqual(zero["candidate"]["records"],[]);self.assertEqual(zero["health"]["last_observation"],"historical_closed_ignored")
        self.assertNotIn("etag",zero["health"]);self.assertNotIn("test-etag",str(zero))
        one,status=p.poll(p.empty(),approved(),NOW,transport(html()))
        self.assertEqual(status,"ok");self.assertEqual(len(one["candidate"]["records"]),1)
        again,status=p.poll(one,approved(),NOW+dt.timedelta(minutes=60),transport(html()))
        self.assertEqual(again["candidate"],one["candidate"])
        before,status=p.poll(again,approved(),NOW+dt.timedelta(minutes=119),lambda *args:self.fail("backoff not enforced"))
        self.assertEqual(status,"backoff");self.assertEqual(before,again)
        two,status=p.poll(again,approved(),later,transport(html(closed=True)))
        record=two["candidate"]["records"][0];self.assertEqual(record["revision"],2);self.assertEqual(record["notice"]["timing"],"closed")
        same,status=p.poll(two,approved(),later+dt.timedelta(minutes=60),transport(html(closed=True)))
        self.assertEqual(same["candidate"],two["candidate"])
        changed,status=p.poll(same,approved(),later+dt.timedelta(minutes=120),transport(html(closed=True,end="30-12-2026")))
        self.assertEqual(changed["candidate"],two["candidate"]);self.assertEqual(changed["health"]["last_observation"],"unconfirmed_revision_held")
        new_closed,status=p.poll(changed,approved(),later+dt.timedelta(minutes=180),transport(html(closed=True,serial="10")))
        self.assertEqual(new_closed["candidate"],two["candidate"])
        self.assertEqual(new_closed["health"]["last_observation"],"historical_closed_ignored")
        held,status=p.poll(new_closed,approved(),later+dt.timedelta(minutes=240),transport(b"",robots=403))
        self.assertEqual(status,"blocked_or_failed");self.assertEqual(held["candidate"],two["candidate"])
    def test_observation_moves_without_republishing_old_candidate(self):
        one,_=p.poll(p.empty(),approved(),NOW,transport(html()))
        a_record=one["candidate"]["records"][0]
        self.assertEqual(one["health"]["last_observed_id"],a_record["notice"]["id"]);self.assertEqual(one["health"]["last_observed_digest"],a_record["factDigest"])
        other_closed,_=p.poll(one,approved(),NOW+dt.timedelta(minutes=60),transport(html(closed=True,serial="10",end="30-12-2026")))
        self.assertEqual(other_closed["candidate"],one["candidate"]);self.assertNotEqual(other_closed["health"]["last_observed_id"],a_record["notice"]["id"]);self.assertNotIn("last_observed_digest",other_closed["health"])
        new_open,_=p.poll(other_closed,approved(),NOW+dt.timedelta(minutes=120),transport(html(serial="11")))
        self.assertEqual(len(new_open["candidate"]["records"]),2);self.assertNotEqual(new_open["health"]["last_observed_id"],a_record["notice"]["id"])
        current=next(r for r in new_open["candidate"]["records"] if r["notice"]["id"]==new_open["health"]["last_observed_id"])
        self.assertEqual(current["factDigest"],new_open["health"]["last_observed_digest"])
    def test_public_state_rejects_extra_fields_and_expired_approval(self):
        for bad in ({**p.empty(),"owner_queue":{}},{**p.empty(),"health":{"status":"ok","etag":"opaque"}},{**p.empty(),"health":{"status":"ok","failures":True}}):
            with self.assertRaises(ValueError):p.import_state(bad)
        with self.assertRaises(ValueError):p.poll(p.empty(),approved(),NOW+dt.timedelta(days=31),lambda *args:self.fail("expired fetch"))
if __name__=="__main__":unittest.main()
