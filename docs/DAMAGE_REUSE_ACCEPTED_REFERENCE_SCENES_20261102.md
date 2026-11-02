# Damage Calculator source-reviewed quick starts — 2026-11-02

## Objective

Reuse **already accepted finite Tarnished.dev public v1.17 source-site observations** without repeating audits or confusing those observations with the game's Regulation 1.17.3 client. The UI previously showed accepted Uchigatana AR and four action hit values as inert tables; this increment makes appropriate source fields directly useful in the manually entered calculators.

## Controls and accepted source scope

1. **Use observed AR in the manual calculator:** exactly three source-site, twice-observed Wretch / Standard Uchigatana +25 / one-handed / no effects reference scenes: STR15 DEX20 => physical AR376, observed source single/paired DPS464/547; STR20 DEX20 => AR388 and observed source DPS483/570; STR15 DEX25 => AR392 and observed source DPS489/577. Import explicitly resets all four other AR components to 0; the imported AR is a single physical source number.
2. **Replace move rows with this source action:** only STR15 DEX20, four once-chosen per-hit actions with independently matched public-site results. R1 1: MV100 / observed hit294; R1 2: MV101 / hit298; R2 1: MV125 / hit389; charged R2 1: MV160 / hit526. The MV source is an independently documented Katana action-data reference, and its hit output has been compared to a real public-site browser result in two sessions. **Only move label and MV are copied.**
3. Existing enemy defense and negation, damage buffs, status, AR during a move-only copy, attack type, frame counts and per-hit status buildup are never silently populated. An action import clears frames and buildup, requiring explicit user evidence before a frame sequence or proc scenario can calculate. Changing the selected source scene does **not** change manual inputs until the user clicks Apply; applying updates invalidates previously calculated frame/status results.
4. A four-action input for any other STR/DEX combination is rejected; it cannot extrapolate from the three observed AR scenarios. The same goes for unobserved AR scenes.
5. UI text no longer says the app has no moveset or status abilities. The replacement explicitly distinguishes 3 finite AR source scenes, 4 independently reconstructed source hit rows, community boss bleed inputs and experimental hand-entered status/frames models.

## What has NOT been established

- The four action's separately listed source hit damage is not imported as the computed result of the manual damage engine. Its motion-stage integer rounding differs for at least R1 2. The source site also displayed unchanged hit values after its own defense-field change from 100 to 150. Neither the manual damage engine's enemy behavior nor general source-site DPS have matching effective inputs and rounding/timing data.
- No new in-game recordings, enemy defense table, status buildup measurement, animation timing, source-version upgrade or current-game certification was obtained. All new controls are UI workflow improvements, not additional scientific evidence.
- No cloud/paid APIs or browser storage; Damage remains noindex.

References are the existing pinned `public/src/tarnished-v117-scoped-reference-scenes.mjs` and `public/src/v117-four-uchi-real-moves.mjs`, plus the source acceptance documents already in the repo; do not rerun the completed item-table verifications to raise counts.

## Regression

Pure module tests gate exact reference scenes and missing values. The real Chromium browser smoke executes the UI buttons: copying the expected 376 AR across five channels, copying R1 2 MV101 while leaving frames and status blank, blocking the action in the unobserved STR20/DEX20 context, then copying the accepted AR388 scene. Existing source regression suites remain required for acceptance. GitHub CI results do not prove a Cloudflare Pages release.
