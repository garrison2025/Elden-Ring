# One-file combined Build + equipment backup — 2026-11-03

## Why this improves the original V2 product workflow

Two separate JSON features ALREADY EXIST: (1) a character draft with starting origin, eight stats, one optional weapon and target RL and (2) a six-weapon/four-armor/four-talisman/ten-spell equipment draft with two Crystal Tears, Great Rune name and manually entered max-load. The original complete-site PRD expects a portable Build with the core tools working together. Until now, players had to transfer and restore TWO separate files, potentially applying mismatched origins or DLC settings to equipment.

This change adds exactly ONE **combined backup and import action on the existing indexed Build Planner** while reusing existing logic, catalog and standalone export formats. It does not duplicate equipment calculations, create a separate indexable URL, fetch third-party data, rerun Damage Calculator tests or create paid hosting.

## New combined file contract

Top-level strict v1 document \`BUILD_LAB_CHARACTER_AND_EQUIPMENT_DRAFT\` / \`CHARACTER_STATS_AND_EXPLICIT_EQUIPMENT_SLOTS_ONLY\`, maximum **20 KiB**; exactly two nested objects:
- \`character\`: same exact \`BUILD_LAB_CHARACTER_DRAFT\` v1 source-scoped character schema: original/opt-in extra starting class, eight legal attributes, selected optional real community weapon ID, two independent DLC switches, informational target RL
- \`equipment\`: same independently tested \`build-loadout.mjs\` v1 schema: six optional real weapon IDs and manual weights; four named armor slots and user/source weight metadata; four talisman labels, ten spell labels, two tear labels, one Great Rune label, and actual user-entered max equipment load

**Explicit exclusions:** actual save-game data, purchased DLC entitlement, inventory, rune cash, Smithing shortlist, pinned A/B comparison, optional preloaded armor source cache, effective derived HP/AR/defense or combat damage, Great Rune/Physick *activated-state toggles*, external catalog binaries, localStorage saves and passwords.

## Atomicity, evidence and safety

- No server, database, account, payment, image upload or runtime paid API. Browser File + Blob only. All data is provided by the player, not extracted from the game.
- Export only after explicitly opening the EXISTING equipment editor; never silently bundle a guessed empty set of slots.
- Input selection alone **does not import**. User must click **Validate and load BOTH parts**.
- **Full preflight BEFORE mutation:** exact top-level and nested equipment field allowlists; version and scope; character class and individual stats; expansion/origin opt-ins; all equipped weapon source IDs against the current bundled catalog, including independent Shadow of the Erdtree / Tarnished Pack gates; numeric max load and manual weights; valid text/slot counts.
- Unknown armor weights or mismatched/absent opt-in armor reference continue to display **PARTIAL/UNKNOWN** in the existing equipment calculator. No false game-current-patch validation or assumption that unknown values are zero.
- If and only if preflight is successful, the character and equipment editors are updated together. Unexpected render errors trigger best-effort rollback of BOTH previous editor states. UI errors are shown without interpreting or injecting JSON as HTML.
- Optional temporary equipment shortlist and pinned A/B comparison are cleared on successful import (not part of JSON), while prior saved character AND prior locally saved equipment remain untouched. Existing separate character-only and equipment-only file export/import remain available.

## Verification gates

- New pure unit tests create full multi-slot drafts and verify exported file roundtrip, file bound, strict extra fields, invalid JSON, nonexistent weapon IDs, and independence of the two DLC switches.
- Real Chromium browser smoke explicitly opens the equipment editor, enters original sword and manual armor weight and max load, captures actual browser-created Blob, clears the live editor, imports the saved combined JSON, verifies restored class/level/target and equipment slots, rejects invalid character data and fabricated weapon ID without replacing either previous part, and checks old local saves unchanged.
- 375px phone layout checks the combined action buttons. No new sitemap entries or keyword pages; the existing ten approved pages remain canonical and other research routes noindex. Original user data 67 exact + 63 auxiliary keyword rows unchanged.
- Merge after existing Static Verification + Build-to-Smithing browser smoke + Weapon AR compatibility CI all green; then verify exact Cloudflare production deployed SHA and visible new section.

This is a **user-authored planning backup**, NOT a verified game-save export, game-client damage proof or licensed game database.
