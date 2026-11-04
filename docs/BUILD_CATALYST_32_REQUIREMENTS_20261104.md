# Build → 12 Sacred Seals + 20 Glintstone Staffs | evidence boundary | 2026-11-04

## Genuine implementation (no new route, no paid API)

The existing `/build-planner/` exposes `#build-catalyst-link` for a valid class and eight-stat vector. It carries only `origin`, all eight attributes, and explicit optional `tarnished=1` / `sote=1` switches. Exact URLs and return links are validated by the pre-existing strict `spell-build-handoff.mjs` parser; invalid, below-class, duplicate, unexpected or oversized links are rejected without importing any stat.

The existing `/spell-scaling-calculator/` now exposes **a distinct, explicit-click source screen** for the existing shipped `public/data/community-weapon-catalog.json` (487 records, source schema v1). That file contains **12 category `Sacred Seal` and 20 category `Glintstone Staff`** items. No catalog JSON is fetched until the reader clicks **Load local 32-catalyst requirements**. Importing Build does not load source data.

- Actual editable requirement inputs: STR / DEX / INT / FAI / ARC. Their original eight-stat context and class are preserved in a separate reversible Return to Build link. Changing any attribute clears *both* previously entered Incant Scaling readings to avoid comparing stale equipment-state values.
- Exact source-reported 5-stat requirements per catalyst and a conservative status: source-listed requirements met, attribute shortfall, source requirements unknown/disputed, or DLC switch disabled.
- Category switch and an optional 'source requirements met only' filter. All 12 seals + 20 staffs remain discoverable with the unfiltered view; these are not 32 independently current-client-verified items.
- A dropdown offers **only currently source-eligible Sacred Seals** for explicitly filling 'Seal A' or 'Seal B'. Choosing one clears both earlier manual scaling readouts. The user must enter two actual status-screen Incant Scaling readings obtained under comparable conditions. **Glintstone Staffs never go into a Sacred Seal scaling field**; a separate link leads to the existing source-scoped seven-sorcery calculator.
- No auto-fill of Incant Scaling, sorcery scaling, reinforcement, attack rating, damage, hybrid scaling, passive effects or competitive ranking. No third-party runtime fetching, backend, paid API, gamedata redistributions or added indexable URL.

## Source and numerical integrity

- Dataset: `public/data/community-weapon-catalog.json` + `validateCommunityCatalog()`. Base game = version-unknown community facts or specifically pinned v1.17 requirement-only records. Expansion items = named secondary sources (NOT 1.17.3 client certification).
- Pure `screenHistoricalCatalysts()` checks requirements against the same five primary player attributes, with `applyTwoHandBonus:false`. Never apply an ordinary 1.5× STR two-hand shortcut to Sacred Seals or staffs.
- `hasDisputedRequirements()` triggers UNKNOWN, not a recommendation. Shadow of the Erdtree items remain DLC_LOCKED until the separate owned-content switch is on. No item comparison automatically assumes acquisition or DLC ownership.
- Invariant: historical requirement screen success is **not** game-client parity, not a claim of PvP optimal catalyst, not a 'best staff' ranking, and not proof of spell scaling with FAI/ARC. Actual manual Incant Scaling comparison remains the existing primitive and does not imply equal damage.
- Sources, 1.17 vs 1.17.3 versions, game-parameter rights and source conflicts must remain distinguished from current-game validation.

## SEO/GSC and release scope

- Existing useful search-intent pages: `/spell-scaling-calculator/`, `/spells/`, `/build-planner/`. Adds distinct interaction and cross-page coverage for historically mapped Sacred Seal, staff, incantation and Faith Build queries; **not** a new page per catalog item or per keyword.
- The existing 67 US Semrush keywords + 63 historical auxiliary rows remain unchanged. Their search volume/KD, origin market and rankings are not re-measured; historical mapping ≠ full functionality or SEO improvement.
- Source-configured production gate stays **27 index-eligible user-task pages / 5 noindex research pages**. No new URL, canonicals, sitemap or indexing promotion in this change.
- GSC Search Performance clicks/impressions/indexed-URLs have not been consulted in this PR; neither passing GitHub CI nor a successful Cloudflare deployment could itself establish Google ranking gains.

## Quality gates

1. Node tests verify original non-DLC and DLC requirements (Finger Seal, Golden Order, Erdtree, Dryleaf, Meteorite, Maternal), exact 12+20 catalog partition, unknown/fail-closed boundaries and original 8-stat round trip.
2. Real 375px mobile Chromium exercises no automatic catalog fetch, 32 rows following explicit click, selecting eligible seal clears both demo/manual scaling readings, an actual requirement status changing after the user edits Faith, stale results rejected on malformed INT, and original class/stats preserved across Build→Catalyst→Build.
3. Existing Browser/AR/static/site-index/mobile suites must remain green before merging. A GitHub merge is not a separately verified Cloudflare live serving revision or GSC search ranking result.
