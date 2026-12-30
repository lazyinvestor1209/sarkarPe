"""Reviewed-shape adapter for the single unauthenticated SDSC SHAR recruitment listing.

Only the advertisement reference, publication date, exact linked notice PDF,
explicit application badge and the three labeled date rows are collected.
No candidate portal, PDF, script, external link, contact block or free text is fetched.
"""
from html.parser import HTMLParser
from dataclasses import dataclass, field
import datetime as dt
import re

HOST="apps.shar.gov.in"
FEED="https://apps.shar.gov.in/Recruitment/main.jsp"
ROBOTS="https://apps.shar.gov.in/robots.txt"
POLICY="https://apps.shar.gov.in/Recruitment/copyright.jsp"
PREFIX="/Recruitment/css/images/"
ID="sdsc-shar-recruitment"
MODE="shar-html-v1"
AGENCY="Satish Dhawan Space Centre SHAR"
FIELDS=["title","agency","eligibility","howToApply","startDate","deadline","deadlineText"]
ELIGIBILITY="Post-specific eligibility is stated in the linked detailed advertisement; this public listing does not establish an individual applicant's eligibility."
LOCATORS={"title":"Recruitment main page: advertisement heading",
          "agency":"Recruitment main page: issuer heading",
          "eligibility":"Recruitment main page: detailed advertisement link",
          "howToApply":"Recruitment main page: advertisement and important dates table",
          "startDate":"Important dates: registration starts on",
          "deadline":"Important dates: registration closes on",
          "deadlineText":"Important dates: registration closes on"}
MAX_BYTES=128*1024
REF=re.compile(r"SDSC SHAR/RMT/([0-9]{2})/([0-9]{4})")
ROLE_TEXT=re.compile(r"Online applications are invited for the posts? of (.{1,500}) against Advertisement No\. (SDSC SHAR/RMT/[0-9]{2}/[0-9]{4}) dated ([0-9]{2}\.[0-9]{2}\.[0-9]{4})\.")
DATE_ROW=re.compile(r"([0-9]{2})-([0-9]{2})-([0-9]{4}) \(([0-9]{2}):([0-9]{2}) hrs\)")
SAFE_ROLE=re.compile(r"[A-Za-z0-9 ,.'()/&-]+")
# This check is additional fail-closed evidence. Arbitrary role prose is never emitted.
FORBIDDEN=re.compile(r"@|https?://|www\.|(?:\d[ -]?){8,}|\b(?:candidate|applicant|student|selected|shortlisted|roll|aadhaar|aadhar|passport|phone|mobile|email|registration number|application number)\b", re.I)
VOID={"area","base","br","col","embed","hr","img","input","link","meta","param","source","track","wbr"}

@dataclass
class Node:
    tag:str
    attrs:dict
    children:list=field(default_factory=list)

class MainParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root=None
        self.stack=[]
        self.count=0
    def handle_starttag(self,tag,items):
        if not self.stack:
            if tag!="main":return
            if self.root is not None:raise ValueError("multiple main sections")
            attrs=dict(items)
            if attrs.get("id")!="main":raise ValueError("unrecognized public listing")
            self.root=Node(tag,attrs);self.stack=[self.root];return
        if tag in {"script","style","iframe","form","input","object","embed"}:raise ValueError("interactive or unexpected main content")
        if len(self.stack)>24 or self.count>=1500 or len(dict(items))!=len(items):raise ValueError("HTML structural bound")
        self.count+=1
        node=Node(tag,dict(items));self.stack[-1].children.append(node)
        if tag not in VOID:self.stack.append(node)
    def handle_startendtag(self,tag,items):
        self.handle_starttag(tag,items)
        if tag not in VOID and self.stack and self.stack[-1].tag==tag:self.handle_endtag(tag)
    def handle_endtag(self,tag):
        if not self.stack:return
        if tag!=self.stack[-1].tag:raise ValueError("malformed public listing")
        self.stack.pop()
    def handle_data(self,data):
        if self.stack:self.stack[-1].children.append(data)

def nodes(root,tag=None):
    for c in root.children:
        if isinstance(c,Node):
            if tag is None or c.tag==tag:yield c
            yield from nodes(c,tag)

def txt(node):
    def collect(n):
        for c in n.children:
            if isinstance(c,str):yield c
            else:yield from collect(c)
    return " ".join("".join(collect(node)).split())

def exactly(seq):
    x=list(seq)
    if len(x)!=1:raise ValueError("missing or duplicate public fact")
    return x[0]

def day(value):
    return dt.datetime.strptime(value,"%d.%m.%Y").date()

def rowdate(value):
    m=DATE_ROW.fullmatch(value)
    if not m:raise ValueError("unverified date row")
    d,mn,y,h,mi=map(int,m.groups())
    when=dt.date(y,mn,d);time=dt.time(h,mi)
    return when,time.strftime("%H:%M")

