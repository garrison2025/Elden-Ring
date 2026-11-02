# First status proc · user-supplied no-decay estimator · 2026-11-02

This module is separate from the already tested damage/AR model. Its goal is only to compute the **first crossing of a user-entered status buildup threshold** under an explicit zero-decay assumption, not real continuous fight simulation.

Six user-selectable statuses: Blood Loss/Frostbite resist via Robustness, Poison/Scarlet Rot via Immunity, Sleep/Madness via Focus. Reference https://eldenring.wiki.gg/wiki/Status_Effects . Status-specific immunity prevents any proc prediction. The player must provide target threshold, current buildup, effective per-hit buildup or a comma-separated multi-hit buildup sequence. Values never come from made-up enemy profiles.

Example: resistance/threshold 200, three landed hits of 80 → 80,160,240 → first proc on third hit; sequence 40,70,90 also procs on third hit, but 40,70,89 **does not** proc within three hits. The module never automatically converts presses to hits, nor includes post-proc HP damage in base damage. If the target is immune, no trigger is returned. It displays insufficient observation horizons as NOT REACHED IN SCENARIO, not impossible.

Hard limitations: no timed meter decay, move-specific scaling, enemy identity/proof, post-proc resistance increases (see https://eldenring.wiki.gg/wiki/Resistance_Correction), proc damage type, buff proc interactions, PvP interactions or NG+ projections. Values are user-input hypotheses. Zero paid APIs, local-only, UI responsive with existing native CSS. CI and browser smoke cover the numeric example and immunity.
