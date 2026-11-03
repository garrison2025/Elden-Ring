# Build → Equip Load: source-scoped equipped draft transfer (2026-11-03)

## Why this change
The V2 PRD expects a real cross-tool workflow from Build Planner to equip-weight/roll checks and Endurance planning, while forbidding assumptions about unknown equipment. Both tools already calculate independently, but did not let users directly transfer a calculated *equipped* total. The previous shortlist handoff included candidates, not equipped gear.

## One user-facing workflow, no duplicate pages
- Build Planner now offers a source-marked link to Equip Load only when its actual equipped slot evaluation returns a **nonempty**, complete numeric total and no incompatible talisman combinations. Partial gear, unknown weights and unwearable selections never transfer known subtotal as if it were an exact equipped weight.
- The link contains only draft total weight (0–999, three decimal places), optional user-entered maximum (0–999, positive) and a fixed source name. No usernames, private inventory, spells, character attribute vectors or item names are sent in URL. Basic numeric parameters can be logged by hosting servers; they are not game data authentication.
- The destination is an explicitly labeled UNVERIFIED BUILD DRAFT. The live game-value roll checker remains completely blank until the visitor clicks an option.
- With a max load supplied, **Try draft values** may populate the roll checker for hypothetical arithmetic. The resulting tier is only for the entered numbers, not proof that the real game has those amounts. An absent max disables this action.
- **Plan Endurance** separately copies only draft weight into the pre-existing Wretch 10–99 reference planner. That tool accepts hundredths, whereas Build gear supports thousandths; this transfer always rounds **UP** to the next 0.01 and explains the conservatism.
- Invalid, duplicate or unexpected URL parameters fail closed. Normal Equip visitors see no draft panel. Existing actual game-value inputs, equipment saves, Build JSON backups and entire weapon/database model remain unchanged until an explicit button click.
- The draft remains provenance-labeled when applied, until the user edits the transferred values. This is NOT a game-client verified build; independent source-site v1.17 reads do not prove current Regulation 1.17.3 gameplay.

## SEO, performance and release gates
- This enhancement uses only the existing two approved URLs: /build-planner/ and /equip-load-calculator/. The current ten approved sitemap routes, canonical structure and research noindex pages remain unchanged. No keyword doorway pages, new source datasets, paid APIs, servers, images or background monitoring.
- Pure boundary tests ensure only bounded numbers and a source flag cross the link. Browser tests cover empty Build, complete equipped set, no automatic game-value filling, explicit light-roll use, Endurance precision, absent max, malformed URL, and 375px mobile.
- Release only after Static site verification, Build-to-Smithing Chromium smoke and existing Weapon AR compatibility are green, followed by a Cloudflare deployment SHA check.

## Source / trust boundary
Known community weight or a source-site displayed number can be used as a draft planning input but is not certified player-in-game weight. An equipment total excludes unverified attributes or effects. If any occupied equipment slot has unknown/disputed weight, or equipment cannot be legally worn together, the handoff is withheld.
