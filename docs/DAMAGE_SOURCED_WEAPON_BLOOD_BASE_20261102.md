# Sourced innate weapon Blood Loss references, strictly separate from effective per-hit buildup

**Date:** 2026-11-02

## Why

The existing 487-record `public/data/community-weapon-catalog.json` contains base +0 attack, weight, scaling letters and requirements but **zero Blood Loss buildup fields**. Neither AR calculation nor weapon name establishes effective Blood Loss buildup of a specific hit. The Boss quick estimator already correctly requires manually supplied effective buildup. We now add a small, independently sourced **base passive-reference lookup** with a deliberate user-confirmed copy action rather than silently adding made-up full-weapon status data.

## Source-grounded finite coverage

| Exact named weapon | Community weapon page's innate Blood Loss base | Direct individual weapon page |
|---|---:|---|
| Uchigatana | 45 | https://eldenring.wiki.gg/wiki/Uchigatana |
| Morning Star | 50 | https://eldenring.wiki.gg/wiki/Morning_Star |
| Flamberge | 55 | https://eldenring.wiki.gg/wiki/Flamberge |

This is **not** a full current Regulation 1.17.3 status parameter extraction, not a complete catalog, not all affinities/upgrades or moves. The independently checked individual community pages display these innate passive values. Their numeric base is separate from attack AR and effective per-hit buildup.

### Explicit exclusions and known source disagreement

The Eldenpedia Blood Loss category listing reports Reduvia +30 while the individual Reduvia weapon page currently reports `Causes blood loss buildup (50)`. Those disagree; **Reduvia is excluded from the fixed-source whitelist until the discrepancy is resolved**. Its skill independently describes dagger and projectile portions whose buildup can differ and may scale with Arcane; neither can be inferred from one nominal base number. The above three source fields are not patch-client certified either.

## User workflow and trust boundaries

1. The Enemy/Boss quick estimate displays an optional `innate base Blood Loss` reference selector. The 3 sourced weapons are never selected as an effective-hit default; the editable per-hit field starts blank. A valid returned AR link may preselect a matching **source reference label only**, not fill status or certify its weapon variant.
2. Selecting one weapon shows its published base passive, source URL and warnings. **No Boss hit estimate or input field changes**.
3. Before copying its base value into `Actual effective buildup per hit`, the player must explicitly confirm that this nominal base equals effective buildup of their specific actual landed attack. A button remains disabled until confirmation and resets afterward. The copy invalidates any previous result but does not run a calculation or fill any enemy defense, buffs, frame timing or multi-hit skill factors.
4. If the player selects another source weapon after copying a source base, the copied input is cleared and any previous hit estimate invalidated. Independently typed effective values are preserved on source changes, preventing destruction of user-entered measurements.
5. Repeating Thrust and other multi-hit skills may have different status application factors on each hit. The separate status sequence calculator handles manually supplied per-hit values; neither its exact frame count nor effective buildup is guessed.

## Acceptance

- Pure module test checks 3 exact name / base / direct page source records, refuses arbitrary weapon IDs and unknown imported variants, confirms source quality flags and no automatic hit-effect certification.
- Browser smoke actually selects the Uchigatana, verifies 45 is **shown only** and Calculate stays idle, checks enabled Copy only after explicit confirmation, copies 45, then explicitly calculates a conditional Godrick 318/45=>8 no-decay first-proc hit count. Switching to Morning Star clears the source-copied 45 and stale result; independently typed 72 is preserved when subsequently inspecting Flamberge.
- The existing tests for exact Boss threshold scope, status logic, AR handoff, source provenance and zero-cost static build remain active.
- Damage remains `noindex`, no game-client observed status values were invented or promoted, and Cloudflare deployment must be checked independently after merging.
