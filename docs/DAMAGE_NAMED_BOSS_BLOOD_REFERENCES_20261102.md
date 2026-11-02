# Named boss Blood Loss references · source-controlled NG/solo snapshots · 2026-11-02

**Status: COMMUNITY-ATTRIBUTED PREVIEW, NOT GAME-CLIENT VERIFIED.** This is a small, manually reviewed set of numeric references; not bulk copied game data or a claim of independent current Regulation 1.17.3 acceptance.

## Supported scenarios and provenance

| Source boss encounter | Journey | Player co-op | Reported first / second / third / fourth Blood Loss thresholds | Derivation |
|---|---|---|---|---|
| Godrick the Grafted, Stormveil Castle | NG | none | 318 / 416 / 706 / 1163 | +98 / +388 / +845 matches blood correction 3003 |
| Malenia, Blade of Miquella, phase 1 | NG | none | 421 / 519 / 809 / 1266 | +98 / +388 / +845 matches blood correction 3003 |

Sources (numeric source pages, independently not in-game validated):
- https://eldenring.wiki.gg/wiki/Godrick_the_Grafted
- https://eldenring.wiki.gg/wiki/Malenia
- https://eldenring.wiki.gg/wiki/Resistance_Correction

**Important:** Correction 3003 is *inferred from agreement between the boss's reported thresholds and the generic correction table*, NOT directly audited from a named boss's Regulation binary or separately confirmed in-game. First-threshold and after-proc numeric consistency do not establish 1.17.3 game-client accuracy.

## Implementation and guards

- The picker is disabled by default; a player must explicitly select one of the two exact encounter IDs and click Apply. No approximate enemy name matching or numeric scraping at runtime.
- The picker **only** copies first Blood Loss threshold and inferred correction ID to the experimental simulator. It also clears hypothetical starting buildup to zero and unchecks immunity, disclosed in the visible message.
- All damage defenses, negations, player's AR, attack type, frame counts, and manually entered skill hit data remain completely unchanged. This prevents a correct boss status threshold from disguising fictional damage output.
- NG+, coop, Malenia phase 2 and all other enemies are **unsupported** by this named snapshot. Do not apply the NG solo values implicitly to other game modes.
- A fake/synthetic test sequence using two manually timed Repeating Thrust patterns with user-entered 100 base buildup predicts first threshold crossing on hit 5 for Godrick and hit 6 for Malenia. This tests **calculation logic**, not real game performance or real weapon affinity.
- No paid API, build-time network fetch or runtime database. Damage and data-gated research outputs remain noindex.

## Evidence backlog before verification

1. Independent game-client 1.17.3 observation of Godrick/Malenia status resistance and correction behavior under NG solo with exact input weapon/affinity/Arcane and no other status modifiers.
2. Independent source license review and additional boss pages with direct named-encounter game parameters.
3. Controlled per-hit video showing all four strike contacts and buildup/proc behavior, including meter decay, hit order, timings, buff state and actual damage.
4. Verify NG+/co-op modifiers separately before enabling dropdown variants. Explicit UNKNOWN on missing/reconciled sources; do not copy a conflicting quick-summary value.
5. Production Cloudflare artifact verification remains a separate Release Gate from GitHub merge and CI.

Do not import Bayle's quick-summary Blood Loss value because its wiki page quick summary shows 745 while its detailed NG stats table shows 744. Source conflict needs resolution before a named auto-fill can be published.
