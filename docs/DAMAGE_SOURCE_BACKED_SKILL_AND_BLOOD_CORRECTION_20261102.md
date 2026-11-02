# Sourced 4-hit skill preset + optional Blood Loss resistance corrections (2026-11-02)

**Release status: EXPERIMENTAL.** This increment adds a source-attributed *parameter preset* and an opt-in *no-decay* repeat-bleed state machine. It does NOT establish game-client 1.17.3 parity, enemy identity or actual current-enemy resistance, nor does it replace the real-game golden fixture requirement.

## Source: per-hit skill parameters

Reference: https://eldenring.wiki.gg/wiki/Repeating_Thrust

Repeating Thrust (non-dagger):
- 4 hits, action MV: 99% / 57% / 57% / 115% (total 328%)
- Status buildup per hit: 100% / 50% / 50% / 100% of **user-supplied base weapon buildup** (total 300%)
- Dagger action MV: 80% / 57% / 57% / 80%, status factors unchanged
- Piercing physical attack type according to cited skill mechanics

The tool never assigns a weapon to a preset or invents weapon AR, affinity, target defense, or animation/recovery frames. Players must enter weapon base buildup (integer) and actual measured frame count. Source description is a *community* statement, NOT a current-game independently confirmed numeric sample. UI opt-in replaces move rows; the original independent manually entered moves remain available.

## Source: additive Blood Loss resistance correction

Reference: https://eldenring.wiki.gg/wiki/Resistance_Correction

Available **source-defined IDs only**, not named enemy mapping:

| ID | Extra status resistance following proc 1/2/3/4/5 |
|---|---|
| 3000 | 21,49,91,189,479 |
| 3001 | 28,70,168,458,915 |
| 3002 | 42,140,430,887,887 |
| 3003 | 98,388,845,845,845 |
| 3004 | 290,747,747,747,747 |
| 3005 | 457,457,457,457,457 |
| 3010 | 64,92,134,232,522 |

After proc N, **new threshold = original manually supplied threshold + indexed correction**, NOT previous threshold + correction. Follow-up procs are predicted only for **Blood Loss**, only when the player explicitly selects the enemy's documented ID. Mode remains hypothetical: meter resets to zero immediately after every proc, no elapsed-time decay is modeled, statuses that have a duration are not allowed to repeat without modeling expiration. This does not imply the game supports an immediate second application of every status. Above the fifth proc, the last correction remains active.

The current per-proc extra damage field is **user-entered** and, in repeated mode, the same amount is applied at each predicted proc. This is a declared scenario convenience, not an accurate assumption for enemy-health-dependent HP damage. Inactive/expired equipment proc-triggered buffs remain separate from the threshold model; no automatic confirmation.

## CI and release gates

- Pure engine validation: sourced values, dagger variant, missing data, invalid correction ID and non-blood block, exact first/second/third crossing, no accidental accumulation of corrections, legacy first-only fallback and immunity.
- Browser contract: explicit source URLs, manual frame inputs, opt-in target correction ID, clear experimental status; no paid API.
- **No real-game goldens were added**. The data is never promoted to current-regulation VERIFIED, and the Damage Calculator remains non-indexable under existing release gates.
- Release proof must still verify the deployed Cloudflare build separately from the GitHub merge.

## Further evidence before expanding coverage

Record real video/frames/motion/buildup against a named enemy and matched version, enemy resistance and correction ID from a traceable source (and difficulty/NG/multiplayer), exact HP damage with and without proc, buff duration and transitions. Failing cross-version samples stay excluded; site comparisons do not equal in-game numeric goldens.
