# 2026-11-02 · Four advanced calculator implementation and independently verified five-spell expansion

## What was actually changed (not an audit reprint)

This PR changes executable calculations and UI in **all four** advanced feature modules. These are not claims of complete current-game-client parity. Baseline 487 weapon/568 armor records and 24 old Pebble scenes are not re-audited.

### Armor Optimizer

- The 13-metric, four-slot weighted Top 5 solver remains locally exact: 24 **new deterministic randomized** combinations of signed damage negation, Poise, resistance, light/medium/heavy strict weight limits and mixed minima/maxima are checked against an **independent full Cartesian exhaustive enumeration**.
- This tests local optimization semantics; it does not prove the source site's unpublished weighting and tie-break or full DLC candidate pool. The actual reference site's source and local order can legitimately diverge.

### Damage Calculator

- Corrects a genuine limitation: an attack modifier **before enemy defense** and a separate final modifier **after enemy negation** must not be combined, because the nonlinear defense stage makes their effects numerically different.
- Adds a separate post-negation numeric browser input and shareable parameter, wired through both single-hit and per-hit-motion-value frame-sequence DPS.
- Tests non-equivalence, scaling at the correct stage, independent hit processing, URL roundtrip wiring, invalid input refusal and browser UI presence.
- No named enemy data or real game moveset is fabricated; user inputs are explicitly a local model, not a claimed real-enemy DPS golden.

### Spell Calculator: five distinct sorceries and charged Comet

A pinned catalyst source is user-loaded at click. For each input the engine independently computes:
`truncated Catalyst Spell Buff × independently attributed spell attack coefficient × community stage-zero defense correction × applicable target correction`, with explicit integer rounding stages.

Reference competitor: **Tarnished.dev public v1.17**, Wretch, all other seven attributes at 10, Astrologer's Staff **+25**, zero enemy defense/negation, no talismans, buffs or extra equipment. The new cases were each read in **two separate real Chromium sessions**:

| Attack | Publicly documented coefficient | INT=40 | INT=60 | INT=80 | New exact-input reads |
| --- | ---: | ---: | ---: | ---: | ---: |
| Great Glintstone Shard | 211% | 437 | 570 | 646 | 3 |
| Swift Glintstone Shard | 114% | 236 | 308 | 349 | 3 |
| Glintstone Arc | 148% | 306 | 400 | 453 | 3 |
| Comet — uncharged primary projectile | 292% | not checked | 788 | 894 | 2 |
| Comet — charged primary projectile only | 365% | not checked | 986 | 1117 | 2 |

**13 newly checked results over four new spell kinds/attack forms**, adding to **24 prior Glintstone Pebble** matches, for **37 exact-input independent v1.17 source comparisons over five named spell kinds**. Charged Comet is not the additional AoE impact and does not account for multiple enemies, explosion overlap or repeated hits.

Actual double-browser runs:
- Great Shard: https://github.com/garrison2025/Elden-Ring/actions/runs/41371710168
- Swift Shard, Arc, ordinary Comet: https://github.com/garrison2025/Elden-Ring/actions/runs/41373017465
- Charged Comet, separate full real row including version/attributes/staff/Smithing/FP: https://github.com/garrison2025/Elden-Ring/actions/runs/41373171565

Independent external spell parameter references:
- https://eldenring.wiki.gg/wiki/Great_Glintstone_Shard
- https://eldenring.wiki.gg/wiki/Swift_Glintstone_Shard
- https://eldenring.wiki.gg/wiki/Glintstone_Arc
- https://eldenring.wiki.gg/wiki/Comet

The CI independently downloads the pinned upstream staff source and recomputes all 13 newly observed rows using a *single coefficient formula*; no per-stat or site-result mapping substitutes for this arithmetic. Tests also require unsupported/charged spell types and unobserved INT to fail closed.

### Build Planner

- Adds executable **source-derived selected-item attribute arithmetic** for user-provided starting 8-stat vectors when one Godrick's Great Rune and one Intelligence-knot Tear are selected, based on separately measured isolated deltas.
- The original Wretch10 [15,15,15,15,15,25,15,15] exact source result is preserved; other attribute bases are labelled **local arithmetic only**, not external numeric parity.
- Strictly refuses other equipment, unsupported rune/tear, results exceeding 99, invalid selection, or any claim about actual **activated** rune/physick effects. Reference site's two Activate controls were **OFF** even though displayed attributes changed.
- The new cautious preview is visible in the Build Planner without falsely representing real activated gameplay.

## Release decision — do not conflate correctness of bounded math with coverage of Elden Ring

All four have real executable progress and deterministic tests. **None is certified as equivalent to every function of every game build.** The incompleteness is concrete:

1. Armor source's unpublished 13-metric rank/tie rules and full current DLC/Pack candidates.
2. Named enemy/NG+/PvP versions, move-specific motion values and frame-by-frame actual DPS inputs.
3. Other 160+ spells, invocations, seals, mixed catalyst scaling, buffs and Comet splash; reference site explicitly assumes zero defense.
4. Arbitrary conditional Build active effects and their durations, gear interaction layers and downstream HP/defense/AR.
5. Original game-client patch App 1.17.2 / Regulation 1.17.3 golden screenshots and source redistribution rights (not proven by historical source-site v1.17 matching).

**No paid APIs, backend, automatic third-party browser data mirroring, unlicensed game assets or premature publication of research/noindex tools are introduced.** This document is a concrete implementation/evidence record; it does not rename missing data as complete accuracy.
