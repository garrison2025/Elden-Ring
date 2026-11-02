# Google organic SEO: Level/Rune high-intent on-page release — 2026-11-02

## Decision from the approved PRD

The user-supplied `Elden_Ring_Tools_完整建站方案_V2_强化版_20261030.md` §10.4 contains **13 Level & Rune tool keywords**, all deliberately mapped to `/level-rune-calculator/`, not to 13 individual URLs. Historical Semrush snapshot values included `elden ring level calculator` US volume 1,000 / KD 13, `elden ring rune calculator` US volume 720 / KD 9, `rune calculator elden ring` volume 320 / KD 11 and `elden ring runes per level calculator` volume 70 / KD 5. These are user-provided, dated research observations, NOT newly queried live Semrush estimates, guaranteed traffic, or current Google ranks. Do not invent current KD.

## Observed current competitor features, not implied ranking

A fresh English-language page inspection found independently published level-cost tables and next-level versus lifetime-cost explanation on [Tarnished Forge](https://tarnishedforge.com/level-calculator?to=150), [Infinity Calculator](https://infinitycalculator.com/gaming/elden-ring-level-calculator), and [Gamertag Mythras](https://gamertagmythras.com/blog/elden-ring/elden-ring-rune-cost-per-level). These pages demonstrate a plausible *user intent* for reading a level-cost chart alongside an interactive level calculator. The sampling was not a controlled Google US top-ten capture; no position/traffic/KD claims follow.

## Implementation (one canonical for 13 keywords)

1. Keep the **one approved URL** `/level-rune-calculator/` canonical. Update the visible H1, page title and meta description to make 'Elden Ring Level Calculator', 'Runes Per Level', 'rune cost' and the 1–713 support scope understandable, not keyword stuffed. Update reviewed JSON-LD/OG summary to match.
2. Add an **original static 25-milestone table** to this URL: level reached, rune cost of *next* level, and total runes spent from level 1. Generate all cells from the existing exact `public/src/core.mjs` functions at build time, before SEO metadata and navigation injection. No copied competitor tables, API or client-side rendering dependency.
3. User-facing differentiation: explicitly separate 'level 150 → 151 costs 153,680' from 'level 1 → 150 cumulative cost 7,112,459'. Table includes the level-713 MAX boundary and cumulative 1,692,566,842. These figures are conditional math from the community-documented formula, not independent in-game 1.17.3 screenshots.
4. 'Use level 150' buttons send the 1→150 target into the *existing* calculator with its own validation and output; the action does **not** generate parameterized links. User can then enter their own current level, rune budget, and optional rune yield. The chart remains accessible if JavaScript is off; buttons need JS and have clear labels.
5. Original contextual internal links from homepage, Build Planner and Class Optimizer to this chart (`#rune-level-chart`), while keeping the homepage broad as the navigation entity. Search-intent ownership remains singular; no thin URL proliferation or duplicate keyword doorway content.
6. Mobile: a horizontally scrollable table with a keyboard-focusable region and touch-size action buttons, not a table overflowing the page at 375px. No animation, no new persistent storage or third-party scripts.
7. Preserve all existing seven production index routes, preview/noindex gates, research route HTTP `X-Robots-Tag`, sitemap boundaries and unchanged validated game-data snapshots.

## Unit, real browser and deployment gates

- Unit tests compare all 25 rows with `runeCostForLevel` and `runeRange` (not against manually copied table cells) and assert known endpoints 673, 829, 100,998, 153,680, 7,112,459 and 1,692,566,842.
- Verify static dist HTML contains the entire chart and no unexpanded placeholder in both preview and production fixture builds; no new sitemap URLs and the existing seven-route canonical list is unchanged.
- Real Chromium smoke loads the chart, checks level 125/150/713 exact DOM values, clicks the 150 row and verifies the actual interactive calculator produces 7,112,459 and no new query string; 375px screen has zero document overflow, table scrolls itself.
- Keep tests for the previously documented 50 exact source-site v1.17 AR comparisons and maintain the distinct current-regulation accuracy caveat.

## Google guidance and validation limits

- [Google's people-first content guidance](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) specifically recognizes interactive calculators and unique original work; this chart adds usable, accessible main content rather than decorative SEO copy.
- [Google crawlable link guidelines](https://developers.google.com/search/docs/crawling-indexing/links-crawlable) recommend descriptive standard `<a href>` links; this PR uses them for the three contextual internal links.
- [Google crawling FAQ](https://developers.google.com/search/docs/crawling-indexing/troubleshoot-crawling-errors) notes new or updated pages may take days or longer to be reflected in Google; submitting the same sitemap repeatedly is not a ranking strategy.
- Opening an indexable page, passing tests, a title update, and a sitemap do not guarantee Google indexing, ranking, clicks, or any ad revenue. Google Search Console query, page and index data remain necessary for the next experiment.

## Next evidence-led opportunity

After a verified Cloudflare deploy: inspect GSC `Search results > Pages` and Queries for `/level-rune-calculator/`, including impressions, CTR, position and the 13 target terms. Change snippets and internal anchor text only in response to real query/intent fit. The separate `weapon-ar-calculator` and `damage-calculator` continue `noindex` until their individual data-source rights and scope gates are approved. Do not treat a user's satisfaction with selected calculations as proof of all possible combat data or rights.
