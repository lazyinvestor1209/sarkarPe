# SarkarPe portal usability and search readiness

Reviewed 30 December 2026. This is an implementation checklist, not Google approval or a traffic forecast.

## Competitive feature review (public pages only)
- [SarkariResult.com.cm](https://sarkariresult.com.cm/): immediate category navigation for recruitment, results, admit cards, answer keys, admission and syllabus, and document/utility entry points. SarkarPe should make its own verified records easy to scan, not copy their listings or wording.
- [FreeJobAlert state recruitment](https://www.freejobalert.com/STATE-GOVERNMENT-JOBS/) and [latest notifications](https://www.freejobalert.com/latest-notifications/page/1/): state, qualification, publication date, authority, title and deadline fields help candidates narrow the list. SarkarPe already exposes filters on Jobs; the filters match documented qualifications only.
- [ResultBharat](https://www.resultbharat.com/) and [deadline reminder](https://www.resultbharat.com/Last-Date-Reminder-Page.html): fast entry to date-sensitive notices and an age calculator. SarkarPe already has local age calculator and deadline planner, plus upcoming stated dates. A date does not guarantee the application portal is accepting applications.

Do not infer a new vacancy/status from competitors. Add a dated notice only after checking the relevant issuer, exact details, source permission and current amendments. Missing category coverage (e.g. no reviewed dated syllabus records) should remain a truthful source-directory entry rather than publishing empty pages, fake jobs or duplicate keyword pages.

## Candidate usability
- Compact, independent navy/saffron portal chrome; no government crest, affiliation, official-site claims or competitor assets.
- Homepage places real dated notices, quick category links and a local search before long directories. Search entries generated from existing canonical records and tools; source-check dates visible. No personal search history, uploads or calls to external search services.
- Existing route URLs, canonical metadata, official source links and navigation remain intact. English and Hindi entry points share the same components; unlocalized/changed information is marked English rather than presenting a stale translation.
- Job detail buttons describe the recorded time state: upcoming application dates, check application status, archived details. Actual official source remains a distinct link. Department-only, qualification and region labels must not be generalized.
- Only add an "Apply Online" link when an exact issuer-provided, permitted application endpoint and live opening have been independently checked. A PDF or generic notice board is not an application form. None of the current job records have such a vetted direct link; do not simulate it. Recheck the time window and disable the direct claim on expiry, stale checks or ambiguity.

## Search and AdSense gates
[Google Search Central JobPosting guidance](https://developers.google.com/search/docs/appearance/structured-data/job-posting): use appropriate structured data only for a genuine eligible single-job posting, with complete visible details, accurate hiring authority, location, dates, and application method. Current reviewed editorial notices are not treated as complete direct JobPosting records; leave that schema out of lists, ambiguous or expired notices, notices requiring unresolved fee-policy review, and department-only records lacking public eligibility. External source processing is not claimed as directApply. Do not invent salary, location, authority, direct application, validity or structured-data fields. Remove/expire markup when an actual posting closes if a later implementation introduces it.

[Google AdSense site preparation](https://support.google.com/adsense/answer/7299563): prioritize useful original content, readable layout and usable navigation. No application submitted, monetization script added, paid tool purchased, or approval promised by this branch.

Release checklist:
- [ ] Exact candidate unit/build and responsive Chrome CI pass, including no-JS links, actual tool workflows, privacy, 320/390/1440px and canonical checks.
- [ ] Independent source/wording/CTA review; all notice details and issuer links current.
- [ ] Check production apex HTTP, mobile navigation, title, description, canonical, status and broken links after release. Verify www redirect and retired preview host behavior.
- [ ] Verify sitemap/robots and existing host-specific indexing guard. Owner must separately approve turning on indexing for reviewed routes; do not expose candidate, preview, administrative, untranslated, stale or incomplete content. Newly reviewed Hindi routes remain separately excluded until explicitly evaluated.
- [ ] Confirm meaningful original information and applicable policies on About, Contact/corrections, Privacy, Terms, disclaimers; consent/ads/cookie disclosures must match actual production behavior. Do not add advertisement or analytics scripts by implication.
- [ ] Search Console ownership/indexing and actual rendered performance should be checked on authorized configuration. Do not manufacture traffic or claim a ranking guarantee.

Current competitor evidence shows functional categories, not SEO search volumes or actual traffic. The source browser could not open SarkarPe's production homepage during this research pass, so production visual and Core Web Vitals claims remain unverified. Candidate browser tests use isolated synthetic visits only.
