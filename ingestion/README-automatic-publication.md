# Autonomous official-notice publication (disabled by default)

This is a staged, fixture-tested integration, not an activated government-news feed. There are currently **zero approved automated detail sources**. Each actual issuer must have a verified machine-access permission/terms, working crawl policy, exact feed schema and official source-link evidence, independently reviewed before its registry entry is enabled. The generic structured-json-v1 contract is not a claim that any current government portal supplies this format. PIB's RSS discovery is metadata-only; its robots endpoint currently does not provide a trustworthy text policy. SSC, UPSC, NTA and the listed state sources remain link-only. Never fetch authenticated student/result data, unrestricted full bodies, or personal identifiers.

## How it works

- The private notice workflow runs hourly at :17 UTC, with the separate Cloudflare watchdog described in [README-scheduler.md](README-scheduler.md) checking for a missed run at :37 UTC. Neither depends on ChatGPT. State, conditional retrieval, capped retries and revisions are written to a private data branch, not main.
- The approved structured adapter accepts only bounded, source-linked facts with exact locators. Unknown fields are omitted. Corrections require an explicit predecessor digest and next revision; uncertain changes are quarantined without deleting a known record. Existing manually curated notices and separately reviewed owner drafts are preserved.
- The optional Gemini request is restricted to choosing a safe article structure/style from the already validated facts, never adding facts, dates, URLs or eligibility claims. Invalid or unavailable responses use the deterministic template; at most five calls per UTC day. No paid plan or automatic upgrade is required or authorized.
- Each public candidate is independently schema/digest-validated by Python and Node; only the live-mode artifact can enter the private publication data branch. The static Astro build reads that branch at one immutable exact commit, verifies it and renders current records in the existing page categories. The site cannot publish fixture data.
- A durable publication intent is pushed first; the existing Worker production-branch Deploy Hook is then invoked, no credentials in logs. A public status JSON reveals only record count and digest. Another check verifies deployment readback, rather than equating a hook receipt with a live update. At most four hooks per UTC day, at most three per identical digest, two hours apart. Outages or ambiguity retain last good data. A changed verified readback pauses release.
- Existing manual content, application routes, identity disclosures, and indexing guards remain unchanged. Detailed source sections render in the same existing /updates/[id] route using a separate validated automatic detail map. The page shows source locators and explicitly distinguishes an automatically structured summary from a manually reviewed detail. Preview and automatic record routes remain noindex.

## Owner setup (after review, merge and explicit approval; do not activate from a PR)

1. Follow the private state branch and optional free watchdog setup in README-scheduler.md. Seed the separate private `notice-public-data` branch with only the two checked-in files under `ingestion/bootstrap-public-data/`, copied to its root. Do not force-push or delete either state branch. Exclude both data-only branches from Cloudflare preview/build triggers to avoid needless builds.
2. Independently verify source access policy, exact official schema, real permission evidence and current robots behavior; approve a source-specific registry entry only after actual adapter integration/testing. Keep unknown, prohibited or inaccessible sources disabled.
3. Verify the existing Cloudflare Worker named sarkarpe and main production branch. Set `NOTICE_DATA_ENABLED=true` in its production build environment, and add `NOTICE_DATA_READ_TOKEN` securely as a fine-grained GitHub credential limited to **read-only Contents/Metadata on this private repository**. Do not provide a token in chats or logs. Verify the first build with the empty data branch: status JSON count=0, existing canonical/public routes and non-production indexing protections unchanged.
4. In the same Cloudflare Worker, create a production-main Deploy Hook using the official dashboard. Save its URL securely in the GitHub repository's `NOTICE_DEPLOY_HOOK_URL` secret. Do not paste the secret URL into any documentation or chat. The hook invokes the existing production build; no additional subscription or paid service is needed by this design.
5. Enable GitHub Actions repository variables `NOTICE_INGESTION_ARMED=true` and `NOTICE_AUTO_DRAFT_ARMED=true`. Check private state, no source errors, valid candidate and source approvals. Only then explicitly set `NOTICE_AUTO_RELEASE_ARMED=true`. The existing watchdog requires separate owner setup and opt-in. Preview builds should not receive release secrets.
6. Optional: after checking actual free-only Gemini quota and model access in the owner's account, set `NOTICE_GEMINI_ARMED=true`, `NOTICE_GEMINI_MODEL` to an exact available model and `NOTICE_GEMINI_KEY` as a repository secret. The deterministic path needs no AI credential. Leave it disabled if free quota/account status is uncertain.
7. Inspect the next scheduled run, private state, actual data digest and live status JSON; verify source links and detail pages. Never publish fabricated test notices.

Kill switch: set NOTICE_AUTO_RELEASE_ARMED=false and NOTICE_AUTO_DRAFT_ARMED=false; optionally disable NOTICE_INGESTION_ARMED and the independent watchdog. Leave the read-only production data reader enabled to preserve last published data on later builds. Turning off that reader would deliberately render the empty seed on the next build. In case of ambiguity, stop and inspect exact state/readback; do not post repeatedly or force-push.

Free service limits are account-dependent. Verify included GitHub Actions minutes, Cloudflare Worker/Build usage and Gemini quota before opt-in; stop rather than upgrade. GitHub scheduling or provider downtime can still delay a run.

Primary docs:
- https://developers.cloudflare.com/workers/ci-cd/builds/deploy-hooks/
- https://developers.cloudflare.com/workers/configuration/cron-triggers/
- https://docs.github.com/en/actions/using-workflows/events-that-trigger-workflows#schedule
- https://docs.github.com/en/rest/repos/contents
- https://ai.google.dev/gemini-api/docs/structured-output
- https://ai.google.dev/gemini-api/docs/rate-limits
