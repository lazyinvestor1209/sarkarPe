import datetime as dt, unittest
from ingestion import public_shar as p, auto_notices as a, shar_html as s
from ingestion.test_shar_html import NOW,spec,html,transport
def approved():return {**spec(),"publicSafeReviewed":True}
class PublicSHARTests(unittest.TestCase):
    def test_disabled_and_private_gate_still_separate(self):
        for review in (False,None):
            with self.assertRaises(ValueError):p.poll(p.empty(),{**approved(),"publicSafeReviewed":review},NOW,lambda *args:self.fail("unexpected fetch"))
        env={"GITHUB_REPOSITORY":p.REPO,"GITHUB_REF":"refs/heads/main","GITHUB_RUN_ATTEMPT":"1","GITHUB_EVENT_NAME":"schedule"}
        event={"repository":{"id":p.REPO_ID,"full_name":p.REPO,"private":False,"default_branch":"main"}}
        p.event_gate(env,event)
        for bad in (dict(env,GITHUB_REF="refs/heads/other"),dict(env,GITHUB_RUN_ATTEMPT="2"),dict(env,GITHUB_EVENT_NAME="issues"),dict(env,GITHUB_EVENT_NAME="workflow_dispatch",GITHUB_ACTOR_ID="0")):
            with self.assertRaises(ValueError):p.event_gate(bad,event)
        with self.assertRaises(ValueError):p.event_gate(env,{"repository":{**event["repository"],"private":True}})
        with self.assertRaises(ValueError):a.scheduler.poll_event_gate(env,event)
    def test_closed_ignored_open_retained_and_revised(self):
        later=NOW+dt.timedelta(days=2)
        zero,status=p.poll(p.empty(),approved(),later,transport(html(closed=True)))
        self.assertEqual(status,"ok");self.assertEqual(zero["candidate"]["records"],[]);self.assertEqual(zero["health"]["last_observation"],"historical_closed_ignored")
        self.assertNotIn("etag",zero["health"]);self.assertNotIn("test-etag",str(zero))
        one,status=p.poll(p.empty(),approved(),NOW,transport(html()))
        self.assertEqual(status,"ok");self.assertEqual(len(one["candidate"]["records"]),1)
        again,status=p.poll(one,approved(),NOW+dt.timedelta(minutes=30),transport(html()))
        self.assertEqual(again["candidate"],one["candidate"])
        before,status=p.poll(again,approved(),NOW+dt.timedelta(minutes=59),lambda *args:self.fail("backoff not enforced"))
        self.assertEqual(status,"backoff");self.assertEqual(before,again)
        two,status=p.poll(again,approved(),later,transport(html(closed=True)))
        record=two["candidate"]["records"][0];self.assertEqual(record["revision"],2);self.assertEqual(record["notice"]["timing"],"closed")
        same,status=p.poll(two,approved(),later+dt.timedelta(minutes=30),transport(html(closed=True)))
        self.assertEqual(same["candidate"],two["candidate"])
        changed,status=p.poll(same,approved(),later+dt.timedelta(minutes=60),transport(html(closed=True,end="30-12-2026")))
        self.assertEqual(changed["candidate"],two["candidate"]);self.assertEqual(changed["health"]["last_observation"],"unconfirmed_revision_held")
        new_closed,status=p.poll(changed,approved(),later+dt.timedelta(minutes=90),transport(html(closed=True,serial="10")))
        self.assertEqual(new_closed["candidate"],two["candidate"])
        self.assertEqual(new_closed["health"]["last_observation"],"historical_closed_ignored")
        held,status=p.poll(new_closed,approved(),later+dt.timedelta(minutes=120),transport(b"",robots=403))
        self.assertEqual(status,"blocked_or_failed");self.assertEqual(held["candidate"],two["candidate"])
    def test_public_state_rejects_extra_fields_and_expired_approval(self):
        for bad in ({**p.empty(),"owner_queue":{}},{**p.empty(),"health":{"status":"ok","etag":"opaque"}},{**p.empty(),"health":{"status":"ok","failures":True}}):
            with self.assertRaises(ValueError):p.import_state(bad)
        with self.assertRaises(ValueError):p.poll(p.empty(),approved(),NOW+dt.timedelta(days=31),lambda *args:self.fail("expired fetch"))
if __name__=="__main__":unittest.main()
