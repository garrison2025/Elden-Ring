# Elden Ring Build Lab — SEO/GEO release and custom-domain handoff

Reviewed on: 2026-11-03  
Status: **engineering checklist, not evidence of indexing, traffic, rankings, GSC ownership or a registered domain.**

## Current deployed behavior (confirm from repository build)

- The Cloudflare Pages **main** branch build currently treats `https://elden-ring-5i9.pages.dev` as the production origin. It outputs `index,follow`, self-referencing canonical links, social URLs, JSON-LD and a sitemap for exactly ten reviewed routes.
- PR preview branches, ordinary local builds and unapproved CI remain `noindex`; separately withheld research pages remain `noindex` even on main. Research and damage/AR previews must **not** be moved into the indexed set without separate data and accuracy review.
- The published route allowlist is `/`, `/build-planner/`, `/class-optimizer/`, `/level-rune-calculator/`, `/equip-load-calculator/`, `/respec-planner/`, `/soft-caps/`, `/weapon-upgrade-calculator/`, `/about/` and `/privacy/`.
- The main branch is **not** a noindex sandbox. If the intention changes to keep `pages.dev` entirely unindexed pending a purchased domain, this requires a separately reviewed release-gate change. Do not silently invert the current existing release policy.

## Search-intent ownership (one reviewed URL per intent)

| Search intent / representative phrase | Reviewed destination | Scope |
| --- | --- | --- |
| elden ring build calculator | `/build-planner/` | Eight attributes, character level, shares and explicit source limitations |
| elden ring class optimizer | `/class-optimizer/` | Lowest final level versus lowest fresh-start runes |
| elden ring level calculator / rune calculator | `/level-rune-calculator/` | Character leveling only |
| elden ring equip load calculator | `/equip-load-calculator/` | Actual equipped weight and maximum load thresholds |
| elden ring respec calculator | `/respec-planner/` | Same-level eight-attribute redistribution |
| elden ring soft caps | `/soft-caps/` | Separate attribute effects and reference breakpoints |
| elden ring smithing stone calculator | `/weapon-upgrade-calculator/` | Weapon stone quantities, not smithing rune fees |

These terms are **intent descriptors**, not fresh verified keyword volumes/KD or claims of ranking. The V2 planning document refers to a separate 800-row keyword workbook; do not fabricate its contents if that source is not present.

## Done in code

- [x] Narrow allowlist, research noindex and separate Cloudflare header defense
- [x] Static title, H1, descriptive meta, canonical and JSON-LD for released routes
- [x] Visible breadcrumb navigation on all nine approved non-home routes that carry `BreadcrumbList` JSON-LD
- [x] Automated audits for visible breadcrumb ↔ structured data name, URL and order parity
- [x] Static homepage guide that helps users distinguish build, rune, smithing and equipment intents without doorway URLs
- [x] Original calculation methods, source limitations and existing research noindex unchanged

## Custom domain cutover — do only once the actual domain is selected

1. Confirm registration/ownership, DNS records, TLS certificate, Cloudflare Pages custom-domain binding and all HTTPS redirects on the exact chosen host. Do **not** guess or use an unregistered example as the public canonical.
2. Change `PRODUCTION_ORIGIN` in `scripts/build.mjs` and the matching `origin` in `scripts/audit-search-seo.mjs` **in the same PR**. Update the Cloudflare-main integration test expecting the old `pages.dev` canonical and every other exact-origin assertion or release note.
3. Build on a non-main branch first, using a test HTTPS origin and the explicit release fixture; verify every released route has exactly one canonical, one WebPage URL, one OG URL and one sitemap location under the new host. Breadcrumb item URLs must use the new origin too.
4. Decide explicitly how to handle the old `pages.dev` host (prefer verified 301 permanent host redirect to the new canonical, or a deliberate equivalent canonical/host strategy). Static Pages content is shared across domains; do **not** assume a static `_headers` rule can distinguish the requested hostname.
5. Keep query-string share states out of the sitemap. Check old and new URLs separately, with and without parameters, including redirects and noindex research pages. Never redirect visitors to an unrelated page.
6. After production deployment, verify live HTTP status, TLS, canonical, meta robots, XML sitemap, robots.txt, structured data and internal links. Compare the deployed `deployment-info.json` revision to the expected GitHub commit; do not claim this from tests alone.
7. Add/verify the custom domain in Google Search Console, submit the new `sitemap.xml`, inspect representative URLs and capture actual indexing responses. **GSC impressions/clicks, SEO traffic, keyword rankings and rich result eligibility remain UNKNOWN until observed.**
8. Check real-device Core Web Vitals (LCP, INP and CLS), not just bundle-size inventory or simulated desktop Chromium smoke.

## When not to publish more keyword pages

Do not generate pages from all 67 main and 63 related terms merely to inflate indexable URLs. A new route needs a distinct tool use case, verifiable data, original content and explicit index-approval review. Do not mark limited-source AR, damage or combat research as fully game-certified.

No paid API, crawler, server database or background task is necessary for this handoff.
