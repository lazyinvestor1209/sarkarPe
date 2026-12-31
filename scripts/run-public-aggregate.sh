#!/usr/bin/env bash
# Runs only on explicitly reviewed main via the existing public notice workflow.
set -euo pipefail
test "$(node scripts/aggregate-notice-release.mjs enabled)" = true
test "${NOTICE_PUBLIC_SHAR_POLL_ARMED:-}" = true
test "$(git rev-parse HEAD)" = "$(git ls-remote origin refs/heads/main | cut -f1)"
# A single fixed worktree and concurrency lock shared with the legacy job.
git fetch --no-tags origin refs/heads/shar-public-data:refs/remotes/origin/shar-public-data
data="$RUNNER_TEMP/aggregate-data"
git worktree add --detach "$data" refs/remotes/origin/shar-public-data
legacy="$(printf '%s\n' automated-notices.json public-shar-state.json release.json)"
aggregate="$(printf '%s\n' aggregate-release.json automated-notices.json public-shar-state.json release.json uppsc-state.json)"
actual="$(git -C "$data" ls-tree --name-only HEAD)"
test "$actual" = "$legacy" || test "$actual" = "$aggregate"
for file in $(git -C "$data" ls-tree --name-only HEAD); do test -f "$data/$file" && test ! -L "$data/$file"; done
git -C "$data" config user.name 'SarkarPe public notice coordinator'
git -C "$data" config user.email 'github-actions[bot]@users.noreply.github.com'
persist(){
 git -C "$data" add -- "$@"
 if ! git -C "$data" diff --cached --quiet; then
  test "$(git rev-parse HEAD)" = "$(git ls-remote origin refs/heads/main | cut -f1)"
  git -C "$data" commit -m 'Record bounded public aggregate notice state'
  git -C "$data" push origin HEAD:refs/heads/shar-public-data
 fi
}
# Exact schedule/context before any initialization or source request.
route="$(python - "$data" <<'PY'
import os,json,sys,datetime as dt
from pathlib import Path
from ingestion import public_shar,public_shar_slots as slots
env=os.environ;event=json.loads(Path(env["GITHUB_EVENT_PATH"]).read_text())
public_shar.event_gate(env,event)
now=dt.datetime.now(dt.timezone.utc)
data=Path(sys.argv[1])
current=slots.key_at(now)
shar=json.loads((data/"public-shar-state.json").read_text())
uppsc=json.loads((data/"uppsc-state.json").read_text()) if (data/"uppsc-state.json").is_file() else {}
both=shar.get("health",{}).get("last_collection_slot")==current and uppsc.get("lastCollectionSlot")==current
r=slots.route(env,event,now,{"last_collection_slot":current if both else None})
if r:print(r[0]+" "+r[1])
PY
)"
test -n "$route" || exit 0
read -r slot phase <<< "$route"
if [ "$actual" = "$legacy" ]; then
 node scripts/aggregate-notice-release.mjs bootstrap "$data"
 persist aggregate-release.json uppsc-state.json
fi
node scripts/aggregate-notice-release.mjs check "$data"
if [[ "$phase" = *-collect ]]; then
 # Each source handles its own bounded failure and slot dedup. The SHAR
 # collector consumes exactly the same event; no second source schedule.
 if python -m ingestion.public_shar --state "$data/public-shar-state.json" --output "$RUNNER_TEMP/new-shar-state.json" --decision "$RUNNER_TEMP/shar-decision.json"; then
  if [ -f "$RUNNER_TEMP/new-shar-state.json" ]; then
   node scripts/public-shar-release.mjs accept-poll "$data/public-shar-state.json" "$RUNNER_TEMP/new-shar-state.json"
   persist public-shar-state.json
  fi
 else
  code=$?;test "$code" = 75 || exit "$code"
 fi
 python -m ingestion.public_uppsc_slots --state "$data/uppsc-state.json" --output "$RUNNER_TEMP/new-uppsc-state.json"
 if [ -f "$RUNNER_TEMP/new-uppsc-state.json" ]; then
  node scripts/aggregate-notice-release.mjs accept-uppsc "$data" "$RUNNER_TEMP/new-uppsc-state.json"
  persist uppsc-state.json
 fi
fi
if [ "$phase" = am-collect ] || [ "${NOTICE_PUBLIC_SHAR_RELEASE_ARMED:-}" != true ]; then exit 0; fi
test "$(git -C "$data" rev-parse HEAD)" = "$(git ls-remote origin refs/heads/shar-public-data | cut -f1)"
result="$(node scripts/aggregate-notice-release.mjs prepare "$data" "$slot")"
persist aggregate-release.json
if [ "$result" = intent ]; then
 test "$(git -C "$data" rev-parse HEAD)" = "$(git ls-remote origin refs/heads/shar-public-data | cut -f1)"
 test "$(git rev-parse HEAD)" = "$(git ls-remote origin refs/heads/main | cut -f1)"
 node scripts/trigger-auto-publication.mjs "$RUNNER_TEMP/aggregate-hook-marker.json"
 node scripts/aggregate-notice-release.mjs accept-hook "$data" "$RUNNER_TEMP/aggregate-hook-marker.json"
 persist aggregate-release.json
 # Readback is distinct from hook acceptance; no extra hook during this loop.
 for delay in 20 20 20; do
  sleep "$delay"
  confirmed="$(node scripts/aggregate-notice-release.mjs confirm "$data" "$slot")"
  if [ "$confirmed" = verified ]; then persist aggregate-release.json;break; fi
 done
fi
echo "Public aggregate status: $result"
