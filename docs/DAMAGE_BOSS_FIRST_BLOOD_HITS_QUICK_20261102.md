# Boss Blood Loss first-hit quick estimate — 2026-11-02

## Goal

Make the already sourced Godrick/Malenia community NG solo Blood Loss thresholds practically useful from the Enemy step, **without making the user fill unrelated animation frames, DPS inputs or a complete multi-hit timeline**. The source records and no-decay first-status calculation engine already existed; this release connects them with an opt-in, accessible UI, no paid API.

## Sources and scientific scope

- `public/src/damage-boss-bleed-references.mjs`: Godrick first Blood Loss threshold 318 and Malenia phase 1 threshold 421, both first journey NG/solo. The next reported thresholds are available in the existing source preview but **not computed by this simple first-proc tool**. Wiki.gg community snapshot only; neither source is independently certified against Regulation 1.17.3 gameplay.
- `public/src/damage-status-buildup.mjs`: preexisting `estimateFirstStatusProc` computes the first status threshold from player-entered effective buildup **per landed hit**, starting at zero with no buildup decay. The status engine is not a general weapon scaling, boss, animation, damage, or DPS simulator.
- First-proc counts are **theoretical no-decay lower bounds**: effective buildup=100 → Godrick 4 landed hits, Malenia first phase 5 landed hits. This is a mathematical threshold result **conditioned on a constant true effective buildup**, not an assertion that a given weapon or skill delivers 100 buildup every hit or that a real game's status implementation guarantees a trigger on that hit.
- Effective buildup is required, blank by default and strictly bounded (0.001–10000, up to 3 decimal places). Input is the post-scaling actual buildup for each landed hit, NOT blindly copied weapon AR. Real multi-hit skills such as Repeating Thrust can have different buildup for each hit; use the existing detailed first-status estimator with manually entered per-hit sequence, not this constant-buildup quick result.
- Compute up to 100 landed hits. If more are needed, clearly display `Over 100` while retaining the analytically calculated idealized no-decay minimum separately. There is no fictional default, false `immune=false` game proof, or invented frame time.

## Interaction behavior

1. In Enemy settings, select one already attributed NG-solo Boss; the source threshold preview remains read-only until an explicit Apply button sends it to the *experimental multi-hit timeline*.
2. Enter player-confirmed effective buildup per landed hit in the new **Quick estimate** section and explicitly calculate. Selection alone performs no calculation, avoids stale defaults and leaves all manual damage fields unchanged.
3. The result shows the theoretical no-decay first-proc landed-hit count, source scope, threshold and user-entered buildup. Changing the Boss or effective buildup immediately hides stale output and disables transfer. Invalid / blank input fails closed.
4. `Replace detailed first-status estimator inputs` is another **explicit** action. It copies only blood status, threshold, effective buildup, existing buildup=0, immune unchecked, 100-hit simulation limit and clears an old sequence into the existing standalone first-status estimator. It does not modify the separate multi-hit damage timeline or Boss source applied state, AR, defense/negation, buffs, status trigger equipment, move frames or enemy data.

## Acceptance gates

- Source-value and estimator numeric tests (Godrick 318/100=4; Malenia 421/100=5), upper model limit and strict malformed inputs.
- HTML semantics and mobile responsive panel.
- Real Chromium flow: no Boss or buildup fails; Godrick 100 yields 4 and never invents frames; explicit transfer updates only standalone first-status estimator; switching to Malenia invalidates and yields 5; zero buildup rejected.
- Existing source/audit tests remain, Damage Calculator stays noindex; build CI success is not equivalent to actual game-client parity. Cloudflare release checked separately.
