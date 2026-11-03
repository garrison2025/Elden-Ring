> **NEW superseding evidence — 2026-11-03:** A *freshly generated* Tarnished.dev public v1.17 Damage table was observed in **two independently launched Chromium profiles**, each with the real Enemy Def/Neg **VS Slash input set to 150 before the FIRST Show Table action**, generic Physical100, Slash negation0, Wretch STR15/DEX20, Uchigatana Standard+25 and four exact selected 1H moves. The website still displayed **294 / 298 / 389 / 526**, the same figures previously recorded at Slash100. Full proof: [source run 41553272189](https://github.com/garrison2025/Elden-Ring/actions/runs/41553272189), [new corrected report](DAMAGE_V117_FRESH_SLASH150_FIRST_RENDER_20261103.md). Thus older statements below that Slash150 has **no observed source result** are HISTORICAL AND SUPERSEDED. Its now observed site outputs **do not agree** with our staged local defense=150 model **263 / 267 / 349 / 479**, but this is **source-website display discrepancy only**, not a game-client certification or proof of a broken algorithm. The generic Physical150 + Slash150 combination remains unobserved and withheld.

> **Clarification added 2026-11-03:** The apparent unchanged hits after changing the public site's **generic Physical Defense** to 150 are consistent with the **different Slash Defense remaining 100**. The independent earlier R1 browser scene explicitly recorded Physical 150, Slash 100, and hit 294 (workflow 41376804251). Do not treat Physical 150 as proof that effective Slash defense became 150. The website now has a source-bounded test separating these fields; testing **Slash 150** remains an unobserved local hypothetical with site-golden comparisons withheld. The prior discussion below predates this distinction and remains as historical context, not current conclusion.

# Four REAL reference moves v1.17 double-browser numeric comparison (2026-11-02)

Source: [Actual two independent Chromium actions](https://github.com/garrison2025/Elden-Ring/actions/runs/41379244818) and [earlier single R1 study](https://github.com/garrison2025/Elden-Ring/actions/runs/41376804251).

Input: Tarnished.dev v1.17 **public UI**; Wretch all base attributes 10 except STR 15, DEX 20; Standard Uchigatana +25; NG Default enemy; one handed; no active buffs; four **actually selected** input moves; AR 376.

| Selected source move | Independently documented Katana MV% | Real source hit | Independent hit after intermediate round | Direct source match |
|---|---:|---:|---:|---|
| 1-Handed R1 1 | 100 | 294 | 294 | MATCH |
| 1-Handed R1 2 | 101 | 298 | 298 | MATCH |
| 1-Handed R2 1 | 125 | 389 | 389 | MATCH |
| 1-Handed Charged R2 1 | 160 | 526 | 526 | MATCH |

Independent MV table: https://github.com/dimitrijejankov/er-stats/blob/main/MotionValues.md (the independent table says App 1.16.1; live v1.17 source output is separately double observed). The four exact source outputs are **independent numerical calculations**, not a stored value used as a lookup function. In the 101% case, independent unrounded attack is 379.76 and final unrounded-stage result rounds to 297; preliminary rounding to 380 then applying the defense ratio yields actual displayed 298. This is a successful finite-scene reconstruction, **not** a general proof of the source's private rounding implementation.

**Important source issue:** changing public **Physical Defense** field from 100 to 150 with real keyboard input did not change ANY of the four site displayed hits (the same was repeated in BOTH Chrome sessions). This does **not** establish correct nondefault-defense behavior, and our calculator cannot honestly mark it passing. It may indicate unresolved site input/reactivity or different underlying target defense semantics.

Reference also outputs DPS Single 464 and DPS Paired 547, which were **not** reconstructed because exact animation and attack-cycle frames used for those site numbers remain unobserved. The site calls its Damage Calculator work in progress. No unsupported universal DPS certification.
