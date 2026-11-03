> **NEW superseding evidence — 2026-11-03:** A *freshly generated* Tarnished.dev public v1.17 Damage table was observed in **two independently launched Chromium profiles**, each with the real Enemy Def/Neg **VS Slash input set to 150 before the FIRST Show Table action**, generic Physical100, Slash negation0, Wretch STR15/DEX20, Uchigatana Standard+25 and four exact selected 1H moves. The website still displayed **294 / 298 / 389 / 526**, the same figures previously recorded at Slash100. Full proof: [source run 41553272189](https://github.com/garrison2025/Elden-Ring/actions/runs/41553272189), [new corrected report](DAMAGE_V117_FRESH_SLASH150_FIRST_RENDER_20261103.md). Thus older statements below that Slash150 has **no observed source result** are HISTORICAL AND SUPERSEDED. Its now observed site outputs **do not agree** with our staged local defense=150 model **263 / 267 / 349 / 479**, but this is **source-website display discrepancy only**, not a game-client certification or proof of a broken algorithm. The generic Physical150 + Slash150 combination remains unobserved and withheld.

> **Superseded interpretation — corrected 2026-11-03:** The earlier section below describing Generic Physical Defense 150 as if it were the *effective* enemy defense for a slashing Uchigatana attack is a counterfactual sensitivity experiment, NOT evidence of an unresolved source-site defect. The separate archived first-R1 observation explicitly reports **Physical 150, Slash 100, and site hit 294** (workflow 41376804251; `public/src/v117-damage-uchi-first-r1.mjs`). The four-action workflow changed generic **Physical 100 → 150** without independently changing Slash. The current production audit now uses **Slash 100** for source-comparable calculations, yielding continuous **3/4** and staged integer **4/4** in BOTH generic Physical readouts. A separately selected hypothetical **Slash 150** gives model values **263/267/349/479**, but there are **no equal-input archived public-site hits**, so source hit cells and numerical match/mismatch counts are deliberately withheld. This does not prove the source site's complete attack-type routing, game-client parity, or all four moves' physical type. See `docs/DAMAGE_SLASH_DEFENSE_ROUTING_CORRECTION_20261103.md`.

# Damage v1.17 four-action rounding audit — 2026-11-03

## Evidence scope, not new reference observations

This iteration DOES NOT claim any fresh Tarnished.dev page read or Regulation 1.17.3 gameplay capture. It replays four EXISTING twice-observed actual Tarnished.dev v1.17 result rows, archived in public/src/v117-four-uchi-real-moves.mjs; original independent two-Chromium workflow https://github.com/garrison2025/Elden-Ring/actions/runs/41379244818.

Exact source context: Wretch STR 15, DEX 20, other attributes 10; Uchigatana Standard +25; one-handed; total physical attack AR 376; no elemental AR, no buffs; source Default target, NG. Observed attack motion percentages came from a separately documented community Katana motion list. Per-action actual site results:

| Selected action | Motion | Site hit |
| --- | ---: | ---: |
| 1-Handed R1 1 | 100% | 294 |
| 1-Handed R1 2 | 101% | 298 |
| 1-Handed R2 1 | 125% | 389 |
| 1-Handed Charged R2 1 | 160% | 526 |

## What was actually implemented

The new public/src/damage-v117-four-action-rounding-audit.mjs recomputes all four rows, independently calling the existing calculateManualDamage() with five AR channels (only physical 376) and eight enemy defense/negation entries, no global changes to the user's manually edited scene. It additionally computes an alternate local candidate: round the AR-times-motion intermediate to an integer BEFORE the same defenseMultiplier function, then round the displayed hit integer. Both numerical paths and the original readout are shown alongside the exact intermediate attack numbers, not just a summary claim.

At **displayed defense readout 100**: integer-displayed existing continuous model = 294, 297, 389, 526 (3/4 identical to previously recorded site hits); hypothetical intermediate-stage integer motion model = 294, 298, 389, 526 (4/4). The difference is the 101% R1-2 motion, for which AR 376 * 1.01 = 379.76. The two paths use 379.76 versus integer stage attack 380, which changes the displayed hit 297 to 298.

At **displayed defense readout 150**: the original source site's four displayed hit totals DID NOT CHANGE when the UI Physical Defense value changed from 100 to 150 in two source observation sessions. Our local arithmetic deliberately treats 150 as actual enemy defense for a *sensitivity experiment* and gives 263, 267, 349, 479 from the stage-rounded candidate. The differences are **not evidence of a game-client defect or a verified same-input formula mismatch**. The source site's Physical Defense UI control did not demonstrate a trustworthy mapping to the four hit readouts; this uncertainty must stay visible.

## Integrity and UI gates

- The audit is opt-in: user clicks Run on the new panel under the preexisting four-action reference table. No remote data, license-limited game parameters or client records are newly bundled or fetched.
- The audit is always bound to the four approved rows, their scene metadata and exactly the two actually observed source display readouts. Reject all other integers, strings, floats, NaN or new defense readout values.
- The audit never changes the current AR, enemy inputs, attack rate, frame sequence, status, selected gear or special-effect model. Changing the display readout clears its earlier output immediately.
- Every table cell uses DOM textContent; mobile uses a scroll-contained table, reduced-motion layout, accessible inputs/status, and concise provenance link.
- The reported site DPS 464/547 (single/paired) remains a separate site observation. Missing actual frame/animation data means no independent DPS or arbitrary enemy-damage parity claim.
- No current game App/Regulation version comparison, arbitrary weapon/affinity, alternate stat profile, target NG+, buff, status, attack hitbox or game-client certification is inferred.
- SEO: the single /damage-calculator/ remains research/noindex (existing metadata), and the five historical user-provided US damage keyword intents remain UNAPPROVED. No duplicate pages, sitemap additions, or unsupported claim of increased search performance.

## Automated evidence

- tests/damage-v117-four-action-rounding-audit.test.mjs asserts exact four sources, 3/4 versus 4/4 at source displayed 100; 0/4 staged model versus the unchanged site outputs at displayed 150; defense-input fail-closed and noindex UI isolation.
- scripts/smoke-browser.mjs performs the actual DOM clicks in Chromium, verifies the rendered four source and alternate model values, confirms underlying player AR and MV were not changed, checks stale result invalidation and 375px document width.
- Existing full npm run check and the source-download/browser-smoke suites must pass before merging. Cloudflare production revision is checked separately from GitHub merge.

**Publication status:** four bounded source-screen display matches do NOT establish global damage parity, current gameplay observations, or rights clearance. The page must remain noindex until those independent requirements are satisfied.
