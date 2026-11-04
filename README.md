# Build Lab — unofficial Elden Ring calculators

**2026-11-04 pinned-source model:** The existing Seal Calculator now has a separate optional v1.17 mathematical mode. After explicit user-controlled loading of the public pinned 3296-variant source, it can compute source-version Holy-channel seal and Magic-channel staff scaling from STR/DEX/INT/FAI/ARC, reinforcement and source correction graphs, plus same-family A/B comparisons. It never auto-fetches or overwrites manual in-game A/B readings. [Formula/source QA](docs/PINNED_V117_CATALYST_SCALING_20261104.md). These are source-derived numerical results, NOT current Regulation 1.17.3 game-client measurements or proved incantation damage.

**2026-11-04 catalyst follow-up:** Build Planner now safely hands its class, complete eight stats and DLC flags to the existing Seal Calculator. The seal page can explicitly load and source-screen 12 historical Sacred Seals and 20 Glintstone Staffs from the shipped 487-row catalog, show requirement gaps, and insert only an eligible Seal name into the existing manual Incant Scaling A/B comparison. Picking a seal or editing attributes clears earlier scaling readings. No invented catalyst correction curve, current-patch spell damage, third-party auto-fetch, sitemap expansion or GSC performance claim. [Source and QA contract](docs/BUILD_CATALYST_32_REQUIREMENTS_20261104.md).

**2026-11-04 enhancement:** The existing talisman hub compares fourteen separately double-observed v1.17 Wretch-10 talismans, while Build Planner offers an explicit first-empty-slot chooser with duplicate, tier-compatibility and full-slot safeguards. No general combined talisman buffs or 1.17.3 game-client accuracy is claimed. [Evidence and regression contract](docs/TALISMAN_COMPARISON_BUILD_PICKER_20261104.md). GSC impressions, clicks, rankings and index counts are not inferred from build/deploy status.

A free, static, privacy-conscious calculator website. No API keys, backend, payments or database.

**2026-11-04 public-source SEO gate (29/3):** Two formerly internal pages are now separately production index-eligible: `/weapon-data-workbench/` (advanced affinity/upgrade source explorer) and `/weapon-source-review/` (72-source audit with 8 named disputed weapons / 9 actual disputed fields pre-rendered in crawlable HTML). Three developer-only pages remain noindex: `/weapon-ar-lab/`, `/weapon-ar-validation/`, and `/game-evidence-queue/`. All previews remain noindex; the approved sitemap contains 29 URLs. Original 130 historical keyword mappings remain unchanged. Index-eligibility does not imply Google indexing or current-game data certification. See [release audit](docs/PUBLIC_WEAPON_SOURCE_SEO_RELEASE_20261104.md).

**Production canonical domain:** https://eldenringcalculator.com/ (live official HTML, sitemap and deployment revision verified on 2026-11-03). Cloudflare's automatically assigned pages.dev hostname is out of scope; no redirects were modified. The source build permits 29 user-task and public-reference HTML routes to be indexable (including the advanced weapon data explorer and 72-reference source audit), while three developer-only research HTML routes are noindex and excluded from sitemap; Cloudflare previews remain noindex. These code rules do not by themselves verify what Google has indexed. Contact: contact@eldenringcalculator.com.

**Not production-validated:** Real Weapon AR (research profiles only), real opponent damage, actual in-game armor optimization, spell scaling and full equipment simulation. The AR synthetic fixture is explicitly fictional; the existing AR page is indexable but does not claim current-game-client certification.

## Run locally

Requires Node.js 20 or later. There are **no npm dependencies**.

```bash
npm test
npm run build
python3 -m http.server 8080 -d dist
```

Visit `http://localhost:8080` and try every calculator. Viewing the HTML directly via `file://` may work, but serving with a local HTTP server is recommended for ES module imports.

## Cloudflare Pages (free tier)

- Connect this repository through Cloudflare Pages.
- Framework preset: **None**.
- Build command: `npm run build`
- Build output directory: `dist`
- Node.js 20+.
- The `main` branch generates released SEO URLs under **https://eldenringcalculator.com** from `PRODUCTION_ORIGIN` in `scripts/build.mjs`. Merely setting `SITE_URL` in Cloudflare does **not** override the production-main origin.
- Branch previews and local research builds remain `noindex` by default; the production allowlist contains 29 user-task and public-reference HTML routes, while 3 developer-only research routes remain noindex; preview builds remain noindex.
- In **Cloudflare Workers & Pages → existing project → Custom domains**, verify the apex domain is shown as **Active**. A Cloudflare DNS zone alone does not prove a Pages custom-domain binding.
- Configure Cloudflare **Bulk Redirects** separately for `elden-ring-5i9.pages.dev` → `https://eldenringcalculator.com` (301, preserve path/query). A static `_redirects` catch-all would also affect the new custom host and can create redirect loops.

Full launch, email and GSC checklist: [SEO/GEO domain migration guide](docs/SEO-GEO-DOMAIN-LAUNCH-CHECKLIST.md).

## Accuracy and game-data rules

- The calculator relies on a small documented set of baseline stats and numerical formulas with tests.
- No official images, game assets, game binaries or copyrighted icon packs are bundled.
- The two extra-content classes are optional; only select one if your edition includes it.
- Public Tarnished.dev v1.17 numeric parity tests now cover 487/487 directly observed weapon weights (including five genuine zero-weight items verified against an empty-load and 3.5-Longsword positive control), 460/487 directly observed five-stat requirements (all 460 agree with our pinned v1.17 source; 27 remain not directly observed); pinned v1.17 minimum requirements are independently source-mapped for 487/487, including 27 that the public site did not directly display, 86 previously approved AR input cases, and 347/348 additional direct +0 AR comparisons (historical browser audit: one Icerind Hatchet AR discrepancy, now corrected ONLY at its exact independently observed input). These are **version-scoped competitor comparisons, not current-game-client proof**. Game installation is not required for this public-site benchmark, but third-party data reuse rights, feature-specific completeness and indexing quality gates remain separate. Do not remove the research warning or site-wide `noindex` prematurely.
- Official game patches require data review, not necessarily a code change; see `docs/RELEASE_GATE.md`.
- Inputs are processed in the browser. No analytics or advertising scripts are integrated.

## Keywords / content architecture

The product specification and keyword study are in `docs/BUILD_SPEC_V2.md` and `docs/keyword-research.xlsx`. These are research inputs, **not permission to publish a page per keyword**. Multiple calculator routes are implemented; several are `noindex` previews. Additional indexed routes require accurate capabilities, validated unique search intent, and production QA.

