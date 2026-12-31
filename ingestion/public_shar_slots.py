"""Exact India-local public notice slots; no scheduler delivery-time guess beyond the active phase."""
import datetime as dt,re
IST=dt.timezone(dt.timedelta(hours=5,minutes=30))
CRONS={"30 22 * * *":"am-collect","30 23 * * *":"am-release","30 11 * * *":"pm-collect"}
ACTIONS={"am-collect","am-release","pm-collect","pm-release"}
FRESH_MINUTES=120

def key_at(now):
    local=now.astimezone(IST)
    if local.hour<4:
        return (local.date()-dt.timedelta(days=1)).isoformat()+":pm"
    return local.date().isoformat()+(":am" if local.hour<17 else ":pm")

def valid_key(key):
    if not isinstance(key,str) or not re.fullmatch(r"\d{4}-\d\d-\d\d:(?:am|pm)",key):return False
    try:return dt.date.fromisoformat(key[:10]).isoformat()==key[:10]
    except ValueError:return False

def release_due(now,slot):
    return valid_key(slot) and key_at(now)==slot and (slot.endswith(":pm") or now.astimezone(IST).hour>=5)

def route(env,event,now,health):
    slot=key_at(now)
    if env["GITHUB_EVENT_NAME"]=="schedule":
        phase=CRONS.get(event.get("schedule"))
    else:
        inputs=event.get("inputs") or {}
        if not isinstance(inputs,dict):raise ValueError("invalid public slot inputs")
        phase=inputs.get("phase","auto")
        date=inputs.get("date","")
        if phase=="auto":
            if date:raise ValueError("manual auto requires no date")
            phase=slot[-2:]+("-release" if health.get("last_collection_slot")==slot else "-collect")
        elif phase not in ACTIONS or date!=slot[:10]:
            return None
    if phase not in ACTIONS or not phase.startswith(slot[-2:]):return None
    if phase.endswith("-release") and not release_due(now,slot):return None
    return slot,phase
