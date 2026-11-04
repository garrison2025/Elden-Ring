# 130-keyword intent-first landing-page improvements · 2026-11-04

## Historical starting point (not live rankings)
The user's spreadsheet `Elden_Ring_SEO_130_Keyword_Deployment_Audit_20261104.xlsx` assessed 130 original search terms against then-live URLs: **40 basic match, 53 partial match, 37 insufficient**. These are **audit judgements**, not impressions/rankings or measurements of what Google has indexed. Historic 2026-10-30 source query Volume/KD values have distinct US vs unknown market labels. Never add them to estimate site traffic or present the figures as new research.

## Released content improvements
- `/weapons/`: three static crawlable min-stat example tables generated from the SAME 487-row bundled weapon/shield catalog used by the interactive filter. Six records each are grouped by minimum STR >=20, DEX >=20, and FAI >=18; row labels and required STR/DEX/INT/FAI/ARC are source-derived. Unknown or disputed requirement records are excluded. These tables are **not** scaling rankings, best weapons, bleed weapons or status data. Search intent keywords include `faith weapons elden ring` (historical 1,300, market unknown) and broad STR/DEX weapon terms, but full best/meta ranking remains unsupported.
- `/spells/`: actual four-step Incantation quickstart explaining memorize at a Site of Grace, equipped Sacred Seal, stat and FP requirements, and using a seal, with cited in-game tutorial and reference links. The existing **98 historical incantations / 71 historical sorceries** remain opt-in, **not** a full current patch catalog. The page links to the existing manually-entered Seal comparison; no fake spell damage or FP values added. Historic `elden ring incantations` 5,400 (market unknown).
- `/builds/`: four distinct player decision paths for Strength/Dexterity, Faith/Incantations, Bleed/Arcane, and RL125/150 with task-specific crawlable cross-links. Original seven validated stat-only build vectors remain unchanged. No fabricated rankings or complete equipment setups.
- `/armor-optimizer/`: explains **player armor Poise vs enemy PvE stance break** and why enemy stance cannot be calculated from armor Poise or equipment weight. The historic keyword `pve poise breaks elden ring` (1,000, market unknown) remains UNFULFILLED as a real stance damage calculator and must not be marketed as one.
- Intent-specific unique meta descriptions for three hubs, without creating duplicate thin pages, search-condition query indexing, extra URLs or unlicensed assets.

## Release boundaries & validation
There remain **27** released, index-eligible routes and **five** noindex developer research routes, with current same canonical origin and sitemap logic. This phase does not revise existing historical 130 keyword quantities or declare any unverified query "fully covered." No change to Cloudflare generated hostname or configuration. No paid API, third-party tracking, bundled original game images, backend or automatic third-party source download.

CI gates: new `tests/seo-intent-depth.test.mjs` asserts 18 actual source rows, 4 incantation instructions with links to observed mechanics, 7 preserved build vectors, canonical/JSON-LD metadata integrity, and Poise-vs-stance clarity. Existing static site, keyword browser, full test suite, page count and mobile audits must also pass.

**Outside this PR:** current SERP/top-ten difficulty, indexing, ranks, CTR, third-party licensing, verified complete best-weapon/bleed/spell builds, player/game-client numerical goldens and GSC report.
