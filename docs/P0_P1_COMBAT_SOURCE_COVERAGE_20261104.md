# Elden Ring P0/P1 data coverage and provenance — 2026-11-04

## What was actually implemented

- Weapon AR: statically rendered **14 individually named published Regulation 1.17.3 weapon AR reference rows** from the existing `CURRENT_REFERENCE_SAMPLES` list. Those are source-site values with a documented full-upgrade, neutral-affinity one-handed, at-least-10-stat baseline. Zero independent game-menu screenshots and zero current-patch game-client goldens are available.
- Damage: **four v1.17 archived public source-site Uchigatana hits**, local integer motion-stage parity for those exact input scenes, and disclosure that target defense reactivity, DPS frames and the source's actual rounding internals are not demonstrated.
- Weapons: 487 previously bundled references now support user-supplied **STR/DEX/INT/FAI/ARC one-handed requirement filtering**, maximum weight filtering, and sorting. Explicit source requirement/weight conflicts are excluded from the relevant filters even if some record retains a candidate numeric value. Unknowns are not zero. No new Weapon AR regulation curves were invented.
- Talismans: 14 source-site independently observed single-item stat rows remain separate. Users can optionally download a pinned **87-record historical community talisman name/effect** roster into their own browser and search it. This is not all Regulation 1.17.3 talismans; no complete stacking algorithm is supplied.
- Spells: seven independently modeled v1.17 sorcery coefficients remain independent. Users can optionally download **71 sorceries + 98 incantations** from a pinned historical community roster and search by type, name, source FP, slots, or user stats. Missing requirement arrays stay unknown; Black Flame and Ranni's Dark Moon legacy-vs-public-1.17.3 FP disagreements are flagged, not silently patched.

## Source provenance and use limitations

- Official App 1.17.2 / Regulation 1.17.3 notice (20 Oct 2026):
  https://www.bandainamcoent.com/news/elden-ring-tarnished-edition-patch-1-17-2
- Official patch 1.17 balance changes:
  https://en.bandainamcoent.eu/elden-ring/news/elden-ring-patch-notes-version-117
- Current separately published 1.17.3 AR / FP comparator:
  https://almanauts.com/eldenring/weapons/
  https://almanauts.com/eldenring/spells/
  Evidence is website-derived. It has not been independently reproduced from the actual current game client.
- Older historical pinned community JSON:
  https://github.com/deliton/eldenring-api/tree/3d9cefcfcda7066796b9553825449039c2073926/api/public/data
  Roster JSON is **not bundled**. Each of the 87, 71, 98 source files is only requested after a user clicks a load button; the implementation parses bounded name, FP, slots, requirements and short textual effect fields only, and does not copy upstream art or lore descriptions. That architecture does **not** establish legal redistribution rights or source data accuracy. Rights review remains open.
- Archived v1.17 damage source: https://github.com/garrison2025/Elden-Ring/actions/runs/41379244818

## Critical outstanding P0 / P1 acceptance gates

1. **Real game verification**: screenshot/transcribed current App 1.17.2 / Regulation 1.17.3 actual equipment AR and attack damage matched to full character, upgrade, affinity, grip and target; independent review, repro steps and version markers.
2. **Formula coverage**: special weapons, current 1.17 balance exceptions, offhand/two-handing, status, buffs, split damage, per-move defenses and frame-based DPS remain evidence-gated. The site does not claim certified current-patch values.
3. **Complete inventories**: 487 historical weapon/shield records do not imply all usable field parameters. The 87 talismans and 169 spells are partial historical rosters, not exhaustive present-day game lists. Seven build examples are only attribute vectors, not complete best-build gear guides.
4. **SEO**: site index policy remains 27 public search-ready routes and five developer-only `noindex` research URLs, with unchanged canonical origin. Google indexing, search impressions, clicks and rankings still require actual Google Search Console evidence.
5. **Deployment**: merge/Cloudflare live deployment must be separately verified; this report does not itself certify the production domain was updated.

No paid APIs, account logins, CDN images, rented backends or automatic external source fetches are introduced.

## 2026-11-04 follow-up: direct source-to-source benchmark control

