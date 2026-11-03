# Elden Ring SEO priority repair — 2026-11-04

## Scope and constraints

Official content and canonical origin: `https://eldenringcalculator.com`. The automatic Cloudflare Pages hostname is deliberately **out of scope**, with no redirect or DNS changes. The repository's 130 historical keyword rows, source markets, volumes and KDs remain unchanged. Keyword-to-URL mapping remains 130/130; this is **not** a claim of rank, traffic or full feature parity.

## Released changes

- **27 index-eligible user-facing pages**, with exactly five developer-only research pages kept accessible but `noindex,follow`, excluded from `sitemap.xml` and from canonical/OG/JSON-LD publishing. These are `/game-evidence-queue/`, `/weapon-ar-lab/`, `/weapon-ar-validation/`, `/weapon-data-workbench/` and `/weapon-source-review/`. `robots.txt` continues to allow fetching so crawlers can read the `noindex` tag.
- The main production site retains the indexable Weapon AR Calculator, Weapon Compare, Damage Calculator, Stat Calculator and seven keyword hub destinations **with visible v1.17 source limits**. No in-game certification or redistribution rights are implied.
- Weapon AR and Damage H1 now directly name the actual search task and distinguish nominal AR, defense and negation.
- Source-backed Weapons, Armor, Talismans, Spells and Builds hub pages now explain concrete decision paths, exclusions and cross-tool navigation. No unverified best-weapon tier list, all-talisman catalog, incantation inventory or magic scaling data were fabricated.
- The release SEO auditor checks actual sitemap URL membership against an explicit exclusion policy. Tests verify production vs preview metadata gates and refuse research pages as indexable targets.

## Verification contract

Run `npm test`, `npm run build`, `npm run audit:seo` (default preview mode); then `SITE_URL=https://eldenringcalculator.com RELEASE_INDEX_APPROVED=1 npm run build && npm run audit:seo` in a non-Cloudflare fixture. On Cloudflare `main`, production mode is determined by existing `CF_PAGES` variables, not by a new setting. Confirm on the official domain that `deployment-info.json` matches the merged main commit and lists 27 index routes; `sitemap.xml` has the same 27; excluded pages return noindex and still load normally. This change does not assert that deployment has happened until the live domain is checked.

## Outstanding data and SERP evidence

- Weapon AR and Damage still need independent **current-game-client** numerical goldens, rights review and version-by-version coverage.
- Complete 2026 weapon rankings, talismans, armor sets, incantations and builds require independently supported source data; missing information is disclosed, not supplied by AI.
- GSC URL Inspection, actual Google-selected canonicals, query impressions, clicks and CTR require Search Console evidence. Site deployment and successful CI are not proof of indexing.
- Existing build architecture, free Cloudflare hosting, no paid API and separate preview noindex rules remain unchanged.
