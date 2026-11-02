# Damage per-hit observation evidence gate — 2026-11-02

## Added: local-only observation comparison

A local-only **UNREVIEWED** player-combat transcription and side-by-side difference report is embedded below the experimental Damage Calculator multi-hit timeline.

After calculating a deterministic scenario, the player must transcribe:
- A sample ID, observation date, actual App and Regulation versions shown in-game, and platform.
- One integer **observed total target HP damage per landed hit (including proc burst)**. The length must exactly match the entered model hits.
- Actual 1-based proc hit indices, or the explicit word `none` for no observed procs.
- Two different original PNG/JPEG/WebP screenshots: title/version screen and gameplay frame. Both are hashed locally (SHA-256) using the existing strict fingerprint tool. Image bytes never enter JSON, leave the browser or persist in storage.

The engine RECOMPUTES each supplied scenario and shows **observed total minus experimental prediction for each hit**, the maximum absolute difference, integer-rounded comparison counts and discrepancies in proc-hit positions. Rounded alignment counts do not prove the game's rounding or formula.

## Non-negotiable unreviewed publication gate

Each export has `recordType: UNREVIEWED-PLAYER-COMBAT-TRANSCRIPTION`, `reviewStatus: UNREVIEWED`, `independentlyReviewedScreenshotCount: 0`, `gameClientVerified: false`, and `publicationApproved: false`. The record contains the input scenario, the comparison trace, a game-version match flag and both fingerprints for later independent review. No automatic promotion to a real-game golden is permitted.

Two screenshots alone cannot prove an entire sequence; SHA-256 fingerprints prove only byte identity and cannot authenticate gameplay. Original video and screenshots must be retained by the observer. No screenshots are inspected by this site. The JSON is a user transcription, not current-client proof.

## Blockers

1. No current-Regulation independently reviewed multi-hit real-game golden has been added.
2. The community damage-ratio formula may round at different stages than the actual game. A matching display integer does not establish game parity.
3. Decay, target resistance correction, source status proc damage, timed equipment effects, actual animation timing and replayable equipment/NG/coop conditions are not verified.
4. A named Boss community blood threshold does not authenticate that player's weapon AR, enemy defense or target state.
5. Damaged/missing/duplicate/out-of-order observations are rejected. A version mismatch is displayed, not overwritten.
6. All experiments stay noindex; CI merge is NOT Cloudflare production deployment evidence. No paid APIs, network requests, persistence or uploads.

## Community Repeating Thrust data conflict

Eldenpedia Repeating Thrust lists status factors 100%/50%/50%/100% = **300%**:
https://eldenring.wiki.gg/wiki/Repeating_Thrust

Fandom Repeating Thrust comparison prose instead mentions **200%**:
https://eldenring.fandom.com/wiki/Skill%3A_Repeating_Thrust

The existing preset uses the explicitly broken-down Eldenpedia figures and is SOURCE-ATTRIBUTED, NOT game-verified. The discrepancy remains unresolved until observed in the actual selected Regulation and exact hit conditions.

## Test gates

- Numeric and proc mismatch reports, never automatic game certification.
- Fail closed on invalid capture metadata, malformed values, identical screenshots and incorrect hit counts.
- Invalidate cached evidence after edits and calculate again; export only a validated current sequence.
- App/Regulation and independent screenshot review are separate conditions.
- Keep user images locally; export metadata, manual inputs and hashes only.
