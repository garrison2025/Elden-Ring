# Weapon Compare — independent, source-scoped v1.17 preview (2026-11-03)

## Previously approved keyword intent, unchanged historical data

Three archived US P0 queries from docs/BUILD_SPEC_V2.md §10.2 and docs/SEO_KEYWORD_COVERAGE_130_20261102.md:
- elden ring weapons comparison: US Volume 40 / KD 18 / Tarnished estimated traffic 5.
- elden ring weapons comparison table: US Volume 70 / KD 19 / Tarnished estimated traffic 4.
- elden ring weapon comparison table: US Volume 40 / KD 26 / Tarnished estimated traffic 3.

These values reflect the user's older Semrush evidence; they are not current GSC clicks, current search rankings, verified site traffic or forecasts. All three terms resolve to ONE canonical candidate: /weapon-compare/. The original SEO approval count remains 41 of 67; unapproved core remains 26, including these 3, until a release review.

## Why this is not a duplicate AR landing page

The existing /weapon-ar-calculator/ gives one selected weapon's individual nominal AR and a search/ranking workflow. This new standalone tool handles 2–4 explicitly selected, source-exact weapon/affinity/upgrade configurations simultaneously, sharing one character's five offensive stats and grip mode; it shows one table with five separate damage components, unmet requirements, per-column upgrade, deltas from A and a shareable configuration-only URL. It does NOT recommend real PvE/PvP damage winners from nominal total AR.

## Implementation and reuse

- Core: public/src/weapon-compare-sourced.mjs; reuses describeLocalWeapon() and calculateAr() exclusively, with strict input validation and no interpolation of missing upgrades. Existing Worker now handles comparison-variant and comparison-multiple commands.
- UI: public/weapon-compare/index.html and public/src/weapon-compare-app.mjs; responsive 375px+ interface, source-defined upgrade choices, up to 4 cards, accessible labels/feedback and horizontally scrollable comparison results.
- Data: explicitly user-clicked pinned public v1.17 JSON through existing downloadV117Source(), verified 3,296 source variants. Data goes directly from source to visitor browser memory/Worker: not committed into the website, not sent to our server, not auto-fetched on navigation, no paid API. Additional licensing review still applies.
- Untrusted input: all source names displayed with textContent, never innerHTML; shared URL bounded and checked AFTER user-clicked source selection. Shared query links contain no numerical database or executable content.
- Source tag: third-party v1.17 parameter research. Does NOT certify Regulation 1.17.3 gameplay or current game-client values. Variant family, reinforcement track, component status, and unmet requirement warnings are source-scoped only.
- Comparison between two upgrades of one exact weapon is intentionally legal as a different configuration; comparing identical name+upgrade twice is rejected.

## CI acceptance and truth boundary

- tests/weapon-compare-sourced.test.mjs tests 2/3/4 entries, per-column equality with independently called existing calculateAr(), one/two handed including paired grip, mixed damage components, unmet attributes, invalid source selection and upgrades, noindex and explicit source-click boundary using independently fictional source data.
- scripts/smoke-browser.mjs adds a genuine browser network comparison: a user click loads pinned v1.17 public JSON, then compares Standard Uchigatana +0 vs +25 on shared STR40/DEX40/INT10/FAI10/ARC10 in 1H. Historical individual AR control expectations: 172 and 491; expected delta +319. Also checks the preview noindex and mobile page-width boundary.
- Automated parity of those narrow settings establishes only corresponding v1.17 website/source consistency; does not imply all 3,296 variant/upgrade combinations have been verified twice in the real game client.
- New route deliberately NOT in RELEASE_INDEX_ROUTES / SEO_PAGE_INTENT / sitemap. Published preview response must remain HTML noindex plus Cloudflare X-Robots-Tag noindex.

## SEO release blockers, before approval

1. Independently validate at least representative 2–4 weapon side-by-side same-stat source/browser rows covering normal +0/+25, Somber +0/+10, multiple affinities, 1H/2H and requirement failures, with frozen evidence IDs and a second browser pass.
2. Check game-version consistency and the precise scope/limitations of the reference site; do not translate site parity into current in-game accuracy.
3. Review allowed public use and download of third-party/game parameter data and descriptions; the upstream program's license does not automatically license all third-party game data.
4. Confirm desktop/mobile UX, keyboard and screen reader behavior, source-downloading failure states and static content quality.
5. Only after these gates, add /weapon-compare/ as exactly ONE reviewed canonical route with accurate schema/metadata and sitemap, and update counts. No duplicate keyword doorway pages.

Remaining unapproved intent counts: Weapon AR 12, Weapon Compare 3, Damage 5, Stat 3, Armor 2, Spell 1 = 26. The correct progress metric is verified, index-eligible distinct tasks, not the count of HTML files.
