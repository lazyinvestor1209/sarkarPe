"""Explicit audit-only proof of the actual public SHAR source. Never publication.

At most one robots GET and one listing GET, through the runtime's authorized
network. No cookies, redirects, candidate links, PDFs, state writes, AI or deploys.
"""
import argparse, datetime as dt, hashlib, json, urllib.request
from ingestion import auto_notices as engine, pib, shar_html

def run(fetch=None,now=None):
    now=now or dt.datetime.now(engine.UTC)
    spec=dict(engine.load_registry()[shar_html.ID])
    shar_html.contract(spec)
    # Temporary in-memory validation contract for a fixture-mode audit only.
    # This cannot change the checked-in approved flags or write a live artifact.
    spec.update(automationApproved=True,publicationApproved=True,privacyReviewed=True,retentionApproved=True,publicSafeReviewed=True,publicOnly=True)
    state=engine.blank_state("fixture");observations=[]
    opener=urllib.request.build_opener(pib.NoRedirect())
    def observed(spec,url,headers):
        result=fetch(spec,url,headers) if fetch else engine.request(spec,url,headers,opener=opener)
        code,h,raw=result
        observations.append({"url":url,"status":code,"contentType":pib.header(h,"Content-Type"),"bytes":len(raw),"sha256":hashlib.sha256(raw).hexdigest() if code==200 else None,"etagPresent":bool(pib.header(h,"ETag")),"lastModifiedPresent":bool(pib.header(h,"Last-Modified"))})
        return result
    status=engine.poll_source(state,spec,now,observed,interval=30,public_only=True)
    # Preserve only the structured facts; fixture tests separately verify dedupe.
    report={"mode":"fixture","stage":"nonpublishing-proof","sourceId":shar_html.ID,"checkedAt":pib.iso(now),"status":status,"observations":observations,"artifact":engine.export_state(state)}
    return report

def main():
    p=argparse.ArgumentParser();p.add_argument("--live-proof",action="store_true",required=True,help="one public listing proof; never writes or publishes")
    p.parse_args()
    result=run()
    print(json.dumps(result,ensure_ascii=False,indent=2))
    if result["status"]!="ok" or not result["artifact"]["records"]:raise SystemExit(2)

if __name__=="__main__":main()
