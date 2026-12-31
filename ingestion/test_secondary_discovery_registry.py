import json
from pathlib import Path
import unittest

class SecondaryDiscoveryRegistryTest(unittest.TestCase):
    def test_only_exact_secondary_rss_is_approved_and_no_publication(self):
        registry = json.loads(Path(__file__).with_name("secondary-discovery-registry.json").read_text())
        self.assertEqual(registry["schemaVersion"], 1)
        self.assertEqual({item["agency"] for item in registry["officialVerificationPriorities"]}, {"Railway Recruitment Boards", "United India Insurance Company"})
        self.assertEqual(registry["officialVerificationPriorities"][0]["officialUrl"], "https://rrb.indianrailways.gov.in/")
        for item in registry["officialVerificationPriorities"]:
            self.assertIs(item["automationApproved"], False)
            self.assertIs(item["publicationApproved"], False)
        entries = registry["entries"]
        ids = {entry["id"] for entry in entries}
        self.assertEqual(ids, {"freejobalert-india", "sarkariresult-cm", "sarkariresult-com", "resultbharat", "adda247", "testbook", "careerpower", "jagran-josh", "careers360", "indian-express", "hindustan-times", "times-of-india", "himachaljobs", "gdelt", "newsmcp", "fairgazette"})
        self.assertEqual(len(ids), len(entries))
        fja=next(e for e in entries if e["id"]=="freejobalert-india")
        self.assertEqual(fja["url"],"https://www.freejobalert.com/feed/")
        self.assertEqual(fja["status"],"metadata-discovery-approved")
        self.assertEqual(fja["feedReview"]["policyMarkerSha256"],"239b1ffc5536b438f43a5aef408c66bc10cfbc46f9248df33a20cada5ba9fdd8")
        self.assertEqual(fja["feedReview"]["purpose"],"private-metadata-discovery-only")
        self.assertEqual(fja["feedReview"]["actualResponse"]["items"],100)
        for entry in entries:
            self.assertIs(entry["automationApproved"], entry["id"]=="freejobalert-india")
            self.assertIs(entry["publicationApproved"], False)
            self.assertEqual(entry["scope"], "official-source-discovery-only")
            self.assertIn(entry["status"], {"manual-link-only", "held", "restricted", "candidate-held", "metadata-discovery-approved"})
            self.assertTrue(entry["url"].startswith("https://"))
            self.assertTrue(entry["evidence"])
            self.assertTrue(entry["robotsObservation"])
            if entry["status"] in {"restricted", "candidate-held"}:
                self.assertTrue(entry["policyUrl"].startswith("https://"))

if __name__ == "__main__":
    unittest.main()
