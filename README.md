# SarkarPe

Independent Indian public-information navigation and private browser document tools. **Not a government site**. Separate from JustMockAI. Intended public domain: `https://sarkarpe.com` (do not change DNS or deploy without owner-approved production setup).

## Phase 1 candidate

- Astro static HTML, TypeScript source registry, small progressive-enhancement scripts, original navy/ivory/saffron styling and accessible mobile navigation. No client-side React runtime is needed on content pages. Original document/bookmark-style mark, no government insignia.
- Curated links to primary agencies: Jobs, Results, Admit cards, Schemes and Policy. Search the source directory. No live vacancy claims, invented dates, copied notices or candidate records.
- Six browser-only tools: photo/signature resize with editable size/format/KB limits, JPG/PNG compressor, image-to-PDF, merge PDF and extract pages. Photos are decoded after basic header/dimension checks. JPEG uses white padding with aspect ratio preserved. PNG quality adjustment is not available; unreachable targets fail instead of falsely succeeding. PDF merge and extraction run in a time-limited browser worker. Trusted files only; PDF parser may fail or exhaust the browser for malformed/complex PDFs. Encrypted files rejected, forms/bookmarks/signatures may not be preserved. No upload, document retention or credential collection.
- About, Contact (owner-approved support inbox shared with the operator's other project), Privacy and Terms, original useful navigation guidance, consistent canonical routes/metadata, sitemap, robots and Cloudflare static response headers.
- Default build is explicitly non-indexable with meta robots, robots.txt and X-Robots-Tag response policy. Set `SITE_INDEXABLE=true` only after production ownership, trust content, exact domain, HTTPS, redirects and route checks are verified. This is not an AdSense application or an approval.

## Develop and verify

Use Node 24. Run `npm ci`, `npm run dev`, `npm test`, `npm run build`, `npx playwright install --with-deps chromium`, then `npm run e2e`. Static output is `dist/`. Direct dependencies and transitive dependency integrity are pinned in the CI-generated package-lock.json. CI uses npm ci. No service credentials or environment secrets required.

## Deployment boundary

Cloudflare Pages static project, build command `npm ci && npm run build`; output `dist/`; Node 24. No paid services. Candidate Cloudflare branch or preview should stay non-indexable. Nothing in CI deploys, submits an AdSense application, writes DNS, or triggers any separate project. The owner must verify custom domain routing before the site is indexed. No publishing a preview without permission.

Alternatively, Cloudflare **Workers Static Assets** is supported using the explicit root `wrangler.jsonc`; this intentionally disables framework auto-conversion. In the Workers setup screen choose application name `sarkarpe`, production branch `main`, root directory `/` (repository root), build command `npm run build`, and deploy command `npx wrangler@4.176.1 deploy --config wrangler.jsonc`. For preview branches use `npx wrangler preview`; the explicit empty `previews` block enables the required preview configuration without any separate bindings or production secrets. See [Workers preview configuration](https://developers.cloudflare.com/workers/previews/configuration/). Keep `NODE_VERSION=24` and `SITE_INDEXABLE=false` for all environments until the production domain and indexing approval are verified. Do not use an Astro server adapter, configure paid resources, or create a second build under Wrangler. The assets-only configuration serves `dist/`, directory HTML with trailing slashes, and the real 404 page; the generated `_headers` remains part of the output. The pinned CLI dry-run in CI validates configuration without Cloudflare credentials or deployment. The Cloudflare dashboard's deploy command is a separate, owner-authorized step. See [Workers static site generation](https://developers.cloudflare.com/workers/static-assets/routing/static-site-generation/) and [static headers](https://developers.cloudflare.com/workers/static-assets/headers/).

## Future source ingestion

Keep source registry link-only until an individual source's current terms, robots and authorised method are verified. Official PIB RSS is a possible adapter, disabled pending exact feed validation. myScheme expressly restricts automated access without written permission; no scraping. Use review-state records with issuing agency, primary URL, precise document identity, confirmed dates/conditions, last-check timestamp, status and revisions. No notices automatically published merely because an external service changes; no candidate result datasets, mirrored sign-in PDFs or private data.
