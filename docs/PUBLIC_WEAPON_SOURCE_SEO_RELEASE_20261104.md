# Public weapon-source SEO promotion | 29 index-eligible / 3 noindex | 2026-11-04

## Why two routes deserve indexing
The site's 32 existing HTML routes are not interchangeable. The previous production release listed 27 search-ready destinations and withheld 5 developer research pages. Two of those five provide genuinely distinct public user tasks once made independently readable, with page titles, crawlable original source-scoped content and clear evidence boundaries:

1. `/weapon-data-workbench/` — **Advanced Weapon Data Explorer: Affinities & Upgrades**. This is not a copy of the quick `/weapon-ar-calculator/`. The public content explains how to opt in to pinned v1.17 parameters or import a user-chosen local JSON, explore weapon/affinity source variants, choose reinforcement levels, inspect one-/two-handed results and audit imported data quality. It explicitly compares this advanced source workflow to the standard AR calculator and weapon comparison tool.
2. `/weapon-source-review/` — **Weapon Source Audit: 72 +0 References**. Existing 72-row client-side reference explorer remains. A new **search-crawlable 9-row source-dispute table** is generated from the exact previously validated `public/data/v117-recovered-72-reference.json` and `public/data/community-weapon-catalog.json`. Its eight actual disputed weapon names, field type, both published values and source links come from the source ledger. Nothing is manually fabricated or promoted as current gameplay data. A no-JS visitor can read a useful methodology, 72/8/9/0 evidence scope and this disagreement table, while JS enables filtering the complete 72-entry ledger.

The numeric publication scope is **published community +0 readings, not independently verified App 1.17.2 / Regulation 1.17.3 gameplay readings**. This distinction is visible to readers; adding `index` does not certify AR, weights, scaling grades, gameplay or third-party data rights.

## Precisely what changes
- `scripts/seo-index-policy.mjs`: only three research noindex entries remain: `game-evidence-queue`, `weapon-ar-lab`, `weapon-ar-validation`.
- `scripts/build.mjs`: production allowlist now has **29** distinct HTML routes; server-side build injects the two source-specific standalone panels above, before authoritative robots/canonical/social/schema generation. The evidence panel validates the 72 records first and refuses a changed/conflicting ledger rather than silently publishing bad data.
- `scripts/seo-public-research.mjs`: distinct and accurate SEO descriptions for the two promoted routes.
- `public/weapon-data-workbench/index.html` and `public/weapon-source-review/index.html`: descriptive unique titles and H1s. Source HTML may keep a noindex default because the build output is authoritative; production output must have exactly one `index,follow` and canonical each, while preview output keeps noindex.
- Existing sitemap is generated only for the 29 publicly approved production routes. Their canonical origin remains `https://eldenringcalculator.com`. No new URLs, paths, redirects, third-party libraries, backend endpoints, game-data redistribution or paid API. Existing **130 historical keyword rows** keep their original data; keyword mapping is not proof of ranking or user intent validation.

## Strict gate and verification
1. `tests/seo-release-gate-end-to-end.test.mjs` checks explicit release and production Cloudflare `main`: 29 URLs, exactly one canonical and search-enabled robots for the two additions, schema and sitemap inclusion; 3 noindex tools have no sitemap/canonical; all previews have *no* indexable URLs or canonical.
2. `tests/public-weapon-source-seo.test.mjs` checks 9 unique source conflicts, named examples and source transparency; source validation failure is a hard gate.
3. `scripts/audit-search-seo.mjs` still validates unique titles/descriptions, correct Open Graph/schema, canonical URLs, internal links and research-style separation.
4. All other build, weapon, keyword hubs, mobile and browser smoke checks must continue to pass.

## Deployment & analytics claims
`main` commit merged plus passing GitHub Actions proves repository and build gate changes, **not** that the Cloudflare custom domain currently serves this exact commit. Once deployed, verify page HTML canonical/robots, the production `sitemap.xml` and live `deployment-info.json`. Search Console URL inspection, Google indexing, nonbrand impressions and clicks require later independent confirmation; 29 permitted URLs is **not 29 actually indexed URLs**. The total number of usable user tasks is more important than maximizing index count.
