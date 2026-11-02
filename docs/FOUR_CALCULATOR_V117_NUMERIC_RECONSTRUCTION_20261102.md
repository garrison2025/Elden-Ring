# Four advanced calculators: direct Tarnished.dev v1.17 numeric reconstruction

**Single comparison standard:** real Tarnished.dev public v1.17 UI, observed twice in distinct Chromium sessions under the same effective inputs. This report does not substitute current-game-client validation. Its matrix command **recalculates** the narrower values using previous independently captured site fixtures; it does not claim to re-open browsers for new live snapshots. CI emits `.audit/four-calculators-v117-numeric-matrix.json`.

Run: `npm run verify:four-calculator-matrix` (network needed only to retrieve the pinned public v1.17 regulation parameters for independent spell scaling). CI invokes it in `.github/workflows/verify.yml`.

| Area | Recomputed or compared numerically | Site v1.17 parity outcome |
|---|---|---|
| Armor Optimizer | 3 actual site rank rows, each recomputed from **four individual twice-observed site armor weight/Poise fields**, matches 70/33.7, 70/33.3, 70/33.7 | **Reconstructed rows MATCH; local Top 5 algorithm NOT CERTIFIED.** The site ranks two 70-Poise sets with weight 33.7 ahead of 33.3, disproving the assumption that the site's tie ranking simply minimizes weight. Different candidate pools and 13-metric scoring semantics prevent a full optimizer comparison. |
| Damage Calculator | Three actual v1.17 Uchigatana +25 table outputs: (AR,DPS single, DPS paired) = (376,464,547); (388,483,570); (392,489,577) | **REFERENCE OBSERVED ONLY for DPS.** An independent site-equal DPS formula cannot be validated without the exact attack motion/frame table and target/NG/effect context. Copying these readouts is NOT an independent damage calculation. |
| Spell Calculator | Independently calculate 37 explicit cases across five spell kinds and six modes/contexts from pinned catalyst curves and spell coefficients | **37/37 MATCH for exactly those same-input, zero-defense source cases** (24 Pebble, 3 Great Shard, 3 Swift Shard, 3 Arc, 2 Comet, 2 charged Comet primary projectile). Other spells, catalysts, buffs, AoE and target effects remain outside established parity. |
| Build Planner | Recalculate 5 real-source talisman combinations: **8 attributes + 7 numeric fields each**, plus exact selected Godrick's Rune/INT-knot Tear eight-attribute UI outcome | **5 bounded combos + selected Rune/Tear display MATCH.** Reference Activate switches were **OFF**. Other classes, conditional gear, true activation and arbitrary derived stats remain unverified against the source UI. |

**Material fix:** the Armor comparison API and user-visible status no longer call a Poise difference an algorithm mismatch, or a matching 70 an optimizer parity PASS, when the local and site armor candidate pools are not identical. Existing exact-reference rows are still shown, but classified as reference-row matches only.

**No numerical certification inflation:** 0/4 complete engines certified to all observable v1.17 functionality. A green CI proves only the explicitly stated cases and integrity gates. Acquiring NEW directly observable reference cases and necessary equivalent input data is a separate task; never recycle old observations as new measurements.

## 2026-11-02 new REAL double-browser cross-catalyst proof

