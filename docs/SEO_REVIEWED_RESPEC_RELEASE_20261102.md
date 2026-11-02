# SEO keyword coverage and original Respec release — 2026-11-02

## Evidence and counts

- The source remains `docs/BUILD_SPEC_V2.md` §10, itself derived from the owner's 2026-10-30 keyword research. An exact programmatic count and separate full markdown matrix retain **67 US core tool terms and 63 auxiliary terms whose country is unspecified**. No new search volumes, current KD, rank positions, GSC clicks or competitor revenue have been invented. Detailed row-by-row record: `docs/SEO_KEYWORD_COVERAGE_130_20261102.md`.
- The 67 core terms resolve to exactly these main intents: 21 Build, 15 Weapon AR/Compare, 5 Damage, 13 Level/Rune, 5 Stats/Class, 7 Armor/Equip and 1 Spell. **41** core terms map to already published Build/Rune/Class/Equip tools. **26** remain non-indexed or require a truly different working tool with verified usable data.
- Original user-provided *auxiliary* keyword `elden ring respec` has historical **Volume 880 / KD 22, market UNDISCLOSED**, originally mapped to `/soft-caps/` in the snapshot. This release **does not alter that historical source row**. It separately recognizes a unique, demonstrably useful `/respec-planner/` intention: redistribute the **same level's** earned attribute budget, not allocate *new* levels or claim a soft-cap growth curve. Do not re-label the auxiliary volume as US demand.

## Respec page's independently useful main content

The new public `/respec-planner/` is a real calculation rather than a duplicate Build Planner keyword doorway:

1. The player chooses one of the **ten** base-game origins by default; any two extra-content origins require a deliberate checkbox. A URL for extra content must explicitly contain `extra=1`; never silently grant access solely from editable share query text.
2. Current and proposed **eight full attributes** must obey the starting class's source vectors and 99 caps. Real `compareRespec` and `buildLevel` calculations compare original and planned level, reveal whether the entire earned budget was used, and block invalid handoff to the full Build Planner.
3. Original, accessible static HTML contains three **independently recomputed** examples: Wretch 11→11 with five points STR→DEX; Samurai 50→50 with eight points END→STR; Samurai 50→51 over by one. Each sample shows all eight source/effect stats and one-click fills the live calculator; zero fake AR, best-build meta claims, third-party text/illustrations, logs or paid API.
4. User instructions cover whether the starting origin changes, whether extra points/levels are granted, why a proposed plan cannot be confirmed if under/over budget, and how a game-side rebirth differs from checking a plan. The `Rennala / Larval Tear` paragraph is cited to [Eldenpedia Rebirth](https://eldenring.wiki.gg/wiki/Rebirth); the page does NOT assume an item is in the player's inventory or that their game has unlocked the event.
5. Direct contextual links connect Home, Build Planner, Class Optimizer and Rune Calculator to the independently useful Respec tool and back. There are no extra indexable share params; self canonical remains `/respec-planner/`, sitemap inclusion is exactly one URL, not thousands of per-stat generated pages.
6. Static `WebApplication`, `WebPage`, `BreadcrumbList`, OG and Title/H1/description are emitted by the **existing reviewed build system** under the same no-ratings/no-invented-author rule. A release allowlist opens precisely **eight** reviewed pages on Cloudflare **main**, while all previews remain globally `noindex`, and unreviewed weapon AR, Armor, Damage, Spell and other research remain withheld with noindex headers.

## Independent acceptance

- `tests/seo-keyword-coverage-and-respec.test.mjs` tests exact 130 row source/report parity, both same-level worked cases and deliberate over-budget case, 24 static attribute rows, fallback guards, unreviewed content access, and the eight-route allowlist.
- Existing release, metadata, page content, artifact, technical audit and browser regression tests have been revised to expect only **one added reviewed route**, not mass-published keyword synonyms.
- `scripts/verify-deployment-artifact.mjs` refuses a production artifact whose Respec HTML lacks the source-checked three-example section, full attribute tables or optional-origin gate.
- The real Chromium regression checks all three samples, a 10-class base default / 12 with opt-in, correct under/over budget and page width at 375px. Independent other calculator/weapon research tests remain unchanged.
- GitHub branch tests and **actual Cloudflare main revision** must independently match before any "live" claim; search engine actual indexing still requires Search Console verification.

## Next blockers are not silently counted as SEO finished

- `/stat-calculator/` owns three US core stat queries but must deliver separately validated derived HP/FP/Stamina/equip-load curves. The existing Build/Class/Respec level maths must **not** be copied into a fake new page.
- Weapon AR (12 core), Weapon Compare (3 core), Damage (5 core), Armor (2 core), Spell Scaling (1 core) need their respective game model, legal source reuse and release gates. Preserve all `noindex` flags until separately cleared.
- The other 62 auxiliary terms are potential guide/browser topics, **not 62 approved pages**. Many require real item sources, unique user tasks or manual authorial judgment.

## Google guidance used

[Creating helpful, reliable, people-first content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content); [Spam policies](https://developers.google.com/search/docs/essentials/spam-policies). Focus on functional, original main content rather than many automatically generated thin keyword URLs.

> This is **keyword coverage and one fully developed, reviewable new landing page**, not a claim that all 130 search terms rank, or that 26 blocked terms have become indexable. GSC, SERP page-level ranking evidence and custom-domain decisions remain separate work.
