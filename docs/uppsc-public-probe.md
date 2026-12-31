# UPPSC isolated public recruitment table proof

31 Dec 2026 direct public HTTP review:
- https://uppsc.up.nic.in/robots.txt returned genuine HTTP 404, empty body. No blanket permission implied.
- https://uppsc.up.nic.in/FooterPages/CopyrightPolicy.aspx returned HTTP200 HTML: its own material may be reused without charge if accurate, attributed and not misleading; exclude third-party copyright.
- https://uppsc.up.nic.in/FooterPages/hlp.aspx returned HTTP200 HTML: direct public links permitted; no framing. The probe only links the public advertisement table.
- https://uppsc.up.nic.in/CandidatePages/Notifications.aspx returned HTTP200 HTML twice, server-rendered table ID ctl00_MainContent_GridView1, twelve exact columns, one reviewed aggregate recruitment row. Actual first raw bytes 51,216, SHA-256 c185cc3735d7e204effcd0d36c6c10688cdf59ab2a872c9e8886aecfe53b286e. The stable facts were re-observed independent of page byte changes. The exact candidate parser was also run against a fresh real HTTP200 body (no file saved): inspected 1, empty-state new 1, in-memory repeat 0, stable ID 34a0f3d54ea32c82db73b259c9fddbee25a250b3bea871f686a5972d3d316224 and fingerprint 157bb5177a8272c32535d0ab8ee21ef963cc0d1b733cbd12b84288164ff264e9.
- A-6/E-1/2026 Judicial Service Civil Judge (Junior Division): advertisement and application start 20 Nov 2026; application close and fee deposition 2 Jan 2027; fee reconciliation and modification close 8 Jan 2027; modification starts 20 Nov 2026. Dates are **table fields**, not promised eligibility, detailed PDF facts, exam date, or a cutoff date for correction.
- Row has a View Advertisement control with public-looking relative URL but unauthenticated direct request redirected to /default.aspx. Do not use that URL as a verified PDF, do not follow private controls or candidate details. Public source locator is exact table URL + advertisement number, and stable identity is agency + advertisement number.

The isolated Python standard-library parser checks strict table schema and currently only this manually reviewed public examination class. Candidate-specific and unknown classes are excluded. Only structured aggregate dates, source locator, normalized names and separate ID/fingerprint are retained in memory; no raw material, candidate information, state or public website writes. Missing rows do not delete history. Explicit source policy re-review and detailed PDF/source fact verification remain required before production publishing.

Run:
    python -m unittest ingestion.test_uppsc_public_probe -v
    python -m ingestion.uppsc_public_probe --read-only

No production approvals, cron, publishing, secret, or GitHub permissions changes. One bounded real read-only GitHub job on the exact internal review branch performs only the four fixed public requests, repeats the observation in memory and logs only status/count/hash or a fixed diagnostic stage on failure. It does not download documents or persist source data. No eligible row or policy/network failure explicitly fails proof. Source integration after independent review should use 04:00 collection / 05:00 release, and 17:00 collection/release IST only. No verified new factual change means no AI request or deployment.
