# AR → Damage → AR: Context-preserving, untrusted URL workflow (2026-11-02)

**Purpose:** Complete an existing practical user journey without rerunning closed v1.17 source-table audits. The Weapon AR Calculator already computes five attack channels, but its former Damage handoff silently dropped weapon identity and character settings.

## Scope

- On the pinned public community v1.17 source (and only when weapon requirements are met), a contextual Damage link transports **five explicit attack channels**; unspecified elemental attack is **zero**, not the destination's 500-point demo default.
- The same URL also carries weapon family, exact source-defined variant, selected reinforcement, 1H/2H grip and STR/DEX/INT/FAI/ARC. No paid API, account, database, server state or localStorage.
- In Damage, a clear display-only source-context card shows the weapon/variant, upgrade, grip and attributes plus a link back to the AR calculator. On return, the AR calculator only chooses the variant if the separately loaded source dataset actually contains the exact requested variant; the source is never auto-loaded or accepted from an editable query alone.
- A prominent, responsive four-step workflow navigation links Weapon AR → enemy inputs → move/frame controls → status timeline. These are internal links only and do not infer undocumented enemy data or timing.
- A shared Damage scenario retains context **only while all five AR inputs remain identical** to the original imported values. Any AR edit or application of a different finite-source AR scene clears the old linked name. Editing enemy defense does not automatically invalidate AR provenance.
- Metadata transport is opt-in; legacy five-channel-only links are fully backward compatible, and direct manual Damage visits remain unaffected.

## Trust boundaries and fail closed

- The strings in URL parameters are **user-editable** and never prove that the values came from an authorized source or match the actual game client's Regulation. UI expressly says 'untrusted shared URL' and 'NOT authenticated'.
- Malformed, duplicate, partial or out-of-bounds context is ignored (no linked weapon card); independently valid AR channel values still import. Invalid AR numbers trigger existing error controls.
- Reopen URL is generated locally from strictly validated data; the variant is accepted only if the pinned source dataset enumerates it. All display text is written with `textContent`, no HTML injection.
- Correct AR is NOT damage: no automatic enemy defense/negation, weapon motion values, special effects, status buildup or current-game goldens; no upgrade of damage noindex or experimental statuses.
- For existing finite observed Uchigatana scenes, the new context handoff does not extrapolate the four independently reconstructed action hits or source-site DPS to other stats.

## CI acceptance

Unit checks: complete context roundtrip, 1H/2H, five stats, negative/ambiguous query validation, legacy links, URL source metadata never marked certified.

Real Chromium browser checks: visit a complete contextual handoff; confirm 376 physical and four zero channels; confirm weapon/variant/+25/2H and stats; inspect the exact return URL; edit AR to remove provenance; reject duplicate query context without losing separately valid numeric AR. Original Build→Smithing and Damage workflow smoke remains active.

**No repeat audits** of closed 487 weights, existing armor, classes, verified v1.17 AR scenes and spell goldens. GitHub merge/CI does not independently establish Cloudflare production deployment.
