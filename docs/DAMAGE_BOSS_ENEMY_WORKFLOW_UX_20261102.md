# Boss Blood Loss source ↔ Enemy step UX closure — 2026-11-02

## Why this is a real workflow improvement

The website already contained exactly TWO manually attributed community NG/solo Blood Loss threshold series (Godrick/Malenia). They were buried in the multi-hit status timeline, far below the Enemy table. The actual Enemy section showed fictional defense/negation inputs and had no accessible named-target source selection. This change reuses the existing records, without a new data audit or changing the damage formula.

## Implemented

- Move the existing single Boss source selector and Apply button to the **Enemy defenses & negation** step. One source selector, one explicit Apply action: no duplicated controls or divergent boss IDs.
- On a user selection, locally render the boss name, encounter, phase, NG/solo restriction, first and next three source-reported Blood Loss thresholds, inferred Blood Loss correction ID and exact community source link. No network fetch, no client data import.
- **Preview does not alter any model input**. Only clicking Apply copies Blood Loss type, base threshold and inferred correction, resets starting buildup to zero and clears the immune checkbox. The user may then move to the existing status timeline via an in-page link.
- Weapon AR, enemy defense/negation, attack style, motion values, recovery frames, situational buffs, NG+, coop, HP burst and other statuses remain unchanged. The dummy enemy table stays explicitly fictional until the player replaces it with documented values; selection alone does not imply a boss-specific damage calculation.
- Changing the selected boss does not apply the new values. Manual edits to status type, threshold, correction, starting buildup or immunity clear prior source-applied provenance; the copy remains a manual input until explicitly reapplied. Previous calculated timeline and draft evidence are invalidated by the existing controls.
- Keep source disclosure clear: Correction 3003 is inferred from the community-reported Blood Loss thresholds, **not** independently extracted from the named boss's regulation. Neither case is verified against actual Regulation 1.17.3 gameplay.
- Add responsive metric display and real Chromium interaction tests for correct preview, no automatic mutation, source application, unchanged damage inputs, switching between two bosses and manual-edit source attribution removal.

## Preexisting data retained verbatim

| Source boss (NG, solo) | Blood threshold series | Correction ID |
|---|---|---|
| Godrick the Grafted, Stormveil | 318 / 416 / 706 / 1163 | inferred 3003 |
| Malenia, Blade of Miquella, phase 1 | 421 / 519 / 809 / 1266 | inferred 3003 |

Sources: [Godrick](https://eldenring.wiki.gg/wiki/Godrick_the_Grafted), [Malenia](https://eldenring.wiki.gg/wiki/Malenia), [Resistance Correction](https://eldenring.wiki.gg/wiki/Resistance_Correction). See `docs/DAMAGE_NAMED_BOSS_BLOOD_REFERENCES_20261102.md` for the existing evidence ledger and unsupported modes.

## Acceptance and release claims

Static and browser CI must succeed for the exact PR HEAD and final merged main. The page stays noindex until the experimental damage model meets its independent evidence gates. Cloudflare UI deployment must be verified independently from GitHub merge status. No paid API, asset licensing change or fresh game truth is claimed.
