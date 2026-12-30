"""The owner form and actual private issue intake share synthetic contract cases."""
import json, unittest
from pathlib import Path
from ingestion import notice_queue as q
FIXTURE=Path(__file__).resolve().parent.parent/"owner_admin/notice-contract-fixtures.json"
KEYS=("action","noticeId","kind","category","agency","officialReference","title","publishedDate","sourceUrl","summary","reviewConfirmation")
def issue_body(row):
    return "\n\n".join("### "+label+"\n\n"+row[key] for key,label in zip(KEYS,q.FIELDS))+"\n"
class Contract(unittest.TestCase):
    def test_valid_and_invalid_owner_form_cases(self):
        fixture=json.loads(FIXTURE.read_text())
        now=q.utcstamp(fixture["now"])
        for row in fixture["valid"]:
            with self.subTest(case=row["name"]):
                action,key,draft=q.validate_draft(q.parse_issue(issue_body(row["input"])),now)
                self.assertEqual((action,key),(row["input"]["action"],row["key"]))
        for row in fixture["invalid"]:
            with self.subTest(case=row["name"]):
                with self.assertRaises(ValueError):
                    q.validate_draft(q.parse_issue(issue_body(row["input"])),now)
if __name__=="__main__":unittest.main()
