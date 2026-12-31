"""Isolated UPPSC public recruitment-table diagnostic. No publishing or private API."""
from __future__ import annotations
import hashlib
import json
import re
import sys
from datetime import datetime
from html.parser import HTMLParser
from urllib.error import HTTPError
from urllib.request import Request, build_opener, HTTPRedirectHandler

BOARD = "https://uppsc.up.nic.in/CandidatePages/Notifications.aspx"
ROBOTS = "https://uppsc.up.nic.in/robots.txt"
COPYRIGHT = "https://uppsc.up.nic.in/FooterPages/CopyrightPolicy.aspx"
LINKS = "https://uppsc.up.nic.in/FooterPages/hlp.aspx"
TABLE_ID = "ctl00_MainContent_GridView1"
MAX_BYTES = 2 * 1024 * 1024
MAX_ROWS = 20
HEADER = ["Mode of Recruitment", "Examination Name", "", "Advt. Number Date",
          "Application Filling Start Date", "Application Filling Last Date",
          "Fee Deposition Last Date", "Last Date of Fee Reconciliation",
          "Modification Start Date Last Date", "", "", ""]

def normalized(text):
    return " ".join(text.split())

def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, ensure_ascii=False,
                                     separators=(",", ":")).encode()).hexdigest()

class PublicTable(HTMLParser):
    """Read only the reviewed table; never follow links, forms or postbacks."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.found = 0
        self.active = False
        self.row = None
        self.cell = None
        self.rows = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "table":
            if self.active:
                raise ValueError("Nested table unexpected")
            if attrs.get("id") == TABLE_ID:
                self.found += 1
                self.active = True
            return
        if not self.active:
            return
        if tag == "tr":
            if self.row is not None:
                raise ValueError("Nested row")
            self.row = []
        elif tag in ("td", "th"):
            if self.row is None or self.cell is not None:
                raise ValueError("Malformed table cell")
            self.cell = {"kind": tag, "text": [], "links": []}
        elif tag == "a" and self.cell is not None:
            self.cell["links"].append(attrs.get("href", ""))
        elif self.cell is not None and tag in ("br", "p", "div", "span"):
            self.cell["text"].append(" ")

    def handle_endtag(self, tag):
        if not self.active:
            return
        if tag in ("td", "th"):
            if self.cell is None or self.cell["kind"] != tag:
                raise ValueError("Malformed table close")
            self.row.append((tag, normalized(" ".join(self.cell["text"])), tuple(self.cell["links"])))
            self.cell = None
        elif tag == "tr":
            if self.row is None or self.cell is not None:
                raise ValueError("Malformed row close")
            self.rows.append(self.row)
            if len(self.rows) > MAX_ROWS + 1:
                raise ValueError("Table row limit")
            self.row = None
        elif tag == "table":
            if self.row is not None or self.cell is not None:
                raise ValueError("Malformed table close")
            self.active = False

    def handle_data(self, data):
        if self.active and self.cell is not None:
            self.cell["text"].append(data)

def date(raw):
    if not re.fullmatch(r"\d{2}/\d{2}/20\d{2}", raw):
        raise ValueError("Invalid source date")
    return datetime.strptime(raw, "%d/%m/%Y").date().isoformat()

def parse_board(body):
    if not isinstance(body, bytes) or not body or len(body) > MAX_BYTES:
        raise ValueError("Invalid bounded HTML")
    parser = PublicTable()
    parser.feed(body.decode("utf-8", errors="strict"))
    parser.close()
    if parser.found != 1 or parser.active or not parser.rows:
        raise ValueError("Expected exactly one complete public table")
    head = parser.rows[0]
    if [x[1] for x in head] != HEADER or any(x[0] != "th" for x in head):
        raise ValueError("UPPSC table header changed")
    rows = []
    for cells in parser.rows[1:]:
        if len(cells) != len(HEADER) or any(c[0] != "td" for c in cells):
            raise ValueError("UPPSC table row changed")
        vals = [c[1] for c in cells]
        # First independently reviewed aggregate class only; never process
        # personal details, candidate scores, interview/deputation lists, etc.
        if vals[0] != "Examination" or vals[1] != "U. P. Judicial Service Civil Judge (Junior Division) Examination":
            continue
        adv = re.fullmatch(r"(A-\d{1,3}/E-\d{1,3}/20\d{2})\s*,\s*(\d{2}/\d{2}/20\d{2})", vals[3])
        if not adv or vals[2] != "" or vals[10] != "View Advertisement":
            raise ValueError("Invalid reviewed job-reference schema")
        # The advertisement viewer directly redirects home without a session.
        # Its row-bound ID is validated, not visited or served as a deep PDF.
        if len(cells[10][2]) != 1 or not re.fullmatch(r"\.\./OuterPages/View_Advertisement\.aspx\?ID=\d{1,7}&flag=E", cells[10][2][0]):
            raise ValueError("Advertisement control changed")
        mod = vals[8].split()
        if len(mod) != 2:
            raise ValueError("Modification dates changed")
        dates = list(map(date, [adv[2], vals[4], vals[5], vals[6], vals[7], *mod]))
        published, start, closing, fee, reconciliation, modification_start, modification_end = dates
        if not (published <= start <= closing <= reconciliation and start <= fee <= reconciliation and modification_start <= modification_end):
            raise ValueError("Conflicting public table dates")
        facts = {
            "source": "uppsc", "agency": "Uttar Pradesh Public Service Commission",
            "kind": "recruitment", "exam": "Judicial Service Civil Judge (Junior Division)",
            "reference": adv[1], "sourceUrl": BOARD,
            "sourceLocator": "Public advertisement table row " + adv[1],
            "advertisementDate": published, "applicationStartDate": start,
            "applicationCloseDate": closing, "feeDepositionCloseDate": fee,
            "feeReconciliationCloseDate": reconciliation,
            "modificationStartDate": modification_start, "modificationEndDate": modification_end,
        }
        rows.append({"id": digest(["uppsc", adv[1]]), "fingerprint": digest(facts), **facts})
    if len({r["id"] for r in rows}) != len(rows):
        raise ValueError("Duplicate advertisement reference")
    return {"inspected": len(parser.rows) - 1, "records": rows}

def compare(previous, snapshot):
    if not isinstance(previous,list) or not isinstance(snapshot,dict):
        raise ValueError("Invalid prior state")
    state={}
    for item in previous:
        if set(item) != {"id","fingerprint"} or item["id"] in state or any(not isinstance(item[key],str) or not re.fullmatch(r"[a-f0-9]{64}",item[key]) for key in item):
            raise ValueError("Invalid prior digest")
        state[item["id"]]=item["fingerprint"]
    changes=[]
    for item in snapshot["records"]:
        if state.get(item["id"]) != item["fingerprint"]:
            changes.append({"action":"changed" if item["id"] in state else "new", "record":item})
        state[item["id"]]=item["fingerprint"]
    return {"count":len(snapshot["records"]), "changes":changes,
            "state":[{"id":k,"fingerprint":state[k]} for k in sorted(state)]}

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

def fetch(url, opener):
    if url not in (BOARD, ROBOTS, COPYRIGHT, LINKS):
        raise ValueError("Unapproved request")
    request = Request(url, headers={"User-Agent":"SarkarPeSourceReview/1.0 (+https://sarkarpe.com/contact/)"})
    try:
        response = opener.open(request, timeout=25)
    except HTTPError as exc:
        if url == ROBOTS and exc.code == 404:
            return 404, b""
        raise ValueError("Public source HTTP unavailable") from None
    with response:
        if response.status != 200 or response.geturl() != url or response.headers.get_content_type() != "text/html":
            raise ValueError("Unexpected public response")
        body = response.read(MAX_BYTES+1)
        if len(body) > MAX_BYTES:
            raise ValueError("Source size exceeded")
        return response.status, body

class VisibleText(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts=[]
        self.skip=0
    def handle_starttag(self, tag, attrs):
        if tag in ("script","style"): self.skip+=1
    def handle_endtag(self, tag):
        if tag in ("script","style"): self.skip=max(0,self.skip-1)
    def handle_data(self, data):
        if not self.skip: self.parts.append(data)

def visible(body):
    parser=VisibleText()
    parser.feed(body.decode("utf-8",errors="strict"))
    return normalized(" ".join(parser.parts)).lower()

def validate_policies(copyright_body, links_body):
    c,l=visible(copyright_body),visible(links_body)
    if not all(x in c for x in ("material featured on this site may be reproduced free of charge",
                                "source must be prominently acknowledged","copyright of a third party")):
        raise ValueError("Copyright policy evidence changed")
    if not all(x in l for x in ("no prior permission is required","do not permit our pages to be loaded into frames")):
        raise ValueError("Hyperlink policy evidence changed")
    if re.search(r"(?:automated|scraping|robots).{0,40}(?:prohibited|forbidden)",c+" "+l):
        raise ValueError("Access policy needs review")

class ProbeFailure(Exception):
    """Sanitized diagnostic stage only, no response body or network metadata."""

def run_probe():
    stage="robots-fetch"
    try:
        opener=build_opener(NoRedirect())
        robots,_=fetch(ROBOTS,opener)
        stage="robots-status"
        if robots != 404:
            raise ValueError("Robots status changed; stop for review")
        stage="copyright-fetch"
        cs,c=fetch(COPYRIGHT,opener)
        stage="link-policy-fetch"
        ls,l=fetch(LINKS,opener)
        stage="policy-markers"
        validate_policies(c,l)
        stage="board-fetch"
        bs,b=fetch(BOARD,opener)
        stage="table-parse"
        snap=parse_board(b)
        stage="compare"
        first=compare([],snap)
        repeat=compare(first["state"],snap)
        return {"boardStatus":bs,"robotsStatus":robots,"copyrightStatus":cs,"linkPolicyStatus":ls,
                "inspected":snap["inspected"],"repeatNewOrChanged":len(repeat["changes"]),**first}
    except Exception:
        raise ProbeFailure("UPPSC probe stage="+stage) from None

if __name__=="__main__":
    if sys.argv[1:] != ["--read-only"]:
        raise SystemExit("Use --read-only for isolated diagnostics")
    try:
        print(json.dumps(run_probe(),ensure_ascii=False))
    except Exception:
        raise SystemExit("UPPSC read-only proof unavailable or changed; no publication or stored state.") from None
