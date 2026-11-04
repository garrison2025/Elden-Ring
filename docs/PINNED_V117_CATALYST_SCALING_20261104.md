# Pinned public v1.17 catalyst scaling: Holy seal + Magic staff source math
2026-11-04 · Project garrison2025/Elden-Ring

## Why this is materially beyond a manual calculator
The existing /build-planner/ → /spell-scaling-calculator/ import already carries validated starting class, all eight attributes and optional DLC content flags. The source eligibility screen already filters **12 Sacred Seals and 20 Glintstone Staffs** from the shipped 487-entry historical source catalog.

**This PR adds real source-parameter arithmetic:** Only after a visitor explicitly clicks *Load local 32-catalyst requirements*, an independent second button may fetch the pinned public `ThomasJClark/elden-ring-weapon-calculator` Regulation v1.17 JSON at commit `3539d87e446f3b9d5b94157f8a2023e28ffea7d2`. Strict validation (3296 source variants, table schemas, <=16 MB, JSON only) comes from the existing `upstream-regulation-v117.mjs`. No game-derived parameters are bundled into this repo; no third-party code is executed; no new backend, paid API or account is required.

The visitor can choose one or two **source-eligible catalysts of the same family**, choose reinforcement separately (+0..source-available maximum; never force +25 onto somber +10), and calculate a SOURCE-VERSIONED result. STR / DEX / INT / FAI / ARC are drawn from the validated character or explicitly entered; insufficient/unknown requirements cause fail-closed results. They never receive the ordinary two-hand STR bonus.

## Precisely what the number means
The upstream public TypeScript (`src/calculator/calculator.ts` and `src/app/weaponTable/getWeaponTableColumns.tsx`) calculates `spellScaling` based on elemental scaling rules, upgrade multipliers, and correction graphs; its public table treats **attack element 4/Holy as the chosen display channel for incantation tools** and **1/Magic for sorcery tools**. `tableRenderers.tsx` displays `Math.floor(value + 1e-9)` instead of `Math.round()`. We independently reproduce that v1.17 source-model output in `public/src/v117-catalyst-scaling.mjs` using the player's 5 attributes and the exact chosen source reinforcement table. Hybrid source models add only explicitly listed, supported attribute terms; omitted, malformed or disputed inputs are rejected, NOT guessed.

This is **not** automatically current Regulation 1.17.3 game-client status-screen parity, not a fully independently tested in-game Incant Scaling formula, not damage/healing, not school-specific catalyst passive buffs, and not a universal "best" weapon list. The two source-model A/B results remain entirely separate from the original manual *in-game measured* Incant Scaling A/B fields. Higher source scaling does NOT guarantee higher final spell attack or heal amount.

## Public evidence and what isn't proven
- Upstream authored software is publicly available at the pinned commit with its own MIT license. Its copyrighted/game-derived numerical contents are **not assumed to have a clean redistribution license**; no parameters, artwork or long item descriptions are copied into our release. The browser may request the original source explicitly.
- Independent Node unit suite uses synthetic, fictional graph/upgrade fixtures only to check the math stages, Holy vs Magic selection, display truncation, hybrid INT+FAI, numeric coefficients, missing requirements, somber cap, same-family A/B and malformed source rejection. Synthetic tests alone do not prove game parity.
- A new opt-in CI audit uses the **real frozen public 3296-variant v1.17 source** (without publishing its contents) and checks 12+20 catalog rows, numerical coverage on the actual source, the expected Holy/Magic channels and hybrid Golden Order Seal contribution. This establishes real-source algorithm compatibility; it does not substitute current-game screenshots or live 1.17.3 client measurements.
- Existing 375px browser regression explicitly tests both fetch controls and no source auto-download on opening a page or importing Build, as well as resetting selections after invalid stats. Do not label a GitHub Actions success as Cloudflare deployed-commit evidence.

## SEO/keyword impact constraints
No new URL. This materially supports already mapped seal/staff/source-scaling tasks at `/spell-scaling-calculator/`, `/build-planner/` and `/spells/` rather than creating thin indexable pages. Existing historical 67 US + 63 unknown-market keyword list and Volume/KD figures remain exactly as provided. Site production indexing policy remains **27 user-task pages / 5 research noindex pages**; this change is not a ranking forecast, and GSC impressions, clicks and indexed-URLs require live measurement.

## Remaining independent verification to launch a 'current patch exact' claim
1. Confirm source licenses and future use/data rights where needed.
2. Capture current Regulation 1.17.3 game-client same-input evidence for select seals/staffs across several STR/INT/FAI/ARC distributions and +0/mid/max reinforcement, separately.
3. Distinguish attack-element spell-scaling from healing, armament buffs, special family bonuses and actual damage/defense; avoid using one generic scaling channel as spell damage.
4. Gather real GSC 7/28-day indexable-page, query and click/impressions comparisons after deployment. Source and CI artifacts are not GSC data.
