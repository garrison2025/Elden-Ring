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