def contract(spec):
    # Only one approved host/listing/schema. No arbitrary adapter target.
    if (spec.get("id"),spec.get("mode"),spec.get("host"),spec.get("feed"),spec.get("robots"),spec.get("policy"),spec.get("permissionEvidence"),spec.get("schemaEvidence"),spec.get("noticePathPrefix"),spec.get("robotsUnavailablePolicy"))!=(ID,MODE,HOST,FEED,ROBOTS,POLICY,POLICY,FEED,PREFIX,"verified-404-only"):
        raise ValueError("unreviewed SHAR source contract")
    if spec.get("allowedFieldsByKind")!={"job":FIELDS}:raise ValueError("unreviewed SHAR fact contract")
    if spec.get("pollIntervalMinutes")!=30:raise ValueError("unreviewed SHAR poll cadence")
    return spec

def parse(raw,spec,now):
    contract(spec)
    if len(raw)>MAX_BYTES or b"\x00" in raw:raise ValueError("HTML size limit")
    parser=MainParser();parser.feed(raw.decode("utf-8-sig","strict"));parser.close()
    if parser.stack or parser.root is None:raise ValueError("incomplete public listing")
    root=parser.root
    exactly(n for n in nodes(root,"h1") if txt(n)=="Online recruitment: advertisement, important dates and instructions")
    a=exactly(n for n in nodes(root,"section") if n.attrs.get("aria-labelledby")=="h-open")
    dates=exactly(n for n in nodes(root,"section") if n.attrs.get("aria-labelledby")=="h-dates")
    heading=txt(exactly(n for n in nodes(a,"h2") if n.attrs.get("id")=="h-open"))
    m=REF.fullmatch(heading.removeprefix("Advertisement No. "))
    if not heading.startswith("Advertisement No. ") or not m:raise ValueError("unverified advertisement heading")
    serial,year=m.groups();ref=m.group(0)
    para=txt(exactly(n for n in nodes(a,"p") if txt(n).startswith("Online applications are invited for the post")))
    detail=ROLE_TEXT.fullmatch(para)
    if not detail or detail.group(2)!=ref or not SAFE_ROLE.fullmatch(detail.group(1)) or FORBIDDEN.search(detail.group(1)):raise ValueError("unverified advertisement statement")
    published=day(detail.group(3));today=now.astimezone(dt.timezone(dt.timedelta(hours=5,minutes=30))).date()
    if published.year!=int(year) or published>today or published.year<2020:raise ValueError("unverified publication date")
    link=exactly(n for n in nodes(a,"a") if txt(n)=="View advertisement (PDF)")
    expected="css/images/Advt"+serial+"_"+year+".pdf"
    if link.attrs.get("href")!=expected:raise ValueError("unverified exact notice PDF link")
    source="https://"+HOST+"/Recruitment/"+expected
    badge=exactly(n for n in nodes(a,"span") if "rec-badge" in (n.attrs.get("class") or "").split())
    classes=set((badge.attrs.get("class") or "").split())
    status=txt(badge)
    if status=="Applications closed" and classes=={"rec-badge","rec-badge--closed"}:timing="closed"
    elif status=="Applications open" and classes=={"rec-badge","rec-badge--open"}:timing="window"
    else:raise ValueError("unknown explicit application status")
    # A second status must not contradict the known badge. No raw alert text retained.
    for alert in nodes(a):
        if alert.attrs.get("role")=="status":
            label=txt(alert)
            if (timing=="closed" and not label.startswith("Online applications are closed.")) or (timing=="window" and not label.startswith("Online applications are open.")):raise ValueError("conflicting application status")
    table=exactly(n for n in nodes(dates,"table") if (n.attrs.get("class") or "").split()==["rec-datetable"])
    rows={}
    for tr in nodes(table,"tr"):
        label=txt(exactly(nodes(tr,"th")));value=txt(exactly(nodes(tr,"td")))
        if label not in ("Registration starts on","Registration closes on","Payment closes on") or label in rows:raise ValueError("unverified date table")
        rows[label]=rowdate(value)
    if len(rows)!=3:raise ValueError("incomplete date table")
    start,stime=rows["Registration starts on"];end,etime=rows["Registration closes on"];pay,ptime=rows["Payment closes on"]
    if not published<=start<=end<=pay or (pay-start).days>180 or start==end and stime>=etime or pay==end and ptime<etime:raise ValueError("inconsistent application dates")
    if timing=="window" and not start<=today<=end or timing=="closed" and today<end:raise ValueError("status contradicts stated dates")
    # The table says "hrs", not a timezone. Preserve the portal's displayed times
    # in the procedural explanation, but omit cutoffTime rather than invent IST.
    procedure=f"The portal lists registration from {start.isoformat()} at {stime} hrs to {end.isoformat()} at {etime} hrs and payment closing {pay.isoformat()} at {ptime} hrs (timezone not stated). Read the linked advertisement and check the issuing recruitment portal before acting."
    values={"title":f"SDSC SHAR recruitment advertisement {serial}/{year}","agency":AGENCY,"eligibility":ELIGIBILITY,"howToApply":procedure,
            "startDate":start.isoformat(),"deadline":end.isoformat(),"deadlineText":end.isoformat()+" (exact time not verified)"}
    return {"reference":ref,"kind":"job","scope":"central","publishedAt":published.isoformat(),"sourceUrl":source,"revision":1,"timing":timing,
            "facts":[{"field":k,"value":values[k],"locator":LOCATORS[k]} for k in FIELDS]}