- The AR page now exposes a **user-triggered** 14-case comparison. Click the existing *Load public v1.17 data* control first; then click *Compare 14 cases to my loaded v1.17 source*. A local Web Worker independently calculates all 14 source-published current-reference cases through the already existing conversion/AR pipeline, and displays published 1.17.3 AR, calculated v1.17 source AR, delta and mismatch reason. It does **not** certify that the game client's 1.17.3 regulations match the downloaded v1.17 data. Fictional demos and user-imported JSON cannot invoke this cross-source comparison.
- The offline unit tests assert that source mismatches are visible, provenance flags stay false, and no in-game screenshot or current game client parity is inferred. The existing pinned-source GitHub Actions audit now retains an anonymous 14-case numerical report (ID and totals only, no raw weapon table) as a downloadable build artifact.
- Damage search page now visibly displays **both** the archived Slash Defense 100 case (4/4 rounded-stage website matches; continuous stage 3/4) and the independently twice-observed Slash Defense 150 case (**0/4 site-vs-model agreement** with deltas -31/-31/-40/-47). The v1.17 source website did not update the four displayed hit figures as the Slash field changed; that is a recorded **website behavior discrepancy**. It does NOT show that actual in-game hits were unchanged, that the game uses a different defense formula, or that either model passed current-version certification.
- The explicitly unsatisfied P0 gate remains: **0 reviewed game-client screenshots** with actual App 1.17.2 / Regulation 1.17.3 values and source-legal coverage. Upgrades to formula accuracy must await source-independent same-input actual-game evidence, not merely older website output comparisons.

## 2026-11-04 current-website rounding investigation — PR #256

An actual GitHub Actions run re-downloaded and validated the pinned v1.17 public-regulation JSON **in CI memory** and recomputed 14 fixed named AR benchmarks. We did not alter their external published values.

| Sample | Original v1.17 sum-then-floor | Alternative floor-each-damage-type | Separately published Regulation 1.17.3 website |
|---|---:|---:|---:|
| Rellana's Twin Blades | 702 | 700 | 700 |
| Treespear | 612 | 611 | 611 |
| Ancient Meteoric Ore Greatsword | 718 | 717 | 717 |
| Other 11 cases | All match published individually | All match published individually | Same |

- Original v1.17 website-style total `floor(sum(raw damage types))`: **11/14** align.
- Alternate component-style total `sum(floor(raw damage type))`: **14/14** align.
- All three mismatches are therefore numerically explained by the floor sequence **on those fixed inputs**, without rewriting any weapon base damage or reinforcement parameters. This is a *cross-publication* calculation agreement, **not** a certification that either 2026 game client or every weapon build uses this formula.
- The public current-version methodology describes per-damage-type flooring: https://lorearmory.com/eldenring/ar-calculator/.
- Current publicly catalogued patch notes show no tracked numeric param changes from 1.17.1 to 1.17.3: https://almanauts.com/eldenring/patches/1-17-3/. This cannot prove every formula or projectile/game effect is unchanged.
- The user-facing calculator now displays **both** rounding methods with separate headings and never silently changes the original older-source arithmetic.
- The source audit fails closed if the fixed 14-pair per-component reference agreement changes. This is a **site-to-site evidence gate**, not the independent game-client acceptance gate.
- **Actual-game screenshot evidence remains 0**, and neither global live-game accuracy nor source rights has been approved.

## 2026-11-04 follow-up: one-field Defense sensitivity on the live Damage Calculator

The manual Damage page now has a **controlled one-axis Defense A/B** tool, distinct from its older full Target A vs Target B editor. It imports precisely the currently entered five AR channels, actual selected physical style, motion, eight defense/negation input pairs, manual multipliers and attacks-per-second. One **chosen defense** value is replaced in an isolated calculation without mutating those values.

- It uses the exact same `calculateManualDamage` routine as the main calculator, once for baseline and once for the alternate value. Results show both total hit estimates, B − A, and **all five attack-type channel contributions**. There is no magic scaling or upstream enemy data fetch.
- A Slash hit changing *generic Physical* defense is correctly unchanged in this local model; changing its actual **Slash** defense lowers the predicted hit under the specified 376-AR example. This is a model routing invariant, **not evidence** of the competing source website's internal behavior or the actual game client's hits.
- Every manual input edit invalidates the old A/B output; invalid field values reject the whole output, not silently repaired defaults. The optional benchmark/SEO index policy is unaffected. The independent current-game evidence workflow remains the only path for later validating real combat readings.
- Automated tests include single-axis isolation, non-mutation, split damage, wrong-channel immunity, monotonicity, invalid inputs, stale UI changes, 375px viewport and unchanged main Calculator defaults. No paid API, login, data storage, gameplay screenshots or third-party dataset is added.

Source ordering: https://eldenring.wiki.gg/wiki/Stats and https://eldenring.wiki.gg/wiki/Enemy_Stats . This implementation has **not** obtained even one independently reviewed App 1.17.2 / Regulation 1.17.3 game-client damage golden. P0 full accuracy certification remains open.
