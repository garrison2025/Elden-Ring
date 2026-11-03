# Damage reference: independently observed website input sensitivity — 2026-11-03

## Verified source context, not the game's damage equation

This report separates **observed Tarnished.dev PUBLIC v1.17 website output** from the Elden Ring game client and from our explicitly entered community formula. It does not suggest that the site is correct or incorrect, nor that the actual game ignores enemy defense or negation.

All reports use the same Wretch STR15 / DEX20, other stats at base10, **Standard Uchigatana+25**, one-handed attack selection **1H R1-1, R1-2, R2-1, Charged R2-1**, Default enemy, NG, physical attack AR376. No game client or frame data was observed.

| Actual public-source observation | Reference website four displayed attack hits | Browser evidence |
| --- | --- | --- |
| Older source baseline, generic Physical Defense100; per-type Slash and negation inputs **not fully captured in that particular historic four-action sample** | **294 / 298 / 389 / 526** | [41379244818](https://github.com/garrison2025/Elden-Ring/actions/runs/41379244818), two real Chrome reads |
| **Enemy Def/Neg > Slash Def.** (source DOM input ID **VS Slash**) explicitly typed 100→150 **before first Show Table** in each new Chrome profile; generic Physical100, Slash negation0 | **294 / 298 / 389 / 526** | [41553272189](https://github.com/garrison2025/Elden-Ring/actions/runs/41553272189), two new first-table reads + consensus |
| **Enemy Def/Neg > Slash Neg.** (source DOM input ID **Slash Dmg Negation**) explicitly changed from **0.000 to 0.500** *before first Show Table* in each new Chrome profile; generic Physical100, VS Slash100 | **294 / 298 / 389 / 526** | [41555430297](https://github.com/garrison2025/Elden-Ring/actions/runs/41555430297), two new first-table reads + consensus |

**Raw-source input units:** Chrome typed 0.5, the website displayed **0.500**. We have not independently verified whether 0.500 means 50% (fraction), 0.5 percentage points, or another site-specific unit. In particular, the new evidence deliberately **does not call the experiment a 50% negation test**.

### Observed versus inferable

Confirmed:
- The two NEW target-input cases each launched two independent, clean Chrome profiles and set the actual real labeled Enemy Def/Neg input before clicking Show Table for the first time; the selected character, weapon, action list and remaining relevant enemy fields were checked.
- In each case, the public website's displayed attack totals were exactly **294, 298, 389, 526** in both independent browser sessions; the validator failed closed if these were inconsistent or any input snapshot was missing.
- The website displayed those totals unchanged under these UI input changes **in the exact tested cases**.

Unproven:
- That those input changes are actually wired into the source website's private displayed-hit calculation. An unchanged table alone does not diagnose a website bug, input mapping, output cache, or internal rounding mechanism.
- That the website is correctly applying enemy Slash defense or negation, or that the actual Elden Ring client is insensitive to either.
- That 0.500 means 50% reduction.
- Any source-site ↔ game-client Regulation 1.17.3 parity, enemy stat source, attack frame DPS, weapons other than one Uchigatana, or license to republish a third-party data corpus.

## Website update

- New source-site input-reactivity comparison section at the existing **/damage-calculator/** route. It dynamically renders three already captured source record rows with their exact four displayed hit integers and links to original run logs. It fetches **nothing** from the source at visitor runtime.
- Site code explicitly warns that the historical baseline did not fully record every type-specific enemy field and that both NEW source experiments' apparent unchanged hit output is not proof of game damage.
- Source raw 0.500 remains named as such, never marketed as an independently certified 50%.
- All manually entered AR, defense, status, buffs, attack type, frame tables, A/B comparisons and the original community formula remain unchanged. No attempt was made to force our defense estimate to produce the public website's constant numbers.
- The website remains **research/noindex**, not promoted for any of the five historical Damage keyword intents. No new SEO doorway pages, external database, paid API, database bill, cron task or backend.
- Two-source-input experiments have archived original logs and consensus CI; new pure and real Chromium browser tests verify 3×4 rows, provenance, no assumption on units, no injected HTML and 375px responsive scrolling.

The meaningful next requirement for **actual damage formula validation** is independently documented **game-client** weapon/move and named enemy defense snapshots with known inputs, not continued comparisons against a potentially insensitive reference website output table.
