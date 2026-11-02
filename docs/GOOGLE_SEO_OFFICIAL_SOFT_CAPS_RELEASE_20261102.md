# Google SEO wave 9: Original Elden Ring soft caps reference & breakpoint planner

Reviewed: 2026-11-02. Canonical target: `/soft-caps/`. One coherent informational/interactive URL, no eight near-identical attribute-doorway pages, no AI-generated bulk guides and no paid APIs.

## Exact keyword evidence and intent mapping

The user's archived V2 PRD §10.8 `Stats & Soft Caps` contains `elden ring soft caps`: historical estimated volume **3,600**, KD **26**, **country/market unknown**. The same cluster includes `elden ring stat caps` volume 880 / KD 27, also market unknown. These figures are not live Google impressions, refreshed Semrush or current verified US volume. `elden ring respec` volume 880 / KD22 now has a separate approved **Respec Calculator**. Generic `elden ring stats` or `pve poise breaks` is NOT necessarily satisfied by this narrowly scoped reference.

Three US Stat Calculator core terms in §10.5 (`elden ring stat calculator` 480/KD16, `elden ring stats calculator` 170/KD18, `elden ring stat calc` 90/KD18) **remain separate, unfulfilled core intent** because a reliable per-level actual HP/FP/Stamina/weapon scaling parameter model is not published and validated for that tool. The new soft-caps reference must not be misreported as covering those three terms or all eight historical auxiliary soft-cap group terms.

## Credible published source and verified factual scope

Main primary source (original public publisher article): [Bandai Namco's Elden Ring Introduction Part 2 — Advanced Stats](https://www.bandainamcoent.com/news/elden-ring-introduction-part-2-advanced-stats), dated July 19, 2023. Its original eight-attribute interpretation is also supported by [Bandai Namco's Intro Part 1](https://www.bandainamcoent.com/es_mx/news/elden-ring-introduction-part-1-stats). Relevant independent [Eldenpedia Stats](https://eldenring.wiki.gg/wiki/Stats) and [Weapon Scaling](https://eldenring.wiki.gg/wiki/Weapon_Scaling) pages emphasize effect- and weapon-dependent calculation.

The public source expressly describes Vigor HP milestones **40→1450, 60→1900, 99→2100**; Mind FP slowing after 60; Endurance stamina 50 versus equip load 60; STR/DEX weapon scaling approximately 20/55/80; INT/FAI/ARC broad weapon scaling 20/50/80; INT and FAI general spell scaling 60/80; Arcane spell-tool scaling 30/45. These are interpreted as **12 stat + return category rows** to avoid conflating spell/weapon/Arcane status curves. The source is a **2023 explanatory guide**, not an independently re-tested current Regulation 1.17.3 game-client curve. The numbers are conditional historical examples, not unconditional per-equipment authoritative stop points.

Boundaries: no per-stat HP/FP interpolation, damage estimates, invented weapon damage, Arcane Blood Loss status accumulation, real status proc/FP frames, user account, uploaded saves, GSC ranking/CTR claim or fabricated FAQ rich result. All content paraphrases rather than copying the publisher's writing.

## Original useful content and interaction

- One build-generated complete 12-row table, available in the initial HTML for search indexing and users without JavaScript, separated by attribute and effect. Full HTML contains source links, where the caps apply and caveats. Mobile horizontally scrollable table, keyboard focusable region.
- Original 6 short explanatory subsections and 5 user-first FAQs address Vigor HP, Mind FP, Endurance's dual outputs, Strength/Dex equipment variation, Int/Fai scaling variation, Arcane spell vs status; direct actionable links to Build Calculator, Respec, Rune and Equip Load.
- In-page no-storage/no-network input accepts one of 12 exact source categories and a whole stat value 1–99. An explicit button computes **only the number of attribute points until the next publisher-described breakpoint** or reports none remains. It never estimates marginal HP/FP/damage or generates parameter URLs.
- Title, H1, canonical, OG, structured WebPage, site navigation and index status are consistent. The article is categorized as `editorial`, **not a fabricated `WebApplication` rich-result claim**. No sponsored reviews or fake authors.

## Release gates and analytics boundaries

Build phase compiles static HTML from exactly the source-backed `public/src/soft-caps-reference.mjs` module; CI unit checks all 8 attributes / 12 categories, next-cap boundaries and fail-closed invalid or invented categories, source URL, HTML evidence, and browser functionality at 375px. The production allowlist becomes exactly **nine** URLs, preserving existing eight release URLs, with exactly six reviewed homepage cards (five calculators + reference) and six unindexed research cards. No other research noindex is lifted.

Actual search impact is unknown pending Search Console. No real top-10 SERP benchmark or refreshed market-bound Semrush is asserted. Historic 3,600 volume may NOT be treated as a guaranteed traffic forecast or US search volume.

