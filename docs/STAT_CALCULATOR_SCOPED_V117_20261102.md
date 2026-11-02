# Stat Calculator scoped v1.17: build, reference evidence and SEO release gate (2026-11-02)

## Why this URL is independently valuable
- Target three archived US core queries: elden ring stat calculator (historical US Vol 480 / KD 16), elden ring stats calculator (170 / KD 18) and elden ring stat calc (90 / KD 18).
- One coherent intent /stat-calculator/: **numerically compare derived base vitals for two eight-attribute Wretch allocations**, including HP, FP, Stamina, max equip-load DISPLAY values, level, and real +1/+5/+10 marginal changes. /soft-caps/ answers where broad breakpoints are; it is not itself a stat calculator.
- Historical estimates must not be described as current GSC traffic or impressions. Do not add three URLs for three synonymous searches.

## Frozen numeric provenance
- Existing module: public/src/v117-base-vitals-direct.mjs contains four **90-value** numeric arrays for VIG/MND/END 10..99 as transcribed from public **Tarnished.dev v1.17** Wretch single-axis, no-gear, no-buff browser observations.
- Original independent CI browser-capture run: https://github.com/garrison2025/Elden-Ring/actions/runs/41281685407
- New wrapper: public/src/stat-observed-calculator.mjs reads those exact arrays. No interpolation, polynomial approximation, values guessed for 1..9, or external runtime API.
- If VIG/MND/END is below 10, output is not supported; the *published input UI* intentionally constrains all eight Wretch attributes to 10..99. This does **not** imply the game globally forbids values below 10.
- Source readout sample: VIG 10 -> HP 414, 40 -> 1450, 60 -> 1900, 99 -> 2100. These are **source-site observed** numbers, not independent game-client goldens.
- A Wretch single-axis snapshot is classified DIRECT_ONE_AXIS. Arbitrary mixed attributes calculated from the separately observed curves are COMPOSED_PER_AXIS_UNVERIFIED. The status is displayed in UI; it is *not* a claim of independent mixed-build validation.

## Functional acceptance in this PR
- Eight editable attributes per side (Snapshot A/B), baseline Wretch 10; meaningful numerical before/after comparison for four separately observed base-vital fields; Wretch-equivalent level from the existing validated eight-attribute class-level function.
- Change previews for +1 / +5 / +10 (capped at 99), using exact arrays and showing no fabricated STR/DEX/INT/FAI/ARC combat values.
- Mobile-oriented two-to-one column layout; keyboard number inputs, explicit labels, live feedback, clear error on unsupported user input.
- Static crawl-readable introduction, four source-checkable HP examples, direct source link and explanation of unmodeled mechanics.
- tests/stat-observed-calculator.test.mjs checks **every 10..99 numeric point** for each observed output, false values, visible noindex and distinct source status.
- This is **not** yet a complete production release: full mixed-build and game client parity are separate acceptance gates.

## Before publishing / indexing
1. Revalidate recorded 10..99 arrays against the exact public v1.17 UI same inputs; make source snapshots/artifacts retrievable and check reuse rights/license for publishing site-derived numeric data.
2. Capture same-input mixed Wretch profiles at representative VIG/MND/END values and different original classes. Extend below 10 with independent raw UI observations, not interpolation. Cover any equipment/passive effects claimed by the future final page.
3. Verify Wretch-level and displayed one-decimal equip-load rounding are correctly labeled; do not feed rounded max equip-load into exact roll-tier formula.
4. Run npm run check, Chromium browser smoke on mobile/desktop, HTML/canonical/headers/sitemap checks; record CI IDs and screenshots.
5. Only after evidence + legal/data + SEO review add **one** stat-calculator to RELEASE_INDEX_ROUTES and SEO_PAGE_INTENT, update related tests and audit. Until then keep noindex (including Cloudflare X-Robots-Tag) and do not count the three US keywords as published index intent.
6. Keep the other **23** blocked core keywords in Weapon AR (12), Weapon Compare (3), Damage (5), Armor (2) and Spell (1) gated on their own complete user-task/data tests. Current unapproved core total remains **26**.

Do not accidentally equate a GitHub green test or comparator-site agreement with certified in-game Regulation 1.17.3 values.
