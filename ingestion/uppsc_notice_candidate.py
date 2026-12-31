"""Deterministic, non-publishable UPPSC projection. No network or writes."""
from datetime import date, datetime, timedelta, timezone
import re
from ingestion.uppsc_public_probe import BOARD, digest
SOURCE_ID = "uppsc-recruitment"
AGENCY = "Uttar Pradesh Public Service Commission"
EXAM = "Judicial Service Civil Judge (Junior Division)"
IST = timezone(timedelta(hours=5, minutes=30))
ELIGIBILITY = "This public advertisement table does not state eligibility, vacancies, age, salary or the fee amount."
FIELDS = ("title", "agency", "eligibility", "howToApply", "region", "startDate", "deadline", "deadlineText")
def locators(ref):
    prefix="Table row "+ref+": "
    return {
        "title":prefix+"examination and reference",
        "agency":"Official UPPSC page: issuer heading",
        "eligibility":prefix+"eligibility not listed",
        "howToApply":prefix+"fee, reconciliation and modification dates",
        "region":"Official UPPSC page: issuing commission and state",
        "startDate":prefix+"application start date",
        "deadline":prefix+"application last date",
        "deadlineText":prefix+"application last date"
    }
DATE_KEYS = ("advertisementDate", "applicationStartDate", "applicationCloseDate", "feeDepositionCloseDate",
             "feeReconciliationCloseDate", "modificationStartDate","modificationEndDate")
def iso_date(value):
    if not isinstance(value,str) or not re.fullmatch(r"20\d{2}-\d\d-\d\d", value):
        raise ValueError("Invalid aggregate date")
    return date.fromisoformat(value)
def project_record(raw, observed_at):
    expected = {"id","fingerprint","source","agency","kind","exam","reference","sourceUrl","sourceLocator",*DATE_KEYS}
    if not isinstance(raw,dict) or set(raw)!=expected:
        raise ValueError("Unknown UPPSC table facts")
    ref=raw["reference"]
    if not isinstance(ref,str) or not re.fullmatch(r"A-\d{1,3}/E-\d{1,3}/20\d{2}",ref):
        raise ValueError("Unsupported advertisement reference")
    if (raw["source"]!="uppsc" or raw["agency"]!=AGENCY or raw["kind"]!="recruitment" or raw["exam"]!=EXAM
        or raw["sourceUrl"]!=BOARD or raw["sourceLocator"]!="Public advertisement table row "+ref
        or raw["id"]!=digest(["uppsc",ref]) or raw["fingerprint"]!=digest({k:v for k,v in raw.items() if k not in ("id","fingerprint")})):
        raise ValueError("Unbound UPPSC observation")
    ad,start,close,fee,recon,mod_start,mod_end=map(lambda k:iso_date(raw[k]),DATE_KEYS)
    if not(ad.year==int(ref[-4:]) and ad<=start<=close<=recon and start<=fee<=recon and start<=mod_start<=mod_end):
        raise ValueError("Inconsistent table dates")
    when=observed_at.astimezone(IST).date()
    if not start<=when<=close:
        return None
    title="UPPSC "+EXAM+" Examination "+ref[-4:]+" ("+ref+")"
    LOCATORS=locators(ref)
    next_step=("The table lists fee deposit closing "+fee.isoformat()+", fee reconciliation closing "+recon.isoformat()+
               ", and modification from "+mod_start.isoformat()+" to "+mod_end.isoformat()+
               ". View the matching advertisement on the official table before applying.")
    values={"title":title,"agency":AGENCY,"eligibility":ELIGIBILITY,"howToApply":next_step,
            "region":"Uttar Pradesh","startDate":start.isoformat(),"deadline":close.isoformat(),
            "deadlineText":close.isoformat()+" (exact time not verified)"}
    key="auto-"+digest([SOURCE_ID,ref.lower(),"job"])[:24]
    normalized={"id":key,"sourceId":SOURCE_ID,"reference":ref,"kind":"job","scope":"state","publishedAt":ad.isoformat(),
                "sourceUrl":BOARD,"revision":1,"timing":"window",
                "facts":{k:{"value":values[k],"locator":LOCATORS[k]} for k in FIELDS}}
    summary=AGENCY+" issued a notice for "+title+". Check the official announcement and any later changes before acting."
    notice={"id":key,"kind":"job","scope":"state","agency":AGENCY,"title":title,"summary":summary,
            "eligibility":ELIGIBILITY,"nextStep":next_step,"windowLabel":"Stated application or action deadline",
            "timing":"window","publishedAt":ad.isoformat(),"checkedAt":when.isoformat(),"sourceUrl":BOARD,
            **{k:values[k] for k in ("region","startDate","deadline","deadlineText")}}
    detail={"reviewedAt":when.isoformat(),"intro":summary,"sourceUrl":BOARD,
            "sections":[{"field":k,"value":values[k],"locator":LOCATORS[k]} for k in FIELDS]}
    return {"notice":notice,"detail":detail,"sourceId":SOURCE_ID,"reference":ref,"revision":1,"factDigest":digest(normalized)}
def project_snapshot(snapshot,observed_at):
    if (not isinstance(observed_at,datetime) or observed_at.tzinfo is None or
        not isinstance(snapshot,dict) or set(snapshot)!={"inspected","records"} or
        type(snapshot["inspected"])!=int or not 0<=snapshot["inspected"]<=20 or
        not isinstance(snapshot["records"],list) or len(snapshot["records"])>snapshot["inspected"]):
        raise ValueError("Unverified bounded source snapshot")
    rows=[]; observations=[]; seen=set()
    for raw in snapshot["records"]:
        record=project_record(raw,observed_at)
        if raw["id"] in seen: raise ValueError("Duplicate source observation")
        seen.add(raw["id"])
        if record:
            rows.append(record)
            observations.append({"sourceRecordId":raw["id"],"sourceFingerprint":raw["fingerprint"],
                                 "candidateId":record["notice"]["id"]})
    rows.sort(key=lambda r:r["notice"]["id"])
    observations.sort(key=lambda r:r["candidateId"])
    return {"version":1,"mode":"review-only","sourceId":SOURCE_ID,
            "observedAt":observed_at.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "observations":observations,
            "candidate":{"version":1,"mode":"candidate","records":rows,"digest":digest(rows)}}
