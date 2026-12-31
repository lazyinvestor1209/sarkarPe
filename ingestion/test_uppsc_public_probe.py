import unittest
from ingestion.uppsc_public_probe import BOARD, HEADER, parse_board, compare, validate_policies

def table(adv="A-6/E-1/2026", closing="02/01/2027", extra="", header=HEADER,
          viewer="../OuterPages/View_Advertisement.aspx?ID=406&amp;flag=E",
          name="U. P. Judicial Service Civil Judge (Junior Division) Examination"):
    # Constructed from exact public table's minimal row fields; no raw HTML retained.
    heads="".join("<th>"+s+"</th>" for s in header)
    vals=["Examination",name,"",adv+" , 20/11/2026","20/11/2026",closing,
          "02/01/2027","08/01/2027","20/11/2026<br>08/01/2027",
          "User Instructions",f'<a href="{viewer}">View Advertisement</a>',"Apply"]
    return ('<table id="ctl00_MainContent_GridView1"><tr>'+heads+"</tr><tr>"+
            "".join("<td>"+s+"</td>" for s in vals)+"</tr>"+extra+"</table>").encode()

class TestUPPSC(unittest.TestCase):
    def test_real_fixture_empty_and_repeat(self):
        snap=parse_board(table())
        self.assertEqual(snap["inspected"],1)
        first=compare([],snap)
        self.assertEqual(first["count"],1)
        r=first["changes"][0]["record"]
        self.assertEqual(r["sourceUrl"],BOARD)
        self.assertEqual(r["reference"],"A-6/E-1/2026")
        self.assertEqual(r["applicationStartDate"],"2026-11-20")
        self.assertEqual(r["applicationCloseDate"],"2027-01-02")
        self.assertEqual(r["feeDepositionCloseDate"],"2027-01-02")
        self.assertEqual(r["feeReconciliationCloseDate"],"2027-01-08")
        self.assertEqual(r["modificationEndDate"],"2027-01-08")
        self.assertEqual(compare(first["state"],snap)["changes"],[])
    def test_synthetic_revision_and_new_id(self):
        initial=compare([],parse_board(table()))
        revised=compare(initial["state"],parse_board(table(closing="03/01/2027")))
        self.assertEqual(revised["changes"][0]["action"],"changed")
        self.assertEqual(initial["changes"][0]["record"]["id"],revised["changes"][0]["record"]["id"])
        added=compare(revised["state"],parse_board(table(adv="A-7/E-1/2026")))
        self.assertEqual(added["changes"][0]["action"],"new")
        self.assertEqual(len(added["state"]),2)
    def test_unknown_and_unverified_links(self):
        self.assertEqual(parse_board(table(name="Candidate score and name list"))["records"],[])
        for viewer in ("https://example.invalid/private","javascript:__doPostBack()","../OuterPages/View_Advertisement.aspx?ID=406&amp;flag=private"):
            with self.assertRaises(ValueError):parse_board(table(viewer=viewer))
    def test_broken_schema_or_dates(self):
        for data in (b"<html>unavailable</html>",table(header=["Unexpected"]+HEADER[1:]),
                     table(closing="31/02/2027"),table(closing="01/01/2026")):
            with self.assertRaises(ValueError):parse_board(data)
    def test_permission_markers(self):
        copyright=b"<p>Material featured on this site may be reproduced free of charge. The source must be prominently acknowledged. Excludes copyright of a third party.</p>"
        links=b"<p>No prior permission is required. We do not permit our pages to be loaded into frames.</p>"
        validate_policies(copyright,links)
        with self.assertRaises(ValueError):validate_policies(b"unknown",links)
        with self.assertRaises(ValueError):validate_policies(copyright,b"unknown")
