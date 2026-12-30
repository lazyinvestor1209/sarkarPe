import json, subprocess, tempfile, unittest
from pathlib import Path
from ingestion import bootstrap_public_shar as b, public_shar as p, auto_notices as a

class BootstrapTests(unittest.TestCase):
    def test_owner_dispatch_only_and_unarmed(self):
        env={"GITHUB_ACTIONS":"true","GITHUB_EVENT_NAME":"workflow_dispatch","GITHUB_REPOSITORY":p.REPO,"GITHUB_REF":"refs/heads/main","GITHUB_RUN_ATTEMPT":"1","GITHUB_ACTOR_ID":p.OWNER_ID}
        event={"repository":{"id":p.REPO_ID,"full_name":p.REPO,"private":False,"default_branch":"main"},"inputs":{"confirm":b.CONFIRM}}
        b.gate(env,event)
        for change in ({"GITHUB_ACTOR_ID":"0"},{"GITHUB_EVENT_NAME":"schedule"},{"GITHUB_RUN_ATTEMPT":"2"},{"GITHUB_REF":"refs/heads/feature"},{"NOTICE_PUBLIC_SHAR_POLL_ARMED":"true"},{"NOTICE_PUBLIC_SHAR_RELEASE_ARMED":"true"},{"NOTICE_PUBLIC_SHAR_POLL_ARMED":"TRUE"}):
            with self.assertRaises(ValueError):b.gate({**env,**change},event)
        with self.assertRaises(ValueError):b.gate(env,{**event,"inputs":{"confirm":"yes"}})
        with self.assertRaises(ValueError):b.gate(env,{**event,"repository":{**event["repository"],"private":True}})
    def fixture(self,tmp,changed=False):
        repo=Path(tmp)/"repo";repo.mkdir();remote=Path(tmp)/"bare";remote.mkdir()
        def git(path,*args):return subprocess.run(["git","-C",str(path),*args],capture_output=True,check=True,text=True).stdout.strip()
        git(repo,"init","-b","main");git(repo,"config","user.name","Synthetic fixture");git(repo,"config","user.email","fixture@example.invalid")
        git(remote,"init","--bare");git(repo,"remote","add","origin",str(remote))
        for name in b.SEEDS:
            path=repo/b.PREFIX/name;path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes((a.ROOT/b.PREFIX/name).read_bytes())
        if changed:(repo/b.PREFIX/"release.json").write_text('{"modified":"not reviewed"}')
        (repo/"unrelated.txt").write_text("Synthetic unrelated file, must not enter public ref")
        git(repo,"add",".");git(repo,"commit","-m","synthetic main");git(repo,"push","origin","main")
        return repo,remote,git
    def test_true_orphan_exact_tree_and_no_overwrite(self):
        with tempfile.TemporaryDirectory() as tmp:
            repo,remote,git=self.fixture(tmp)
            before=git(repo,"rev-parse","HEAD");sha=b.create_orphan(repo)
            self.assertEqual(git(remote,"rev-list","--parents","-n","1",b.REF),sha)
            self.assertEqual(git(remote,"ls-tree","--name-only",b.REF).splitlines(),sorted(b.SEEDS))
            for name in b.SEEDS:self.assertEqual(git(remote,"rev-parse",b.REF+":"+name),b.SEED_BLOBS[name])
            self.assertEqual(git(repo,"rev-parse","HEAD"),before)
            self.assertEqual(git(repo,"status","--porcelain"),"")
            with self.assertRaises(ValueError):b.create_orphan(repo)
            self.assertEqual(git(remote,"rev-parse",b.REF),sha)
            with self.assertRaises(ValueError):b.verify_production_remote(repo)
    def test_changed_blob_never_creates_ref(self):
        with tempfile.TemporaryDirectory() as tmp:
            repo,remote,git=self.fixture(tmp,True)
            with self.assertRaises(ValueError):b.create_orphan(repo)
            self.assertEqual(git(remote,"for-each-ref","--format=%(refname)",b.REF),"")
if __name__=="__main__":unittest.main()
