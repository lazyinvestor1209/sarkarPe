# AdSense readiness: owner-controlled launch checklist

SarkarPe does not currently load ad scripts, third-party analytics or advertising cookies. A privacy disclosure describes a possible future configuration, not an active Google service. Ownership and ad activation are separate.

1. Confirm the live apex domain and reviewed-route indexing status. The current build defaults to HTML meta robots `noindex,follow` and response header `X-Robots-Tag: noindex, nofollow`. Its robots.txt uses `Disallow: /`, so crawlers are blocked until the owner-approved launch. An owner-approved production-only `SITE_INDEXABLE=true` build separately requires Cloudflare's genuine `WORKERS_CI=1` and `WORKERS_CI_BRANCH=main`; never override those variables. Verify HTTPS, apex canonical, WWW redirect, exact robots/sitemap and alternate/preview/404 guards before requesting review.
2. The owner may add **sarkarpe.com** in Google AdSense, then choose the **meta tag** or **ads.txt** ownership-verification method offered by their account. Provide the exact Google-issued verification value or exact authorized ads.txt row for a separately reviewed change. Do not invent a publisher ID, repurpose another domain’s ID, or add the advertising script just to verify ownership.
3. If the meta method is chosen, insert only the actual Google-issued account meta tag in the production homepage head; no JavaScript or third-party fetch is needed. If the ads.txt method is chosen, publish the exact Google-issued row(s) in `public/ads.txt` and confirm the live root file responds as plain text. The current CSP permits either passive mechanism without opening script/connect/frame sources; the global website noindex gate is independent.
4. The owner verifies ownership and requests review personally. AdSense decides approval. No approval or traffic ranking is guaranteed.
5. Before any ad code is installed, independently review the actual publisher configuration, ad partners, privacy and consent/opt-out controls (including a Google-certified CMP integrating the IAB Transparency and Consent Framework (TCF) when serving personalized ads to users in the EEA, UK and Switzerland, plus any other applicable consent requirements), exact CSP necessities, and mobile layout. Prevent ads from being mistaken for government apply/download actions. Keep browser-local file/text tools independent of advertising and verify no inputs are transmitted. Do not use a generic consent banner as proof of compliant ad consent. Recheck the actual privacy text for all vendors and technologies before enabling ads.

Official guidance:
- [Connect a site to AdSense, verification options](https://support.google.com/adsense/answer/7584263)
- [AdSense privacy policy required content](https://support.google.com/adsense/answer/1348695)
- [Google Publisher Policies](https://support.google.com/adsense/answer/10502938)
- [Consent management requirements for publishers](https://support.google.com/adsense/answer/13554116)
- [How Google uses data from partner sites](https://policies.google.com/technologies/partner-sites)
- [Google My Ad Center](https://myadcenter.google.com/)

No ad tag, verification placeholder, ads.txt seller row, global indexing switch or CSP expansion is included in this readiness change.