GitHub Actions [41376397795](https://github.com/garrison2025/Elden-Ring/actions/runs/41376397795) ran **10 independent fresh Chromium sessions** (five cross-catalyst scenarios × two independent passes), each asserting the exact v1.17 page version, selected spell/catalyst, Smithing +20/+25, original/final INT, and each actual result-table number. The pinned regulation parameter model independently reproduced **17/17 NEW numerical rows** at both runs (all 10 jobs green). Frozen evidence `public/src/v117-cross-catalyst-direct.mjs`. The matrix now checks **54/54** scoped scenarios, still only **five different sorcery names**.

| Spell | Catalyst | INT | Site / independent match |
|---|---|---|---|
| Great Glintstone Shard | Academy Glintstone Staff +25 | 40, 60, 80 | 442, 577, 655 |
| Swift Glintstone Shard | Academy Glintstone Staff +25 | 40, 60, 80 | 239, 312, 354 |
| Glintstone Arc | Academy Glintstone Staff +20 | 40, 60, 80 | 286, 369, 416 |
| Comet | Academy Glintstone Staff +20 | 60, 80 | Normal 728, 820; charged *primary projectile* 910, 1025 |
| Comet | Academy Glintstone Staff +25 | 60, 80 | Normal 799, 907; charged *primary projectile* 999, 1133 |

This expands actual same-input catalyst/upgrade coverage, **not** effect stacking, nonzero enemy defenses or other spells. No new licensed third-party data is redistributed; the site model remains sourced from user-loaded pinned public regulation data.

## Actual public Tarnished Poise-only FULL Top 10 (one real browser capture)

The original Chrome Actions [41279389097](https://github.com/garrison2025/Elden-Ring/actions/runs/41279389097) preserved the entire **Top 10** displayed table, not just the first three rows. The frozen verified-extract fixture `public/src/v117-armor-poise-top-ten-observed.mjs` exactly transcribes its 10 ranking/Poise/weight/armor identifiers.

Ranks 1–8 all have Poise 70 with weights `33.7, 33.3, 33.7, 33.7, 33.7, 33.3, 33.3, 33.7`; ranks 9–10 have Poise 69. We independently recomputed **7 of 10** complete piece sums from existing individual double-browser direct-site armor records. Three rows cannot be reconstructed with this local catalog: #7 Ansbach's Manchettes, #9 Steel Gauntlets / Divine Bird Warrior Greaves, #10 Divine Bird Warrior Gauntlets. The public webpage now shows the **exact observed Top 5** explicitly separate from the **locally computed Top 5**. This does not certify the unpublished tie-break score or rank order for arbitrary conditions. The reference site Full Top10 display was captured in one browser run, so its **ranking** is source-observed once rather than independently twice validated.

## Two NEW actual sorcery names, double live Chrome, independently published coefficients

[Source run 41377415394](https://github.com/garrison2025/Elden-Ring/actions/runs/41377415394) captured both spell selection & +25 Astrologer staff & INT60/80 twice for Magic Glintblade and Night Comet, normal AND charged. Separate coefficient sources: [Magic Glintblade](https://eldenring.wiki.gg/wiki/Magic_Glintblade) 182/230%, [Night Comet](https://eldenring.wiki.gg/wiki/Night_Comet) 230/276%. No coefficient fitted to Tarnished.dev.

| Spell | INT | Observed normal | Observed charged | Independent calculation |
|---|---|---|---|---|
| Magic Glintblade | 60 | 491 | 621 | Both match |
| Magic Glintblade | 80 | 557 | 704 | Both match |
| Night Comet | 60 | 621 | 745 | Both match |
| Night Comet | 80 | 704 | 845 | Both match |

**Now 62/62 exact scenes across seven DISTINCT spell names.** v1.17 site does not expose real enemy-defense controls or spell casting/timing and other buffs, so nonzero targets and arbitrary active effects remain UNVERIFIED.

## Critical correction: historical Rune/Physick selected-only scene is superseded

The old 41368151680 selected-only screenshot claimed Rune/Physick +5/+10 while both Activate toggles were unchecked. Later direct **TWO-BROWSER** actual click evidence [41376804251](https://github.com/garrison2025/Elden-Ring/actions/runs/41376804251) clearly yields OFF/OFF -> original Wretch10 unchanged, OFF/ON -> INT20, ON/OFF -> eight stats15, ON/ON -> seven stats15 plus INT25. Therefore the earlier selected-only reference cannot count as same-input MATCH and has been retired as **SUPERSEDED_CONTRADICTED**; no user-visible Build output continues to present its +5/+10 when both toggles OFF.

Four exact activated reference states (8 stat fields, HP, FP, Stamina, Load and two defenses) are modeled and tested. Arbitrary other equipment, other Runes and Tears, and durations are still not source-certified.
