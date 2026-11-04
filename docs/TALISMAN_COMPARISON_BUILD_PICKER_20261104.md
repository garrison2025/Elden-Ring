# Talisman comparison and Build equipment selector | 2026-11-04

## Delivery: source-bounded functionality, not a new keyword doorway

- **/talismans/**: add a 14-by-14 interactive comparison using the **already-bundled fourteen** independently double-observed Tarnished.dev public-v1.17 Wretch-10 *one-talisman-at-a-time* snapshots. A & B display the eight individual attribute deltas, HP, FP, stamina, discovery, max equip load and each talisman's own weight. B−A is the difference of two independent site readings. It is **not** the result of equipping the pair or a prediction for another Build.
- **/build-planner/**: equip exactly one of those 14 named talismans into the first empty slot by explicit user click. Preserve all other weapons, armor, talismans, spell names, great-rune/tear names, content settings, class and attributes. Reject duplicate items, already-conflicted drafts, incompatible documented families and four full slots. Never silently evict an equipped talisman, change the source number, or add isolated numerical buffs to arbitrary builds.
- Link from the reference page to the original Build tool, and from the Build's selector back to the reference page **in another tab**, keeping the unsubmitted Build form visible.
- The historical 87-item community talisman roster remains a distinct **opt-in** source with incomplete/current-patch-uncertified effects. It is not mixed into the fourteen independently observed numeric rows.

## Evidence and quality limits

The fourteen reference rows and their two independent Chromium job IDs live in `public/src/v117-talisman-isolated-{part-a,part-b}.mjs`; provenance is also described in `docs/TARNISHED_V117_FOURTEEN_TALISMAN_DOUBLE_READS_20261101.md` and the source workflow at https://github.com/garrison2025/Elden-Ring/actions/runs/41290440069. These are source-site observations, **not current Regulation 1.17.3 game-client certification**, permission to re-use any third-party proprietary content, or proof of any combined-item arithmetic. The compatibility model reads its own directly observed vs independently documented restrictions; it does not promote documentation-only rules into live numeric goldens.

The Build picker uses the existing four-slot equipment model and its manual weight provenance: individual observed item weight may contribute to a known subtotal, but an invalid combination blocks exact equipped-load totals and roll tiers. Do not apply isolated HP/FP/defense/attribute changes to Build or AR without exact same-input combined evidence.

## Keyword and SEO contract

- Strengthens existing historical keyword intents `elden ring talismans` and `best talismans elden ring` through authentic, interactive source-limited comparison. This **does not** manufacture a performance-tier ranking, top-10 recommendations, or completion of the 87/current-game talisman compendium.
- **No new URL** and no increase in sitemap or index count. Preserve the existing 27 user pages and 5 noindex research tools in the production configuration. Original 67+63 research rows, Volume, KD, country assumptions and canonical mappings are untouched.
- Search Console impressions, clicks, indexed URLs and ranking effects were **not** measured during this PR. A successful frontend build is not evidence of Google search growth.

## Release regression checklist

1. `npm test` checks 14 exact observed candidates, A/B delta math, duplicate/same-tier/full-slot rejection, input validation and that original equipment snapshots are not modified.
2. `scripts/smoke-keyword-hubs.mjs` checks two distinct selected names render 14 rows, identical selection refuses comparison, comparison causes no third-party fetch, and mobile 375px has no page overflow.
3. `scripts/smoke-browser.mjs` checks that the Build user explicitly adds an observed talisman, retains all preexisting weapon/armor data and original character stats, rejects duplicates and mutually excluded Radagon tiers, and can clear the draft without breaking earlier tested workflows.
4. Keep existing SEO, version/scope, accessibility and standard build CI checks. Only merged and independently confirmed deployed code is a live feature.