## Tests

`npm test` runs the core, class, rune, load and synthetic AR engine tests. These tests do **not** prove parity with current in-game AR or opponent damage. Run browser smoke checks and current data validations before production indexing.

This is an unofficial fan project unaffiliated with FromSoftware or Bandai Namco Entertainment.

## Direct numeric comparator progress (2026-11-01)

The current real-site observation reports: [86 historical AR cases](docs/TARNISHED_DEV_86_CASE_PARITY_20261101.md), [348 new +0 AR cases with one unresolved numerical discrepancy](docs/TARNISHED_DEV_V117_EXPANDED_348_AR_20261101.md), [487 directly observed individual weapon weights](docs/TARNISHED_V117_FINAL_487_WEIGHT_EVIDENCE_20261101.md), and [460 directly observed minimum weapon requirements plus 27 pinned-source-only values](docs/TARNISHED_V117_FINAL_487_REQUIREMENTS_EVIDENCE_20261101.md). The website's validation-status page distinguishes public comparator-only data from original community source fields. Armor/Build-effects/Damage/Spell accuracy and weapon component damage still require separate site observations. No game client is needed for the user's chosen public-v1.17 website comparator acceptance.

## Numeric verification standard — Tarnished.dev only (2026-11-01)

**User-approved release definition for calculated numbers:** use the **real rendered v1.17 Tarnished.dev calculator** as the **sole numeric truth**. With identical attributes, weapon/armor/spell/enemy selections, reinforcement, affinity, handedness and active effects, a matching output is an accepted comparison. Third-party game tables and the current game client are NOT extra numeric pass/fail gates. Third-party license/asset rights, site indexing and production QA remain distinct operational gates.

