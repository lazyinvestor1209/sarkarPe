import datetime as dt, unittest, json, io
from pathlib import Path
from tempfile import TemporaryDirectory
from contextlib import redirect_stdout
from unittest.mock import patch
from ingestion import public_shar as p, auto_notices as a, shar_html as s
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
        event={"schedule":p.PUBLIC_CRON,"repository":{"id":p.REPO_ID,"full_name":p.REPO,"private":False,"default_branch":"main"}}
        p.event_gate(env,event)
        p.event_gate(dict(env,GITHUB_EVENT_NAME='workflow_dispatch',GITHUB_ACTOR_ID=p.OWNER_ID),{"repository":event["repository"]})
        for stale in ("17,47 * * * *","47 * * * *",None):
            with self.assertRaises(ValueError):p.event_gate(env,{**event,"schedule":stale})
        self.assertEqual(p.PUBLIC_INTERVAL,60)
        for bad in (dict(env,GITHUB_REF="refs/heads/other"),dict(env,GITHUB_RUN_ATTEMPT="2"),dict(env,GITHUB_EVENT_NAME="issues"),dict(env,GITHUB_EVENT_NAME="workflow_dispatch",GITHUB_ACTOR_ID="0")):
            with self.assertRaises(ValueError):p.event_gate(bad,event)
        with self.assertRaises(ValueError):p.event_gate(env,{"repository":{**event["repository"],"private":True}})
        with self.assertRaises(ValueError):a.scheduler.poll_event_gate(env,event)
    def test_cli_outside_window_is_safe_skip_and_does_not_fetch_or_write(self):
        with TemporaryDirectory() as temporary:
            root=Path(temporary);state=root/"state.json";output=root/"output.json";event_path=root/"event.json"
            state.write_text(json.dumps(p.empty()))
            event={"schedule":p.PUBLIC_CRON,"repository":{"id":p.REPO_ID,"full_name":p.REPO,"private":False,"default_branch":"main"}}
            event_path.write_text(json.dumps(event))
            env={"GITHUB_REPOSITORY":p.REPO,"GITHUB_REF":"refs/heads/main","GITHUB_RUN_ATTEMPT":"1","GITHUB_EVENT_NAME":"workflow_dispatch","GITHUB_ACTOR_ID":p.OWNER_ID,"GITHUB_EVENT_PATH":str(event_path),"NOTICE_PUBLIC_SHAR_POLL_ARMED":"true"}
            arguments=["--state",str(state),"--output",str(output)]
            before=state.read_bytes()
            with patch.object(p,"poll",side_effect=AssertionError("must not contact source")):
                for minute in (0,10,16,55,59):
                    stream=io.StringIO()
                    with redirect_stdout(stream):
                        result=p.main(arguments,env,lambda:NOW.replace(minute=minute))
                    self.assertEqual(result,p.OUTSIDE_WINDOW)
                    self.assertIn("outside allowed hourly UTC minute 17",stream.getvalue())
                    self.assertFalse(output.exists())
                    self.assertEqual(state.read_bytes(),before)
                with self.assertRaisesRegex(SystemExit,"stage=event"):
                    p.main(arguments,{**env,"GITHUB_ACTOR_ID":"0"},lambda:NOW.replace(minute=10))
                with self.assertRaisesRegex(SystemExit,"stage=configuration"):
                    p.main(arguments,{**env,"NOTICE_PUBLIC_SHAR_POLL_ARMED":"false"},lambda:NOW.replace(minute=10))
            # Both boundaries still perform the real guarded poll entry path.
            for minute in (17,54):
                with patch.object(p,"poll",return_value=(p.empty(),"ok")) as mocked:
                    with redirect_stdout(io.StringIO()):
                        self.assertEqual(p.main(arguments,env,lambda:NOW.replace(minute=minute)),0)
                    mocked.assert_called_once()
                    self.assertEqual(json.loads(output.read_text()),p.empty())
                    output.unlink()
            with patch.object(p,"poll",side_effect=ValueError("raw-body-with-secret")):
                with self.assertRaisesRegex(SystemExit,"^Public SHAR poll blocked; stage=source; source or state unverified$"):
                    p.main(arguments,env,lambda:NOW.replace(minute=17))
                self.assertFalse(output.exists())
            workflow=(a.ROOT/".github/workflows/public-shar-review.yml").read_text()
            self.assertIn('if [ "$code" = 75 ]; then',workflow)
            self.assertIn('test ! -e "$RUNNER_TEMP/new-shar-state.json"',workflow)
            self.assertIn('echo "completed=false" >> "$GITHUB_OUTPUT"',workflow)
            self.assertIn("if: steps.public_poll.outputs.completed == 'true' && vars.NOTICE_PUBLIC_SHAR_RELEASE_ARMED == 'true'",workflow)
    def test_delayed_native_schedule_polls_when_due_and_skips_durable_cooldown(self):
        # Replay the real CLI event path with a synthetic transport; never hit
        # an official site or publication hook in CI.
        with TemporaryDirectory() as temporary:
            root=Path(temporary);state=root/"state.json";output=root/"output.json";event_path=root/"event.json"
            state.write_text(json.dumps(p.empty()))
            event={"schedule":p.PUBLIC_CRON,"repository":{"id":p.REPO_ID,"full_name":p.REPO,"private":False,"default_branch":"main"}}
            event_path.write_text(json.dumps(event))
            env={"GITHUB_REPOSITORY":p.REPO,"GITHUB_REF":"refs/heads/main","GITHUB_RUN_ATTEMPT":"1","GITHUB_EVENT_NAME":"schedule","GITHUB_EVENT_PATH":str(event_path),"NOTICE_PUBLIC_SHAR_POLL_ARMED":"true","NOTICE_PUBLIC_SHAR_RELEASE_ARMED":"true"}
            arguments=["--state",str(state),"--output",str(output)]
            delayed=(NOW+dt.timedelta(days=1)).replace(hour=1,minute=2)
            calls=[]
            actual_poll=p.poll
            def run(at,robots=404,expected=0):
                with patch.object(p,"poll",side_effect=lambda doc,source,now:actual_poll(doc,source,now,transport(html(),robots=robots,calls=calls))):
                    stream=io.StringIO()
                    with redirect_stdout(stream):
                        self.assertEqual(p.main(arguments,env,lambda:at),expected)
                    if expected==p.POLL_SKIPPED:
                        self.assertIn("durable source cooldown",stream.getvalue())
                        self.assertFalse(output.exists())
                    else:
                        state.write_bytes(output.read_bytes());output.unlink()
                return json.loads(state.read_text())
            first=run(delayed)
            self.assertEqual(first["health"]["status"],"ok")
            self.assertEqual(len(calls),2)
            self.assertEqual(len(first["candidate"]["records"]),1)
            prior=state.read_bytes()
            for offset in (15,30,59):
                self.assertEqual(run(delayed+dt.timedelta(minutes=offset),expected=p.POLL_SKIPPED),first)
                self.assertEqual(state.read_bytes(),prior)
                self.assertEqual(len(calls),2)
            # One full hour later, still outside the nominal minute window.
            second=run(delayed+dt.timedelta(hours=1))
            self.assertEqual(len(calls),4)
            self.assertEqual(second["candidate"],first["candidate"])
            # Failure backoff survives a new delayed invocation and cannot
            # turn an earlier observation into a fresh release authorization.
            failed=run(delayed+dt.timedelta(hours=2),robots=403)
            self.assertEqual(failed["health"]["status"],"blocked_or_failed")
            self.assertEqual(failed["candidate"],first["candidate"])
            self.assertEqual(len(calls),5)
            self.assertEqual(run(delayed+dt.timedelta(hours=3),expected=p.POLL_SKIPPED),failed)
            self.assertEqual(len(calls),5)
            self.assertEqual(run(delayed+dt.timedelta(hours=4))["health"]["status"],"ok")
            self.assertEqual(len(calls),7)
            with patch.object(p,"poll",side_effect=AssertionError("must not contact source")):
                for bad in (dict(env,GITHUB_RUN_ATTEMPT="2"),dict(env,NOTICE_PUBLIC_SHAR_POLL_ARMED="false")):
                    with self.assertRaises(SystemExit):
                        p.main(arguments,bad,lambda:delayed)
                event_path.write_text(json.dumps({**event,"schedule":"47 * * * *"}))
                with self.assertRaisesRegex(SystemExit,"stage=event"):
                    p.main(arguments,env,lambda:delayed)
            self.assertFalse(output.exists())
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
