# Endurance target / roll planning on existing Equip Load page — 2026-11-03

## Why this is the next SEO enhancement instead of repeated numeric research

The historical source-specific user keyword table contains **elden ring endurance calculator**, US estimated volume **90/month**, KD **25**, originally assigned to **/equip-load-calculator/** (row 66 of the frozen 67-core list). These are **historical third-party estimates**, not a fresh November 2026 query, Search Console clicks, or site traffic.

Before this feature, the indexed Equip page could only verify a player's CURRENT roll tier using TWO manually entered in-game values: equipped weight and actual maximum load. It could not help a player who already knows a prospective gear weight ask "approximately what Endurance should I aim for?". Adding this genuinely different user workflow **inside the SAME indexed URL** prevents thin or duplicate doorway pages.

The limited **/stat-calculator/** was reviewed but is **not** released in this change: its independent reference dataset covers 10–99 VIG/MND/END only from a Wretch/no-gear single-axis sweep, not lower attribute values of other starting classes; its full mixed-character and reuse rights are not cleared. We keep its existing noindex. No new damage or AR verification, no republishing new third-party corpora.

## Actual implementation

- Pure module `public/src/equip-endurance-target.mjs` reads the **same original 90 existing 10–99 source-site displayed max-equip-load numbers** (`v117-base-vitals-direct.mjs`), recorded in public v1.17 Chrome source workflow [41281685407](https://github.com/garrison2025/Elden-Ring/actions/runs/41281685407). No new sampling performed, no guessed Endurance <10 or >99, no new model fit.
- Given user-entered equipped weight (0–999, max 2 decimal places) and target **Light (<30%)** or **Medium or lighter (<70%)**, returns the *first sampled Endurance* where the reference displayed max load with an additional **0.1 equipment-weight unit planning buffer** meets the strict target. This avoids presenting a rounded source display as the internal game threshold. The buffer is NOT a guarantee of any actual game tier.
- Strict boundary computation uses integer hundredths/tenths, no binary floating comparison at exact equality (e.g. 14.43 = 30% of buffered 48.1 must fail at END 10).
- A no-candidate result reports **outside the sampled 10–99 range**, not an invented Endurance100 or an assertion that buffs could not help.
- Separate on-page interface intentionally does not change original `#gear-weight`, `#max-load`, current tier, equipped gear slots, saves, URL state or runtime data. Nothing is uploaded/saved. Existing actual-state checker remains authoritative for user-entered game values.
- Static HTML generated at build time by `scripts/equip-endurance-seo.mjs`, using the SAME function, provides four original readable examples and three explanatory paragraphs on Endurance, one-decimal source precision and excluded game effects. Does not rely on JavaScript for search bots to see those examples. Source link retained.
- Added usable 375px mobile responsive layout, accessible table scrolling, input errors and stale-output invalidation.

## Example outputs — v1.17 displayed-source planning ONLY

| Equipped weight | Goal | First sampled Endurance | Reference condition |
| ---: | --- | ---: | --- |
| 14.0 | Light | 10 | buffered display max 48.1; 30% cap = 14.43; 14.0 below |
| 21.0 | Light | 24 | display max 70.4, buffered max 70.3; 30% cap 21.09; END23 below desired tier |
| 60.0 | Medium | 37 | display max 86.8, buffered max 86.7; 70% cap 60.69 |
| 50.0 | Light | none in 10–99 | highest observed display max 160; buffered max 159.9; 30% cap 47.97 |

All outputs carry `observedClientGameRollTier:false`. These are not proof of current game-client Regulation 1.17.3 parity or of load modifiers from Talismans, Great Runes, Physick, buffs, weapons, armor etc.

## Deployment and release boundaries

- Historical core keyword list remains exactly 67 US core plus 63 auxiliary, without changing original values, source market, or unrelated status.
- Production reviewed route count remains **10**, sitemap unchanged except normal regenerated build metadata; **/equip-load-calculator/** retains its existing single canonical URL and WebApplication schema.
- **/stat-calculator/** and other research pages remain `noindex`. No new URL, server, paid API, scheduled job, icon, copied game art, or separate paid asset.
- Unit and Chromium smoke cover strict boundaries, no-data returns, static case generation, independent manual input isolation and 375px responsive horizontal scroll. CI green and exact Cloudflare deployed SHA are required before claiming completion.
