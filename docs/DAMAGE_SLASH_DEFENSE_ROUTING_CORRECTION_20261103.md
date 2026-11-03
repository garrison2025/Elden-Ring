> **NEW superseding evidence — 2026-11-03:** A *freshly generated* Tarnished.dev public v1.17 Damage table was observed in **two independently launched Chromium profiles**, each with the real Enemy Def/Neg **VS Slash input set to 150 before the FIRST Show Table action**, generic Physical100, Slash negation0, Wretch STR15/DEX20, Uchigatana Standard+25 and four exact selected 1H moves. The website still displayed **294 / 298 / 389 / 526**, the same figures previously recorded at Slash100. Full proof: [source run 41553272189](https://github.com/garrison2025/Elden-Ring/actions/runs/41553272189), [new corrected report](DAMAGE_V117_FRESH_SLASH150_FIRST_RENDER_20261103.md). Thus older statements below that Slash150 has **no observed source result** are HISTORICAL AND SUPERSEDED. Its now observed site outputs **do not agree** with our staged local defense=150 model **263 / 267 / 349 / 479**, but this is **source-website display discrepancy only**, not a game-client certification or proof of a broken algorithm. The generic Physical150 + Slash150 combination remains unobserved and withheld.

# Damage: distinguish source GENERIC Physical defense from effective Slash defense — 2026-11-03

## Genuine provenance discrepancy resolved in the local model

The first direct two-Chromium sample (workflow [41376804251](https://github.com/garrison2025/Elden-Ring/actions/runs/41376804251), captured in public/src/v117-damage-uchi-first-r1.mjs) records exactly:

- Tarnished.dev public v1.17; Wretch STR15 / DEX20; Standard Uchigatana +25; R1 first hit, one-handed, no effects; AR376.
- **Physical Defense displayed 150** and **Slash Defense displayed 100**; first R1 site hit **294**. This record explicitly labels the attack's physical type as **Slash**.
- Prior four-attack source workflow [41379244818](https://github.com/garrison2025/Elden-Ring/actions/runs/41379244818) changed the input labelled **Physical Defense** from 100 to 150 in two Chromium sessions, then recorded the SAME four hits 294 / 298 / 389 / 526. It does **not** establish that the Slash defense input was 150 or certify the source website's entire damage routing.
- The previous 2026-11-03 rounding audit incorrectly modeled **Generic Physical 150 as the effective Slash defense**, giving 263 / 267 / 349 / 479 and describing the divergence as an ambiguous site readout mapping. This was a meaningful **input-scoping error in the audit**, not evidence of a bug or failure in the source game.

## Exact code changes

- The pure module public/src/damage-v117-four-action-rounding-audit.mjs now builds **separate generic Physical and Slash defense values** and explicitly selects physicalType='slash' for the **LOCAL HYPOTHETICAL four-move comparison**. It checks that the existing community damage function actually routes the physical channel through the selected Slash defense input.
- When **Slash=100**, both generic Physical=100 and generic Physical=150 give the same modeled values: 294 / 297 / 389 / 526 (continuous defense-ratio + integer display) and 294 / 298 / 389 / 526 (integer motion-stage variant). Both are 3/4 and 4/4 aligned numerically with the archived four hits. This supports a plausible alternate explanation for unchanged source output. **Only first R1** has independent source evidence explicitly confirming the Slash100 effective field; source-site per-move routing for the other three remains unknown.
- If the user deliberately selects **Slash=150**, locally modeled stage-rounded hits are 263 / 267 / 349 / 479, but **source values, residuals and match rates become null/N/A**. That Slash setting was never observed in an exact four-action reference site run. An unavailable measurement cannot count as either PASS or FAIL.
- The page has **two separate controls** labelled generic Physical source readout and local effective Slash defense, plus links to both independent original browser workflows. Changing either control clears stale audit.
- The ordinary manual Damage calculator now explicitly displays which of Physical, Strike, Slash or Pierce enemy defense/negation fields its user-selected physical damage style actually uses. It never infers the style from a generic Weapon AR transfer or weapon name. No change to manual damage formula, default, URL format, status, animations or actual Weapon AR module.
- CSS keeps the audit controls responsive and the table horizontally contained on 375px screens; no paid API, backend or new third-party dataset.

## Before / after data integrity

| Source website generic Physical field | Local Slash field | Evidence-comparable? | Continuous integer display | Integer-motion staged display | Matching archived hits |
| --- | --- | --- | --- | --- | --- |
| 100 | 100 | Limited archived baseline | 294,297,389,526 | 294,298,389,526 | 3/4, 4/4 |
| 150 | 100 | Limited archived baseline | 294,297,389,526 | 294,298,389,526 | 3/4, 4/4 |
| 150 | 150 | **NO: hypothetical only** | locally computed | 263,267,349,479 | **N/A, N/A** |

These numeric matches are not a same-input game-client certification, proof of the website's source-code rounding order, validated target stats, arbitrary weapons, different moves, active buffs, frame timing or overall DPS. In particular the four source rows have not all been independently proven to have the Slash damage type.

## Acceptance tests

- tests/damage-v117-four-action-rounding-audit.test.mjs: known R1 source field evidence, two generic Physical readouts at constant Slash100, strict source scope, NO false match/mismatch with hypothetical Slash150, correct damage channel routing.
- scripts/smoke-browser.mjs: real Chrome verifies normal manual Slash100 attack does not change after generic Physical 150→100; Slash150 does change the manual hit; audit 3/4 and 4/4 with generic Physical100 AND 150; source proof withheld for hypothetical Slash150; no manual form mutation and 375px document width.
- Original source files retain their observation data; historical reports are annotated with correction rather than silently erased.

## Release and SEO

The route /damage-calculator/ remains research-only, robots noindex and outside the SEO approved allowlist. All historical five Damage keyword variants still map to this one route and stay unapproved. No new page or claim of current Google rankings or revenue. A merged PR must be separately checked against Cloudflare deployment-info.json.