- Live Chromium verified all four Tarnished.dev calculator pages: Build Planner, Weapon AR, Armor Optimizer and Damage Calculator; each displayed **Elden Ring Version: v1.17**. [Browser evidence](https://github.com/garrison2025/Elden-Ring/actions/runs/41273735172).
- Each numeric golden requires the comparator version, input state, actual displayed result and independent repeat. **Tarnished.dev site output prevails** over computed arithmetic from a different dataset if they conflict. The original Icerind one-point public-site AR discrepancy has a narrowly scoped, fully disclosed exact-input website correction (184 where source arithmetic remains 183), with no global near-integer adjustment.
- Other-source 1.16/1.17.3 armor/spell differences, deliton source completeness, independent game-version capture and third-party build-calculator archives are **research**, not open requirements to certify Tarnished.dev-only numeric parity. Do not prevent numerical parity sign-off solely because those other sources differ.
- User-approved detailed rulebook: [sole comparator acceptance policy](docs/TARNISHED_ONLY_NUMERICAL_ACCEPTANCE_POLICY_20261101.md).

## Remaining-only Tarnished.dev acceptance review (2026-11-01)

**No repetition of already accepted 549/514 armor goldens or previously approved weapon data.** The remaining **19** source armor IDs are fully categorized: 6 legacy Brave's names, 6 Ragged names, 5 other unselectable names, and 2 duplicates/miscategorized existing items. They are **UNOBSERVABLE**, not numerical discrepancies. The local armor optimizer now **defaults to site-verified evidence only**: 549 eligible Poise candidates, or 514 stat-neutral per-piece candidates for each other defense/resistance objective; an optional clearly labeled source-only research mode remains separate.

The known one-point Icerind Hatchet site mismatch (real v1.17 UI 184 vs old source math 183 at +0 1H STR60/DEX60/INT30/FAI30/ARC30) has a **single explicit exact-input site-golden adjustment**. The eight old two-browser site goldens are reused in CI; all other weapon AR math remains unchanged.

**Do not claim all site features numerically verified:** Tarnished.dev's Armor Optimizer has per-property minima, maxima and multipliers not implemented by our single-objective local optimizer; its Damage Calculator selects actual enemy/NG/movesets and active effects, while ours is a manual-defense estimate; dynamic spell/talisman/tear stacking and stat-changing armor contexts also lack equivalent implemented models. These are **feature parity gaps**, not another backlog of weapon/item fields. [Final remaining-only classification](docs/TARNISHED_V117_REMAINING_ONLY_FINAL_AUDIT_20261101.md).

## Direct Tarnished.dev armor site matching (2026-11-01)

**Large batch passed:** all 568 original armor records were attempted against the REAL public Tarnished.dev v1.17 Build Calculator, each on two independently launched Chromium instances; **543/568** passed the first batch. A separate double-browser alias/boost-helm recheck recovered **six additional distinct items**; **549/568** now have directly verified Weight/Poise, and **19** remain unapproved. The local source disagreed on **23 weights** and **531 Poise values** among the 543 accepted items. The user-initiated armor loader overrides **1,098 directly observed Weight/Poise fields** across those 549 unique item IDs, plus **6,168 site-derived damage-negation/resistance values across 514 stat-neutral armor pieces**. The two live Chromium browser passes also agreed on all **6,516 rendered field outputs** for the 543 selected armor items. **29 stat-changing pieces** are deliberately excluded from generalized per-piece defense corrections; six more aliases have Weight/Poise-only goldens, while 19 source IDs still lack approved distinct direct observations. Full armor-optimizer combination parity is still unverified. [12-field site audit](docs/TARNISHED_V117_568_ARMOR_12_FIELDS_SITE_PARITY_20261101.md) · [six additional unique armor aliases](docs/TARNISHED_V117_ARMOR_SIX_ALIAS_RECOVERY_20261101.md). [Full 568-source-candidate browser evidence](docs/TARNISHED_V117_568_ARMOR_WIDE_DIRECT_EVIDENCE_20261101.md) · [earlier 4-item double-read](docs/TARNISHED_V117_FOUR_DIRECT_ARMOR_PIECES_20261101.md).

## Additional exact-input AR and combat source audits (2026-11-01)

- **30 new real v1.17 AR input cases passed twice**, including all 13 regular affinities, intermediate regular reinforcement, somber +5 and 1H/2H. Alongside the prior 86 approved public-site AR cases, **116 exact-input comparisons matched**. The original +0 direct-site browser audit recorded **347/348** before its documented single-case Icerind +0 boundary fix. Reusing those same frozen browser goldens (no re-browsing), the updated calculator targets **348/348 exact-input parity** after the scoped correction, pending passing CI. [Source](docs/TARNISHED_V117_BROAD_AR_30_VERIFIED_20261101.md).
- **Armor source-level completeness, not game-client parity:** 568 unique armor records, 13 metrics, **7,366 / 7,384** valid numeric source values after signed-negation fix, **18 UNKNOWN** malformed-source fields. All 18 have separately attributed secondary research readings, but **0 are automatically substituted**. The source does not certify Regulation 1.17.3 or permission to rebundle third-party tables. [Source](docs/ARMOR_568_13_METRICS_SOURCE_AUDIT_20261101.md).
- **Current Regulation 1.17.3 spell FP cross-source audit:** 10 individually sourced spell examples have 7 legacy agreements, **2 outdated FP costs** (Black Flame 15 → 18, Ranni's Dark Moon 62 → 57), 1 exact-name absence (Catch Flame) and an explicitly reviewed Terra Magicus → Terra Magica rename. The 169-entry older community source is **NOT a current-version approved spell database**. The current public site rejects automated CI HTML fetch with HTTP 410; we do not bypass this or invent full 214-row parity. [Details](docs/CURRENT_1173_SPELL_FP_LEGACY_TEN_CASE_AUDIT_20261101.md).
- **Spell and enemy schema limitations:** pinned community source contains 71 sorceries, 98 incantations, 87 talismans, 106 bosses and 115 creatures. This source has no numeric spell scaling, per-talisman effect stacking or enemy per-type defense/negation fields; a roster is not a PvE combat simulator. [Source](docs/SPELL_TALISMAN_ENEMY_PINNED_SOURCE_COVERAGE_20261101.md).

These tests are intentionally **evidence-tiered**, not a claim of 100% numerical validation, accurate spell/damage models or game-data redistribution rights. The current source-built indexing gate allows 29 user-task and public-reference routes and excludes three developer-only research routes from the sitemap; source-limited combat tools still disclose validation limits. Actual Google indexing is not established.

## Latest usability work (2026-10-30)

The Build Planner can send its eight stats to the Class Optimizer and its level plan to the Rune Calculator. Rune farming yield is an optional, user-supplied estimate, not a measured farm rate. Equip Load now gives action-oriented reduction thresholds. Invalid inputs clear stale displayed results. See `docs/ITERATION_20261030.md`.


## Respec planning and private local storage (2026-10-30)

- `/respec-planner/` compares a character's current and proposed eight stats under the same starting class and level budget. A respec is valid only when the total points are allocated exactly. It does not simulate gear, unlock conditions, or consumables.
- The respec page is `noindex` pending separate search-intent verification; it is accessible through the homepage and Build Planner.
- In Build Planner, saving is **opt-in**: Save locally, Load saved, and Delete saved work using this browser's `localStorage`. Shared URLs contain only origin and eight stat values, not identity information.


## Weapon AR evidence comparator (2026-10-30)

Research-only \`/weapon-ar-validation/\`: locally import candidate weapon parameters and independent AR observations, compare totals and per-element values, then export CSV or JSON regression reports. 3 bundled reference observations are synthetic and deliberately fictional. All user-entered observations remain \`UNREVIEWED\` until real game screenshots, data rights, game version and gold tests have been checked. This is an accuracy-tooling milestone, **not** publication of a real Weapon AR calculator.


### Automated AR comparison gate

Run \`npm run verify:ar\` for the **fictional** fixture regression used by GitHub CI. To compare candidate parameters with separately recorded observations offline:

\`\`\`bash
node scripts/verify-ar.mjs --profile ./candidate.json --observations ./observations.json --out ./ar-report.json
\`\`\`

The command exits nonzero when any recorded total or element differs, when data is incomplete, or when versions conflict. An exit code of zero means **only** that supplied numbers matched; it never proves in-game accuracy, data reuse rights, or a supported regulation. Never publish manually transcribed data without independent review.


## Manual Weapon Requirements Calculator

\`/weapon-requirements/\` provides an independent, browser-only attribute threshold checker using **player-entered** weapon requirements. For ordinary two-handed wielding, effective STR is floor(1.5 × STR); DEX, INT, FAI and ARC are unchanged. It offers a special/paired grip option to disable the bonus, exact deficit breakdown and sharable numerical links. Build Planner can pre-fill current stats via URL. Example 16 STR / 24 STR is grounded in the publisher's Advanced Stats guide, but the tool does not bundle or assert a weapon database, AR values, equipment effects or damage formulas.

The page initially remains \`noindex\` until the live interaction and individual keyword intent are verified, independently of incomplete Weapon AR research.


## Custom Armor Optimizer — manual-entry preview

\`/armor-optimizer/\` is a genuinely functional, research-stage **manual-data** optimizer.
Users enter up to twelve candidates per armor slot using CSV columns
\`slot,name,weight,score,poise\`, choose maximum equipment load, reserved non-armor
weight, load tier, minimum poise and an optional per-poise score preference.
The engine exhaustively compares up to 13⁴ = 28,561 combinations (including
empty slots) and returns five top combinations.

**Critical distinction:** The user-entered \`score\` is a subjective additive
comparison metric; it does **not** reproduce Elden Ring's damage-negation
formula. The bundled starter pieces and values are fictional. The tool does
not provide real armor item data, weapon data, or legal permission to
redistribute game content. No user data is uploaded or persisted, except a
CSV the user explicitly downloads. Winning equipped weight can be opened in
the existing Equip Load Calculator. The route stays \`noindex\` until
quality review and real non-brand keyword/SERP validation.


## Smithing Stone Calculator (2026-10-30)

\`/weapon-upgrade-calculator/\` calculates required and missing materials for **regular +0–25** and **somber +0–10** weapon reinforcement. The rules are documented in [Eldenpedia Smithing Stones](https://eldenring.wiki.gg/wiki/Smithing_Stones), [Somber Smithing Stones](https://eldenring.wiki.gg/wiki/Somber_Smithing_Stone) and the Gamer Guides reinforcement table. Regular stones [1]–[8] use a 2/4/6 schedule per grade (96 total from +0 to +24); +25 uses an Ancient Dragon Smithing Stone. Somber grades [1]–[9] each use one stone; +10 uses a Somber Ancient Dragon Smithing Stone. The site computes interval totals, subtracts user-entered owned inventory, details each step and exports a CSV missing-materials checklist.

The calculator is **not an attack rating tool** and does not estimate weapon-specific rune costs, stone locations or weapon eligibility. Inputs remain in-browser only. This route stays \`noindex\` pending live functional QA, precise search-intent validation and any upcoming official patch check; site-wide research `noindex` protection stays active.


## Versioned AR parameter import — local developer workflow

The repository now includes \`scripts/import-regulation.mjs\`, a conservative
converter from an independently obtained compact regulation **JSON** file to
our research AR profile schema. It can list available exact item/affinity names
and export one candidate profile at a time, including original-file SHA-256,
source notes and a manually declared regulation version. The workflow is
**local only**, with \`local-ar-data/\` excluded by \`.gitignore\`.

\`\`\`bash
node scripts/import-regulation.mjs --help
\`\`\`

Conversion runs no JavaScript from third-party data, downloads no game files,
does not import commercial rights, and produces **UNVERIFIED** profiles.
The converter's tests use entirely invented parameters. See
\`docs/AR_VALIDATION.md\` before using actual data or publishing AR results.


## Local Weapon Data Workbench (research only)

Route: \`/weapon-data-workbench/\`, now production-index-eligible following a source-specific, crawlable advanced explorer guide; every preview remains noindex. This is a
browser-based partner to the existing versioned regulation importer. Users
select their **own** compact-format JSON file (max 16 MB), provide version and
source/rights context, search weapon/affinity names, and compare preliminary
one-hand and two-hand AR at only the reinforcement levels actually supplied.
It runs in a dedicated Web Worker to keep UI responsive. The data is never
uploaded, automatically fetched, stored in browser storage, or bundled.
The page includes neither a public game-derived database nor a certification
claim. Regression tests use independently authored invented weapon entries.


### AR workbench synthetic demo

The local workbench includes a one-click **fictional demo** with four invented
weapons. This is UI and formula regression test data, NOT Elden Ring item data,
and remains strictly `noindex`. It permits testing the whole workflow without
uploading or redistributing any real-game dataset.


## Eight-tool discovery and shared navigation

The homepage now has eight equal-weight tool cards rather than four plus
repetitive feature banners. The static build calls `scripts/navigation.mjs`
to place four additional tool links into desktop and mobile headers on every
indexable and research HTML page. No client-side navigation runtime, API,
server or new npm dependency is introduced. All links remain static HTML.


### Compare two weapon profiles (research only)

The local data workbench now allows choosing weapon A and B from the same
imported compact JSON (or fictional demo), selecting reinforcement separately,
and comparing one-handed or two-handed nominal AR using the same character
attributes. Breakdown shows damage elements separately. A larger nominal
AR does NOT imply greater enemy damage, particularly with split damage.
Both profile versions must match, missing upgrade data is refused and UI
request revisions prevent stale async comparisons overriding newer changes.
Imported and source-derived numbers remain version-scoped and **NOT game-client certified**; production index-eligibility does not prove gameplay accuracy or Google indexing.


### AR source-policy audit

Latest AR engine research records explicit policies for per-damage-type
requirement penalties versus the legacy per-stat formulation, and shows both
rounding conventions for mixed elemental AR. Compact imports select the
damage-type-60 / sum-of-floored-components convention, while the old manual
fixture retains its existing behavior. Nothing is labelled game-certified;
see \`docs/AR_VALIDATION.md\` for the source disagreement and golden tests.


## Whole-weapon-dataset conversion audit (local, 2026-10-30)

Before evaluating an independently obtained JSON dataset for AR research, run:

\`\`\`bash
node scripts/audit-regulation.mjs \
  --input local-ar-data/regulation.json \
  --version "1.17" \
  --source "local source, acquisition date, and rights status" \
  --out local-ar-data/audit-report.json
\`\`\`

This verifies **every record** independently instead of assuming that one
working weapon proves the entire dataset is convertible. The aggregate report
counts invalid data, duplicates, missing correction graphs, missing upgrade
tables, grip categories, reinforcement length and unsupported status/spell
mechanics. It includes source SHA-256 and anonymous failing row indices;
it excludes weapon names and parameter values. An invalid row gives a nonzero
CLI exit code. To avoid O(N²) rescanning of names, each entry is converted in
a one-record view of the source tables. No download, upload, or new dependency.

**Crucial: a 100% conversion score does NOT mean publishable.** Data rights,
official version compatibility, independently reviewed in-game samples and
unsupported spell/status mechanics remain outstanding. This is a structural
triage utility only, not a license grant, gameplay certification, or SEO launch.


### One-click workbench dataset audit

The local Weapon Data Workbench now exposes **Audit entire dataset** after
loading your JSON file or the fictional demo. An isolated Worker scans every
entry, displays conversion coverage, duplicate/missing-table blockers, and
allows downloading an anonymous, aggregated JSON report. No game-derived
names or source parameter values are included in the export; no uploaded
data or ongoing API costs. The report is never a real-world game validation,
license grant or publication approval.


The web-based audit now displays both structural and scope-review counts, including separate incomplete upgrade, spell-tool and status-effect warnings. It receives anonymous processed/total progress from the in-memory worker. The exported report omits raw provenance notes and remains unverified, with publishable always false.


## Real community weapon reference: 307 named weapons

\`/weapon-database/\` now serves a **bundled, version-unverified source snapshot**
of 307 actual named weapons from deliton/eldenring-api's MIT-declared API
project, SHA \`1d2626ceda5eb8c08997e345e303344a64edc106\`. We import only
factual names, category, weight, required attributes, basic scaling *letters*
and reported +0 base attack/critical values. We do NOT bundle API item
descriptions, screenshots, images, lore, skills, locations or extracted game
regulation files. Source: https://github.com/deliton/eldenring-api .
MIT project license: https://github.com/deliton/eldenring-api/blob/main/api/LICENSE .
Code rights do not establish rights over independent game material.

Three obvious source anomalies were manually corrected with independent
references: Royal Greatsword physical 112 and critical 100
(https://eldenring.wiki.gg/wiki/Royal_Greatsword), Serpentbone Blade
physical 120 and critical 100 (https://eldenring.wiki.gg/wiki/Serpentbone_Blade),
and Star Fist critical 100 (Push Square weapon guide).
Other suspicious records and name collisions remain flagged. This
data **does not claim game version 1.17.3**, completeness (e.g. recent DLC),
or full gameplay parity. **Base (+0) weapon values are NOT character AR**:
true AR requires regulation-strength coefficients, reinforcement and
affinity rules, and game-client verification. The new page remains
\`noindex\` for now; do not index its stats until current-patch validation.
The browse page is pure static JSON + JS; no paid APIs and no third-party
requests are required at runtime.


Data provenance, source MIT license and targeted corrections: docs/COMMUNITY_WEAPON_DATA.md and docs/UPSTREAM_API_MIT_LICENSE.txt.


The Character Build Planner now links directly to the real community Weapon Database with the player's five weapon-related stats carried through. Clicking a specific weapon there passes its reported requirements and character stats to the independent Requirements Calculator.

## Find wieldable real weapons

The community weapon database now combines five-attribute requirements, weapon category, physical/elemental base type and weight filters. The conservative two-hand model excludes ranged, casting, fist and claw categories from the ordinary bonus, while warning that other special grips can still differ. This is an equipment **requirements** filter, not real AR or enemy DPS; numbers remain source- and version-unverified. No runtime paid APIs.


### Sourced Shadow of the Erdtree requirements-only expansion

The static Weapon Database includes 364 named entries: 307 legacy community rows plus 57 DLC name/class/requirement references. Unknown DLC base damage, weight, critical and scaling are NULL, not guessed. A coverage filter selects base, DLC or all data. Source and numeric limitations: docs/COMMUNITY_WEAPON_DATA.md. This is not a complete DLC catalog and does not certify game version 1.17.3 AR.

## Manual game-menu AR test checklist (research-only, 2026-10-31)

In `/weapon-data-workbench/`, **Generate manual test cases** creates
up to 24 condition-specific test vectors for one exact imported weapon:
source-supplied reinforcement levels, one/two-hand grip, attribute
requirements and high-stat edges. You may enter genuine in-game
equipment-menu AR values and separately saved screenshot filenames,
then export an **UNREVIEWED** JSON batch. The existing local recheck
also supports these batches. It detects arithmetic drift but cannot
authenticate the screenshot, game version or game-data rights.

The optional pinned source is **v1.17 research data**, not independently
validated App 1.17.2 / Regulation 1.17.3 game-client AR.
No special weapon skills, spell catalysts, ammo, statuses or target
damage are inferred. Nothing is uploaded or bundled, and the site-wide
research `noindex` gate remains enabled. See
`docs/AR_CLIENT_EVIDENCE_20261031.md`.


### Optional screenshot file fingerprint (2026-10-31)

In the manual game-menu AR test grid, optionally select the original PNG/JPEG/WebP
file (up to 12 MB) for a recorded case. The browser computes its SHA-256 locally
and embeds **only** filename, image format, byte count and hash in the exported
UNREVIEWED observation batch. It never uploads or embeds the screenshot.
On batch reimport, choose a recorded case and the original screenshot to check
whether file bytes match the stored hash. Older filename-only batches remain
supported. A matching file hash is **not** independent screenshot authenticity
or in-game AR validation. See `docs/AR_CLIENT_EVIDENCE_20261031.md`.

## Weapon database: closest-to-wield shortlist and deep links (2026-10-31)

At `/weapon-database/`, the 408 existing community weapon/shield references
can now be ranked by **fewest additional player attribute points for
one-handed wielding**, using the five combat stats entered on the page.
Each weapon card lists the currently missing STR/DEX/INT/FAI/ARC amounts.
Weapon details show separate one- and two-handed requirement gaps and label
the standard `floor(1.5 × STR)` assumption when applicable. Rows lacking
source-reported requirements are **unknown**, not free-to-equip; they sort
after entries with known requirements.

The **Copy this weapon + stat link** control shares an exact weapon ID and
five numerical character attributes without accounts, cookies or server
storage. Opening such a link locates and displays that specific weapon,
including a direct path to the separate local AR research workbench.
**Clear all filters** returns to the complete list. These links do not
contain or certify player AR or true combat damage.

These are **community-reported requirement facts** with documented source
disagreements, not App 1.17.2 / Regulation 1.17.3 independently checked
in-game outcomes. Special grips remain research assumptions and the
entire site retains research-only `noindex`. This adds no new redistributed
game-derived data, paid API or backend service.

## Weapon database → Smithing Stone planner handoff (2026-10-31)

From a selected weapon entry in `/weapon-database/`, the new
**Plan Smithing Stones for this weapon** link opens the existing
`/weapon-upgrade-calculator/` with the exact existing community
weapon ID and display name. The materials calculator shows this identity
and a direct return link to the same database entry, **without**
inventing a player's current reinforcement level.

Of the **408 existing catalog records**, only **six** have explicit
community-published `upgradeReference.path: "somber"` tables.
For these six, the link suggests the Somber (+10) calculator track
with a prominent instruction to confirm the real smithing-menu track.
The remaining **402 records** do not receive a guessed track; the
player must select Regular (+25) or Somber (+10) themselves. The
catalog's published +level is a *reference base-attack row*, not the
level of a player's own weapon, so neither current nor target upgrade
levels are transferred.

All quantities are calculated with the existing local material rules;
optional owned-stone input remains private and no new API, backend,
asset files or live-game claims are introduced. Such community track
hints are not independent current-Regulation validation. Research
`noindex` remains enabled.

## Multi-weapon Smithing Stone basket (2026-10-31)

The existing `/weapon-upgrade-calculator/` now includes an **optional
multi-weapon checklist** in addition to its unchanged single-weapon planner.
Players can add the selected single-weapon settings (including a weapon
name arrived from `/weapon-database/`), create other manually named rows,
remove rows and combine up to **8** separate weapons. A second copy of the
same weapon may be entered intentionally. Each row requires a manually
chosen Regular or Somber track and the player's actual current and target
upgrade level.

The basket aggregates exact regular +0…+25 and Somber +0…+10 material
schedules using the existing validated calculator. It combines the
**required quantities by stone type first**, then subtracts the basket's
one shared inventory **exactly once**; the single-weapon inventory is
independent and cannot accidentally subtract shared stock twice. All 19
regular/Somber stone types are accepted in the shared inventory, and a
combined CSV exports named plans and a total material/shortage checklist.
Inputs are temporary browser state; no upload, account, persistence,
API key or external dependency.

The catalog's 6 explicit Somber references offer only an unverified
track suggestion, not actual game-client proof. The remaining catalog
entries have no sourced track and must be confirmed by the player. No
published reference reinforcement level is silently used as the player's
current level. Material math is **not** weapon AR, rune costs, game-client
parity or special weapon-effect calculation. Research `noindex` remains.

## Build Planner → multi-weapon Smithing Stone shortlist (2026-10-31)

The existing `/build-planner/` optional weapon selector now includes a separate
**Smithing shortlist**. Add up to **eight distinct** references, remove them,
or clear the list; disabling Shadow of the Erdtree references discards DLC
shortlist items, including when restoring a saved Build with DLC disabled.
The shortlist is deliberately **session-only**: it is separate from the
single-weapon selection and is NOT stored in the existing saved Build or
the shared Build attributes link.

**Plan stones for selected weapons** opens
`/weapon-upgrade-calculator/?weapons=<bounded ids>`. Only the existing
catalog IDs are carried in the query; no user-provided item name, AR,
unconfirmed upgrade track, current level, target level, account data or
full character stats are transferred. The material planner fetches and
validates its own bundled community catalog, re-resolves **all identities**
and rejects unknown, malformed, duplicate, >8 or oversized handoffs.
It does not trust external URL names or item upgrade classifications.

Imported rows intentionally have **no default track, current level or
target level**. The player must select Regular (+25) or Somber (+10)
and enter the real +levels for each weapon before the existing
multi-weapon aggregation produces results. Six explicitly
community-sourced Somber reinforcement-table weapons display a
clearly labeled **non-certified** hint, but that track is never
auto-confirmed. All other tracks remain unknown until selected.
The combined inventory is subtracted once from aggregated needs;
no new API, backend or browser persistence is used. This is not
verified player inventory, game-client current-version data, AR,
weapon-specific rune costs or actual combat damage. Research
`noindex` remains unchanged.

## Live Cloudflare Pages deployment parity checks (2026-10-31)

A read-only live check of `https://elden-ring-5i9.pages.dev/` found
an outdated homepage teaser claiming **364** weapons and **57** DLC
requirements-only records, although the repository's source JSON contains
**408** weapon/shield references, including **102** Shadow of the Erdtree
records and **101** sourced +0 base-attack rows. The Build Planner and
Smithing Stone pages were reachable, and their HTML included the new
multi-weapon shortlist and shared-inventory sections. Reading static
markup is **not** proof of successful browser click/CSV interaction.

To prevent recurrent stale homepage copy, `npm run build` regenerates
the marked home weapon-coverage paragraph **from
`public/data/community-weapon-catalog.json`** and refuses mismatched
catalog metadata. Do not hand-maintain counts in unrelated HTML.

The same static build creates `dist/deployment-info.json`, which records
UTC build time, catalog coverage, index-mode and the deployed source
commit SHA when **`CF_PAGES_COMMIT_SHA`** (Cloudflare Pages default)
or `GITHUB_SHA` (GitHub Actions) is available. When neither is
provided, the revision is `null` rather than an invented hash.
This JSON contains no user information, API keys or secrets.

After deployment, compare:
- `https://elden-ring-5i9.pages.dev/deployment-info.json` →
  `revision`, `revisionSource`, and `catalog`.
- `https://github.com/garrison2025/Elden-Ring/commits/main` →
  current main commit.
- Live `/`, `/build-planner/` and
  `/weapon-upgrade-calculator/` → correct source counts, presence
  of controls and continued research `noindex`.

A revision mismatch establishes that the served deployment is not the
current repository commit, **not** that the calculation model is wrong.
A match still does not substitute for browser E2E tests or real game
client AR screenshots. The `npm run check` CI task now also runs
`npm run verify:deployment` on the actual generated `dist/` files,
failing for missing weapon-coverage parity, shortlist/basket markup,
commit provenance or research SEO gating. This uses no paid APIs or
services.

## Opt-in local save/restore for multi-weapon Smithing plans (2026-10-31)

The multi-weapon planner at `/weapon-upgrade-calculator/` supports explicit
**Save checklist on this device**, **Restore saved checklist** and **Delete
saved checklist** actions. Nothing is autosaved, and opening the page does not
auto-restore. A versioned `buildlab:smithing-basket:v1` localStorage record
contains up to eight manual weapon labels, confirmed Regular/Somber smithing
tracks, player-entered current/target levels, and the shared owned-material
quantities. It excludes source weapon tables, game data, user IDs and AR.

Restoring revalidates the entire saved record with the existing canonical
multi-weapon planner, rejecting unsupported version, missing/invalid level,
unknown inventory material, corrupt JSON and more than eight weapons. Valid
rows are constructed before replacing the on-screen list; an invalid record
does not overwrite the current UI. Clear basket keeps a previous saved copy;
Delete saved checklist removes only the stored record, not the current rows.
Storage may not work in private/incognito sessions and all storage exceptions
are surfaced as feedback, not silently ignored.

The Build Planner's ID-only import remains a separate manual workflow:
links alone cannot set tracks/levels or overwrite an already edited basket.
No backend, paid API, new redistribution, or persistent cookies were added.
Research noindex and current patch-validation limitations remain.

## Free real-browser acceptance suite (2026-10-31)

`.github/workflows/browser-smoke.yml` runs Chromium/Google Chrome already
preinstalled on GitHub's Ubuntu runner (no Playwright package downloads,
paid browser service, backend API, or extra production dependencies). It
builds the actual static `dist/` candidate and executes
`node scripts/smoke-browser.mjs` over a localhost server with native Node
WebSocket + Chrome DevTools Protocol. The script performs a **real DOM/browser
journey**: select Uchigatana + Greatsword in Build Planner, import their
catalog IDs into Smithing Planner, confirm track and current/target +levels
remain blank until player input, calculate +0→+3 / +0→+6 = 36 stones,
enter 5 shared stones and confirm 31 still missing, save and reload without
automatic restore, restore only after explicit click, delete the stored
snapshot without clearing the active rows, and check 375px viewport overflow.
Any incorrect browser DOM result or uncaught JavaScript exception fails CI.

This test runs against the built *deployment artifact* served from localhost.
It is not itself proof that Cloudflare production has deployed a given SHA;
use public `/deployment-info.json` for actual production revision parity.
For extra privacy, the browser uses an isolated temporary profile and
removes it when finished. Static unit/integrity and real-browser workflows
run independently on pushes and pull requests.

## Compare two character Builds in-place (2026-10-31)

The existing `/build-planner/` now supports a **temporary pinned Build A**
compared live against the editable **Build B**. Pin the currently valid
class, eight attributes, content permissions and optional source weapon;
then change B's class, stats or selected weapon. The page displays a stable
side-by-side table of the eight attribute differences, resulting level,
allocated points above each origin, and upgrade rune budget calculated
**independently from each Build's own starting class**. It also displays
the selected source weapon's one-handed requirement state and individual
weight, when present and covered by the bundled weapon reference catalog.
No weapon AR, enemy damage, total equipment weight or respec cost is
inferred from these comparisons.

The baseline is **memory-only** for the open tab; it is neither included
in the existing Build share URL nor written into the Build/Smithing
localStorage records. It is only replaced by **Pin current Build as A**
or removed by **Clear comparison**. Invalid current stats do not reset the
pinned baseline; the comparison temporarily hides with an explanatory
error until the inputs are valid again. Content access flags are stored
separately for A and B so Tarnished Pack origins and Shadow of the Erdtree
weapon references cannot be silently substituted. All text is displayed
using safe DOM text nodes, with a mobile-scrollable table.

Regression coverage includes pure A/B math, cross-origin rune-budget
semantics, weapon source identity, both distinct DLC gates, invalid/legacy
state rejection and real Chrome browser interaction in the existing
`browser-smoke.yml` workflow (pin A → change VIG → check +1 level →
switch starting class → check 375px viewport). This is a player-facing
research function on the existing Build Planner, not a thin duplicate page.

## Share and restore two Build comparisons (2026-10-31)

The on-page Build Planner A/B comparison now offers **Copy link to both
Builds** separately from the legacy one-Build **Copy build URL** action.
The dual-build URL carries the eight character stats and independent
starting class, DLC/origin permissions and optional catalog weapon ID
for each of A and B. B retains the existing ordinary Build Planner
query convention; the pinned baseline A is a bounded versioned
`compare=v1...` token. Neither game files, player identities,
inventory, upgrade levels, source weapon names nor asserted attack
ratings are transmitted. The share field is selectable manually if
clipboard permission is unavailable.

Receiving a link validates both character states, content permission
switches, size/format and optional weapon identity against the **current
bundled community catalog** before pinning A or restoring B. Invalid
comparisons fail visibly without pretending they are valid. Unknown
or DLC-inaccessible weapons are not silently substituted. A/B URLs do
not create persistent localStorage records, and ordinary single-Build
URLs continue to work without an automatically pinned comparison.
Sharing is optional and only happens when the player clicks the new
button.

`tests/build-compare-share.test.mjs` checks round trips, hostile/old/
duplicate fields, source weapon resolution and DLC permissions. The
GitHub Chrome browser smoke now checks two distinct selected weapons,
live attribute changes, URL creation, navigation to a fresh page,
reconstruction of A and B with the expected +1 VIG delta, and
backward compatibility for old one-Build URLs. Source facts are still
community references: no independent current-patch game-client
verification or AR guarantee is implied. Research `noindex` stays.

## Per-weapon wieldability for Build Planner shortlist (2026-10-31)

The existing `/build-planner/` **Smithing shortlist** is also a live
**weapon requirement planning** panel. Up to eight source-linked weapon
candidates are each evaluated against the same character's selected
class and all eight attributes. For each candidate the planner shows
source-reported one-hand and ordinary two-hand minimums/shortfalls in
STR, DEX, INT, FAI and ARC, and its *individual* weight if sourced.
Unreported data remains UNKNOWN. The check does not mean these weapons
are equipped simultaneously, so weights are **never added together** as
a pretend total equip load.

Two optional controls can **apply the minimal known stat increases**
to make the character meet all candidates' one-hand requirements, or
each eligible candidate's standard two-hand requirements. The planner
takes the componentwise maximum of individual requirements, **not their
sum**, and never decreases current stat values. It computes the added
character levels and incremental rune upgrade costs from the existing
canonical Build and rune formulas. Two-handing has the usual 1.5× STR
assumption **only for supported source weapon categories**; paired
weapons, staffs, seals and special grips get no invented discount.
Each button only changes the current on-screen Build when explicitly
clicked, leaving any pinned Build A comparison intact.

An absent requirements table, disputed v1.17 source requirement flag,
missing/DLC-inaccessible weapon, or invalid Build stat prevents automatic
allocation. Partial source results and reasons remain visible, but the
app does not invent AR, full equipment load, actual combat damage,
item acquisition or respec costs. The original shortlist → Smithing
Stone workflow, A/B share links, browser-local storage and research
`noindex` stay intact. The computation is source-backed community
research, not independent current-patch game-client validation.

Test coverage includes 1H/2H individual minimums, the componentwise
stat target and incremental rune costs, exceptions to two-hand STR,
unknown/disputed requirements, SOTE gating and malformed Build fields.
The existing zero-paid-dependency Chrome workflow also clicks the
One-Hand and Two-Hand allocation buttons, verifies STR 31 / level 28
versus STR 21 / level 18 for the Samurai + Uchigatana/Greatsword case,
and checks the shortlist table at a 375px mobile viewport.

## Explicit equipment loadout builder (2026-10-31)

The **existing** `/equip-load-calculator/` now has a new, separate
**Build your actual equipment loadout** workbench. Select 0–6 actual
weapon slots (RH1–RH3, LH1–LH3) using the validated local community
weapon catalog. Only **selected, equipped** weapon weights are summed.
If a selected community weapon has an unknown/unverified weight,
the subtotal excludes it and **the final roll tier is blocked**;
unknown is never treated as zero. Identical weapons can appear in more
than one equipped slot (e.g., owned duplicates).

Armor (head, chest, arms, legs) and four talisman slots require the
player to mark **Empty** (no item) or **Equipped** and supply a weight
from their actual game status. An equipped item with blank weight is
unknown, NOT zero; explicit weight `0` is allowed. The user also
enters the actual *maximum equip load* from the status screen (never
estimated from END or unverified talisman effects). The UI shows a
**known subtotal** while editing and final equipped total/roll tier
**only after** all selected weights are known, a maximum is entered,
and the user explicitly checks that the entire actual set of
equipment has been included. Changing any item or maximum clears
that confirmation. The existing `loadTier()` enforces the exact
30%/70%/100% threshold equality behavior. No combat damage, poise,
AR, inventory ownership, rune cost, upload, auto-saved private gear or
equipment bonus computation is implied.

The Build Planner's existing multi-weapon shortlist can open this
workbench via a **candidate-only URL**, carrying up to 8 validated
weapon catalog IDs in `?candidates=`. These IDs are offered first
in the weapon pickers but **none are automatically equipped**.
The Smithing Stone candidate import, single Build links, A/B shared
Builds and local saved stone basket remain separate and unchanged.
This is a meaningful enhancement of an existing tool, not a duplicate
SEO landing page.

`tests/equipment-loadout.test.mjs` verifies 6+8 explicit slots,
exact source-weapon and manual-weight math, threshold equalities,
unknown/blank/invalid input gating, and hostile/duplicate candidate
links. The free Chrome browser smoke navigates Build Planner → Equip
Load, verifies no automatic equipping, adds two weapons and two
manual items, checks unknown talisman prevention, confirmation
reset, final total and percentage, clear action and 375px phone
viewport. Release artifact audit requires the new page and scripts
to ship and remain in research `noindex` mode. No paid APIs,
backend, new dependencies or invented armor/talisman catalog.

## Optional equipment save / actual equipped A-B comparison (2026-10-31)

The **existing** `/equip-load-calculator/` now supports **Save current
equipment**, **Restore saved equipment**, **Delete saved equipment** and
a separate **Pin current loadout as A / Use saved equipment as A** comparison
flow. B is always the current explicitly chosen 6 weapon slots, four
manual armor slots and four manual talisman slots. The comparison shows
all 14 actual equipped slots, any changed slot contents, each plan's
known subtotal, maximum load, missing weights and (only for separately
confirmed complete plans) both roll tiers and percentage points.

The single opt-in localStorage record (`buildlab:equipment-plan:v1`)
contains source weapon IDs, equipped/empty selections, player-entered
armor/talisman weights and the player-entered maximum. It is bounded
and schema-versioned, and **never stores valid confirmation**. Restore
first validates the entire record against the current local community
catalog before changing the editor. Any stale weapon IDs, invalid
numerics, oversized/corrupt JSON, or unsupported version fail
without replacing the current edit. Restore is manual, not automatic,
and always demands the player reconfirm the actual equipped gear.
Deleting the stored copy does not erase the screen or pinned A.

The two-Build comparison does **not** confuse the eight-weapon Smithing
shortlist with the six actual equipped weapon slots. It only sums
explicitly selected equipment. Unknown item weights never become zero,
and an exact weight difference is withheld if either selected loadout
has an unknown weight; an exact roll-tier comparison is withheld unless
both A and B are confirmed and complete. Community weapon weights are
still not independently verified for the actual game client patch;
armor and talisman names, bonuses, poise and equipment ownership are
not invented. No paid API, account, backend, cookies, persistence beyond
explicit local saves, new tool landing page or SEO gate relaxation.

`tests/equipment-save-compare.test.mjs` covers exact changes, copied
pinned state, unconfirmed restored records, malicious/stale saves and
unknown-weight gates. The free Chrome smoke now actually clicks
save → fresh page → explicit restore → verify no old confirmation →
pin A from saved plan → change two equipped slots → verify diff and
375px overflow → delete stored copy without clearing the comparison.
The deployment artifact audit checks that the controls and module
are included in Cloudflare's built output.

## Source-derived, fail-closed weapon evidence dashboard (2026-10-31)

`/validation-status/` now contains an audit dashboard generated at build
time from the exact `public/data/community-weapon-catalog.json` included
in the deployment artifact. A public `/catalog-evidence.json` captures
the same evidence in a machine-readable, schema-versioned summary.
`scripts/catalog-evidence.mjs` validates original catalog schema and
metadata, then computes live counts (base/DLC records; known weapon
requirement, weight and +0 fields; published base-attack upgrade tables;
absence of full AR parameter profiles), plus an ID-specific list of
unresolved community source attack/requirement conflicts. The conflict
list links to the existing weapon database for inspection.

**This is a source consistency audit, not a gameplay certification.**
Even where all records have community weapon weights or requirements,
source accuracy and patch compatibility are not independently proven.
Conflicts are NOT resolved by replacing them with game-derived guesses.
The public page explicitly differentiates derived calculations,
community reference coverage, uncertain source values and unavailable
precise AR. The in-browser equipment planner is correctly identified as
available for manually confirmed loadouts; it is not described as a
published/verified full armor/talisman item database.

The build script replaces one explicit catalog-audit row and section
in the validation source HTML, and emits evidence JSON from exactly
the same local catalog as the homepage. `npm run check` now fails the
deployment artifact audit if either dashboard or JSON differs from the
bundled weapon file, if historical `364/57` claims return, or if the
research-mode noindex is missing. Pure tests additionally check
HTML escaping, error paths and automatic response to changed source
flags. The free real-Chrome smoke visits the rendered
`/validation-status/` page and compares its counts and conflict rows
against `/catalog-evidence.json`. This workflow adds no runtime API,
paid service, database, or external monitoring.

**Release blocker remains**: provenance and current-game client goldens
must still be validated independently before enabling indexing or
marketing a precise Attack Rating / damage calculator. Resolving a
source disagreement requires archived original evidence and independently
reproducible observations; merely removing a flag is not validation.

## Source-conflicted weapon values fail closed in player tools (2026-10-31)

The seven documented v1.17 **source disagreements are more than a badge
in the accuracy dashboard**: their uncertainty now reaches every
downstream player decision that consumes the disputed fields.

- **Madding Hand:** The community list reports FAI **13**, but the
  independent pinned v1.17 parameter reference reports FAI **20**.
  `weaponRequirementComparison()`, Build Planner's one-/two-hand
  checks, Build A/B, shortlist minimum-stat planning and weapon
  comparison cannot claim requirements met/not met or a precise point
  deficit for this disputed weapon. The source-only value can still be
  read in Weapon Database, clearly labelled **DISPUTED community
  reading**, with its provenance and link to the accuracy dossier.
  "Wieldable" filters omit disputed-requirement rows rather than count
  them as satisfied. Numeric requirement links cannot silently shed
  their dispute flags.
- **Six disputed +0 attack references:** The Weapon Database visibly
  labels the community reading as **DISPUTED**, and comparison tables
  carry a dedicated source-conflict row and mark all attack components
  as community readings. Build inspection does not present a disputed
  value as accepted base attack; damage-type searches omit
  dispute-flagged values and the numerical base-attack ranking puts
  such sources after known uncontested ones. None of this confers
  valid Attack Rating or current-game accuracy.
- **Unflagged source references:** Existing five-component community
  numbers, individual weapon weight, class character stats and
  explicit equipment load remain unchanged. A disputed attack flag
  does not imply a disputed weight; a disputed requirements flag does
  not prevent a user from examining its community source reading.

Automated coverage tests actual flagged catalog entries and negative
control weapons with no flags, including the Build → comparison →
shortlist and Weapon Database pathways. The free Chrome smoke visits
Madding Hand and Smithscript Axe directly, verifies disputed labels
and disabled requirements handoff, and tests the mobile Build preview.
**No source flags were cleared or patched**: all seven cases still need
independent App/Regulation game-client evidence. Research `noindex`
remains enabled.

## 2026-11-03: Seven distinct search-intent topics

The site now generates public `/weapons/`, `/armor/`, `/talismans/`, `/spells/`, `/great-runes/`, `/builds/` and `/spell-scaling-calculator/` pages, backed by existing pinned and labelled sources. See [keyword launch status](docs/SEO_KEYWORD_COVERAGE_130_20261103.md). These tools do **not** imply full catalog completeness, universal numerical correctness or new search rankings. A full incantation database and automatically derived Sacred Seal scaling remain unavailable, rather than estimated. Only the 29 allowed user-task and public-reference pages appear in the approved production release sitemap; three developer-only pages and every preview remain noindex.
