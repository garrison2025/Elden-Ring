# Elden Ring SEO P1 / P2 remediation — 2026-11-03

**Production:** https://eldenringcalculator.com/  
**Repository:** https://github.com/garrison2025/Elden-Ring  
**Owner direction:** All 25 existing public HTML pages are index-eligible in production, and all Cloudflare preview builds remain noindex. GSC and GSC-dependent CTR analysis are deliberately excluded. The separate `pages.dev` host is out of scope.

## 1. Audited source facts vs what is still unknown

The data below records site functionality and engineering evidence; it is **not** evidence of current Google indexing, rankings, organic visits, or current Elden Ring Regulation 1.17.3 in-game certification.

| Area | Completed change | Remaining independent evidence |
| --- | --- | --- |
| Stat Calculator | Eight static source-observed 10/20/30/40/50/60/80/99 milestones, interactive 40→60 VIG preset, level-delta readout, source citation | One-axis 10–99 Wretch no-gear only; arbitrary combined builds are constructed from separately observed curves and were NOT independently matched to a live game client |
| Weapon AR | Better source/copyright/patch distinction, stronger topic-specific title and contextual Damage link | 50/50 **public v1.17 reference-site** matching examples do NOT establish all-weapons or current 1.17.3 game-client parity; community numeric data redistribution rights not independently licensed |
| Damage | Repeated observed 294/298/389/526 results and explicitly reconciled 3/4 continuous vs 4/4 staged candidate, linked to primary audit | Discrepant slash-defense 150 case unresolved; player-supplied defense, motion, buffs and status are not certified; real game-client goldens and numerical data rights remain open |
| Mobile | Free 375px headless-Chromium lab, CI JSON artifact, nested Damage grid width repaired, horizontally scrollable wide tables retained | Results are a **single local lab sample** without throttling; not CrUX/Google field p75 metrics |
| SEO metadata | Shorter intent-oriented Stat, AR and Damage titles; source-specific meta/OG/JSON-LD; full 25-page title/description canonical audit | No empirical CTR comparison without GSC, by request |
| Content sources | Original calculator-backed Stat table and worked VIG40→60 gain; archived AR and Damage numeric audit, links to publisher and source repositories | No independently verified new referring-domain backlinks were acquired; outgoing citations are not backlinks |

## 2. Measured mobile lab baseline (not real-user field data)

The workflow `.github/workflows/seo-mobile-lab.yml` runs `scripts/audit-mobile-vitals.mjs` with **375 × 812 CSS viewport** in free preinstalled Chromium, no throttling, local `dist` HTTP server, and one synthetic interaction where applicable. It archives `.audit/mobile-vitals-lab.json` for every run.

A confirmed defect made the Damage page's document expand beyond mobile width because a min-content grid track inherited the 850px evidence table. The first sample had 873px document width; after a minmax(0,1fr) grid correction and a scoped overflow clip around the Damage grid (the table's scroll area remains accessible), a follow-up CI run showed **375px document width**. The probe now **fails** if the document exceeds the actual `documentElement.clientWidth` by more than 5px.

A passing CI run on commit `47bd3fce` recorded *one local sample*:

| Page | Local LCP (ms) | Local CLS | Local one-click interaction sample (ms) | Document width |
| --- | ---: | ---: | ---: | ---: |
| Home | 200 | 0 | unavailable (no click) | 375px |
| Stat | 56 | 0 | 32 | 375px |
| Weapon AR | 56 | 0 | 24 | 375px |
| Damage | 60 | 0 | 24 | 375px |

These small values are from an **unthrottled local Chromium** run, *not* representative slow-phone / network performance, not a verified real-user INP, and not evidence that Google considers the site CWV-passing. Repeat under network/CPU throttling, with measured production URLs and real-user collection if later desired. No paid API required.

## 3. Reference and independent content evidence

- Official publisher's [Elden Ring advanced stats guide](https://www.bandainamcoent.com/news/elden-ring-introduction-part-2-advanced-stats) confirms Vigor 10=414 and 40=1450 HP, and discusses non-linear Vigor breakpoints. The tool's 10–99 rows are archived reference-site observations, not official publisher data.
- The [original Wretch V1.17 Chromium capture](https://github.com/garrison2025/Elden-Ring/actions/runs/41281685407) is the source record for the separately sampled 90-point VIG / MND / END curves.
- The [pinned v1.17 community regulation source](https://github.com/ThomasJClark/elden-ring-weapon-calculator/blob/3539d87e446f3b9d5b94157f8a2023e28ffea7d2/public/regulation-vanilla-v1.17.js) is fetched only on explicit user click; this site does not bundle that regulation dataset. The third-party code's MIT license is not assumed to authorize all game-derived data.
- Damage details are documented in [the four-action rounding audit](DAMAGE_V117_FOUR_ACTION_ROUNDING_AUDIT_20261103.md) and [fresh independently rendered Slash150 scene](DAMAGE_V117_FRESH_SLASH150_FIRST_RENDER_20261103.md). The source-site discrepancy is disclosed; it is not treated as game-client correctness.
- Community game-mechanics sources are cited per-page where appropriate; no fake author endorsements, product ratings, search ranks or manufactured external backlinks.

## 4. Search publication integrity and tests

- Indexing eligibility for the **25 production HTML pages** remains independent of actual data confidence and Google acceptance. Live SEO build: `index,follow`, self canonical and all-25 sitemap. Preview builds remain noindex.
- The `scripts/audit-search-seo.mjs` gate checks reviewed and research/reference pages, unique titles/descriptions, OG canonical and site metadata, and internal links/assets.
- `tests/stat-source-seo.test.mjs` crosschecks generated HTML against raw source observations and the built production artifact. `scripts/smoke-browser.mjs` exercises the new VIG40→60 button and +20 character levels.
- Production browser regression / mobile lab / static checks must pass before merging. Do not equate CI success with GSC indexing or live game-client truth.

## 5. Priority for any later release

1. Collect independent actual current-Regulation game-client scenarios for Stat mixed builds and AR/Damage with version, weapon, enemy, full inputs and reproducible screenshot/video evidence; compare without assuming source-site parity is proof of the game engine.
2. Confirm reuse/redistribution rights for third-party game-derived numerical tables separately from software MIT licenses; if not documented, keep opt-in third-party retrieval and attribution only.
3. Obtain independently verified real referring domains only from editorially relevant game resources (avoid fabricated link submissions or irrelevant directory spam); no new external backlinks are claimed in this remediation.
4. If GSC is later authorized, compare actual queries, impressions, CTR and Google's chosen canonicals; until then, changes are intent-based hypotheses only.

**No ongoing paid API, backend, new domains or speculative SEO landing pages introduced.**
