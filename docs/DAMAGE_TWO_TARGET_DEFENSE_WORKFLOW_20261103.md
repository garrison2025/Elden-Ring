# Damage Calculator: two-target manual defense comparison — 2026-11-03

## Distinct user problem

Before this change, the Damage page modeled one manually entered target and displayed per-channel damage, while the named Godrick/Malenia selector supplied **Blood Loss thresholds only**. There was no practical way to compare the same weapon AR and attack against two manual enemy defense profiles without copying and transcribing two independent model runs. Users could mistake a named Boss blood threshold for verified defense.

This release adds a single **A vs B target defense comparison** inside the existing /damage-calculator/ research page. No duplicated SEO URLs, no unknown Boss defense data.

## User journey

1. Enter attack AR by five damage channels, manually or via the existing Weapon AR handoff. Select attack style, motion value, pre-defense and post-negation multipliers, and declared attack rate.
2. Enter Target A in the existing eight-channel enemy defense and negation table.
3. Fill all eight Target B pairs explicitly, or click **Copy Target A defenses into B** before editing B.
4. Click **Compare damage against A and B**. Results show A modeled hit, B modeled hit, B-minus-A hit and conditional DPS delta, plus five individual damage channel results.
5. Changing weapon AR, attack setup, A or B invalidates the previous comparison. Missing B inputs are rejected, not substituted by fictional or inferred values.

## Implementation and evidence limits

- Pure new public/src/damage-two-target-compare.mjs calls existing calculateManualDamage twice with the same Attack/MV/buffs/APS and two different explicitly complete enemy profiles. It retains independent defense-before-negation calculation per damage channel. Physical style selects the selected physical, strike, slash or pierce defense; magic/fire/lightning/holy are separate.
- The UI includes an editable B table, explicit copy button, screen-reader labels, no automatic source fetch, accessible status and a horizontally scrollable mobile comparison.
- Both target identities are UNVERIFIED. The named Godrick/Malenia snapshots supply Blood Loss thresholds only, never enemy defense/negation. The math remains a community defense-ratio approximation, not a twice-observed Tarnished.dev same-input damage result or a verified current Regulation in-game hit.
- The conditional DPS assumes user-entered attacks/second; it is not animation-frame verified. Special buffs, multihit, status procs, actual enemy NG+, co-op and real-game damage are not added by this module.
- Source data stays local, no paid API, backend, database or additional source download.

## Historical US SEO data, NOT new live measurements

Five user-provided historical Semrush query variants map to the **same one** /damage-calculator/ page:

| Core keyword | Historical US volume | KD |
| --- | ---: | ---: |
| elden ring damage calculator | 1000 | 3 |
| elden ring damage calc | 170 | 8 |
| damage calculator elden ring | 90 | 8 |
| elden ring weapon damage calculator | 140 | 7 |
| elden ring weapons damage calculator | 50 | 8 |

Do not add synonym volumes. Their SEO release is still blocked; this feature does not promote five unapproved terms to indexed coverage. The overall mapping approval remains 41/67, with 26 core terms still unapproved. The Damage page remains noindex pending independent numeric evidence, license review and publication quality gate.

## Functional acceptance

- Pure tests in tests/damage-two-target-compare.test.mjs check equality for identical targets, explicit physical negation differences, split damage, strike defense, input rejection, unchanged A, and separate source scope.
- Real browser regression in scripts/smoke-browser.mjs covers no auto-filled B values, no result on blank B, explicitly copied A values, B physical negation 20% against A 0%, A hit 420.248, B hit 336.198, B-A -84.05, per-channel differences, stale invalidation and 375px horizontal containment.
- A passing CI tests the code and named inputs, not the current game client. Confirm the Cloudflare production revision independently after merging.
