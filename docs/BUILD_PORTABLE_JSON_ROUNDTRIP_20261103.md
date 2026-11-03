# Build Planner portable JSON round-trip — 2026-11-03

## Why this work

The October 30 V2 site brief expressly requires a **downloadable JSON Build plan** and browser-local import/export workflows in addition to local save and share URLs. The actual Build Planner already supported share URLs and a single local saved record, but had no portable file export/import. Implementing the missing part improves player portability and repeat use without adding SEO doorway pages, new third-party data, damage experiments, paid services, or an indexing claim.

## Exact user experience

- On the existing **/build-planner/** page, the character form now has **Download character JSON**, a local **.json file selector**, **Validate and load chosen Build**, and **Clear chosen file**.
- Explicit scope: starting origin, 8 numeric attribute values, optional **one selected community weapon ID**, independently selected \`ownsTarnishedPack\` and \`ownsSote\` switches, and the target RL from the previously added budget planner.
- NOT included: armor, six equipped weapon slots, talismans, spell loadouts, active buffs, weapon reinforcement/affinity, Smithing multiweapon shortlist, A/B pinned baseline, rune cash, local saves, screenshots, or real game save data. The file is titled a **character draft**, not a complete Elden Ring loadout or game save.
- Export produces only plain UTF-8 JSON with a fixed v1 \`BUILD_LAB_CHARACTER_DRAFT\` schema and an accurate content scope label; a browser-created downloadable Blob never passes through a server.
- Import requires the user to select a \`.json\` file (max **8 KiB**) and click to apply it. Source code validates the **exact** field list, required schema/version, original class identity, stat legality within class 1–99, target 1–713, boolean extra-content switches, DLC-origin availability, weapon ID syntax and real presence in the current local catalog, including SOTE gating.
- **All validation is completed before modifying any UI field**. If import fails, the entire current character is preserved and the error is explained without printing untrusted markup or executing file content.
- Success replaces only the character editor, selected optional weapon, content flags and target RL. It clears the temporary Smithing shortlist and pinned A/B comparison (not part of the file), and **does not overwrite localStorage saved Build**. User can explicitly save the newly imported Build later if desired.
- File selection and clearing never apply the chosen draft automatically. Both URL share links and local save/restore are still functional.

## Safety and accuracy

This is a user-originating planning format, not a signed game record or a game-client verified build. Users may import an intentionally chosen DLC flag; the website does not validate content ownership. Selected community-weapon records remain exactly as source-qualified and subject to the existing provenance limitations. No numeric AR, Damage, armor weight, screenshot, game authentication, private data or server calculation is claimed.

No remote upload, worker, database, perpetual monitoring, app secret, scheduled API, license-restricted data, third-party image or new SEO route. All portable state is local; the user controls whether to share the downloaded file.

## Technical SEO and acceptance

- Keeps the existing canonical **/build-planner/** and original 10 index-approved routes. Other research routes remain noindex. The historical 67 core + 63 auxiliary keyword source rows are unchanged.
- Reuses original V2 plan language for the user workflow, avoiding an unsupported new search-volume or "ready to rank" claim.
- Unit tests confirm valid file round-trips, no extra state, malformed documents, unknown/deprecated weapon IDs, SOTE and Tarnished Pack gates, target limits and file-size cap.
- Real Chromium E2E exercises a browser-created JSON download Blob, explicit local .json selection and import, no auto-apply, invalid stat rejection, unknown weapon rejection, target restoration, preserved local save and a 375px layout.
- PR must pass existing site verification, Build-to-Smithing Chromium and Weapon AR compatibility workflows. Only then merge and confirm exact production Cloudflare SHA and live UI.

This PR does NOT rerun the previously completed game damage validation work.
