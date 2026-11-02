# Google organic SEO: Build Calculator high-intent page improvement — 2026-11-02

## Keyword scope, not new keyword research

The owner's `docs/BUILD_SPEC_V2.md` §10.1 maps **21 historical Build Planner search terms to exactly one `/build-planner/` canonical URL**, including `elden ring build calculator` (US historical snapshot volume 4,400 / KD25), `elden ring build planner` (1,900 / KD19), `elden ring character builder` (480 / KD22), `elden ring build maker` (390 / KD16), and `elden ring character planner` (1,600 / KD12). They were taken from the user's dated research; they are **not current independently fetched Semrush numbers, Google rankings, or GSC evidence**. The 7 production indexable routes remain exactly unchanged.

## User-facing benefits

1. Focus search snippet and H1 on a *single task*, the `Elden Ring Build Calculator & Character Planner`, instead of the vague `Build Stats Planner`. Homepage's link text points to the correct build calculator, while its broader intent remains cross-tool navigation. Update reviewed WebApplication/social description to match the actual visible page.
2. Keep input accessible near the top. Add four true HTML jump links (`Edit eight stats`, `Try example builds`, `Compare two builds`, `How it works`) with proper href fragment targets. No invented new indexed URL routes, marketing countdowns, popups or mandatory account flows.
3. Build-time static HTML embeds 3 original **illustrative** eight-stat examples: base-game Wretch level 11, Samurai level 50, Vagabond level 150. Readable from static HTML before any JS. Each row shows all eight actual attribute totals, class origin, precise spent points and cost in runes from that class's own starting level. Everything is **recomputed at build time** from the first-party `CLASSES` dataset, `validateStats`, `buildLevel` and `runeRange`, not copied/hardcoded reference site numbers.
4. Each sample has an opt-in `Try this` button that loads that base-game origin and eight stats into the working calculator without navigation or creating query-param crawlable duplicates. It clears the optional selected weapon to avoid implying specific eligible equipment, does not mutate locally saved Builds or pinned A/B comparisons, doesn't enable unavailable extra-content origins or fake an optimal PvP/PvE build. User changes continue to use the same stat and rune formulas.
5. Human-readable contextual links to the Starting Class Optimizer and the one canonical Rune Calculator + static level-cost chart cover adjacent intents without building thin keyword doorway pages.
6. Responsive mobile 375px three-card layout and four-per-row compact stat indicators. Focusable buttons, live status, optional interaction. The page remains static, free, and has no paid APIs, AI generation at runtime or third-party resources.

## Search quality and publishing boundary

- Google Search Central states that main content may include interactive calculators, but must meet its purpose and benefit actual users; descriptive internal links help crawling. Official references: https://developers.google.com/search/docs/fundamentals/creating-helpful-content and https://developers.google.com/search/docs/crawling-indexing/links-crawlable.
- The user did not supply actual GSC search queries or a Google US top-ten SERP verification for this page; **do not claim traffic growth, position, a current Semrush KD or a guaranteed click-through uplift**. Title/H1 schema changes are an on-page experiment, not an externally verified ranking outcome.
- `Build Planner` is the existing reviewed public page. Weapon AR, detailed Damage, limited-data research pages and preview branches retain their existing explicit noindex gates and independently reviewed limitations. Only directly reusable public source class/stat data is used in example output. Do not insert any uncertified weapon damage, game-client screenshot golden, paid site content or fake E-E-A-T author.

## Acceptance

- Unit tests independently recalculate all 3 example levels and per-origin total rune costs from the same existing class vectors and assert 24 static eight-stat `<dt>` values.
- `dist/build-planner/index.html` includes exactly 3 complete HTML examples; no static placeholder is shipped. Build/SEO gate tests continue enforcing 7 canonical URLs only.
- Chrome: click Wretch/Samurai/Vagabond in sequence, assert class and exact eight stats, level 11/50/150 and no selected weapon, no query navigation, no DLC checkbox change; assert no horizontal document overflow at 375px.
- Merge after exact-head branch static and browser workflows succeed. Independently confirm production `deployment-info.json` exact main SHA, new H1 and HTML samples, and unchanged sitemap/robots/noindex for research. Index eligibility is not GSC indexing.
