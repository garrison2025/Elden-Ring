# Google SEO: source-derived Starting Class and Equip Load comparisons

Date: 2026-11-02. Audience: English-language US-first non-brand searches. Canonical routes: `/class-optimizer/`, `/equip-load-calculator/`. No additional indexed routes or paid APIs.

## Search intent and SERP evidence

The existing approved PRD maps starting-class optimization and equip-load searches to one URL per discrete task. A public web comparison on 2026-11-02 found dedicated independent equip calculators with threshold explanations and worked values, including `tarnishedforge.com/equip-load-calculator` and `eldenringguide.com/tools/equip-load-calculator`. This is evidence that the intent includes **practical safe-weight boundaries**; it does NOT verify those sites' keyword traffic, US top-ten positions, authority or ranking difficulty. Consult Google's [people-first main-content guidance](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) and [descriptive crawlable internal-link guidance](https://developers.google.com/search/docs/crawling-indexing/links-crawlable). Neither guarantees indexing or rankings.

## Changes with original user value

### Starting Class Optimizer

- Existing dynamic comparison has been complemented by a **static, crawler-readable table of all ten original base-game starting classes** with starting character level plus all eight attribute values (VIG/MND/END/STR/DEX/INT/FAI/ARC), directly from the same bundled `CLASSES` array that drives the tool. No separate keyword-doorway class URLs or client-side-rendering dependency.
- The two additional edition-dependent origins are named and labelled as separate optional content, but **not treated as base game** and are not enabled by default. This restores a safe default for players without those editions. The user must explicitly enable optional classes to include them in rankings.
- Each base-game row offers an optional **Compare stats** button that fills those eight source values into the actual optimizer's *target inputs* (not an equipped build or combat recommendation), so the rank and minimum level are freshly recalculated. Does not change URL, saved builds or optional DLC access.
- Title and H1 now describe `Elden Ring Starting Class Calculator & Optimizer` and visibly link to the complete stats table. A reference to original Origins information is linked, and home/related tool internal anchors describe the actual destination.

### Equip Load Calculator

- Added a static five-row table for **hypothetical** max loads 50 / 60 / 70 / 80 / 100 showing largest 0.1-unit weight for light (<30%), for medium (<70%), and the onset of heavy load. E.g. max70: Light ≤20.9; Medium ≤48.9; Heavy starts at49.0. These values are generated from `loadTier` threshold rules, checked against both exact threshold classifications and the next 0.1-unit boundary; they are not transcribed from competitors.
- The user can click **Try example** to fill *only* the two independent manual fields with hypothetical values, then the existing calculator recomputes percentage/tier. The separate equipment-slot builder, locally saved loadouts, enhancements/Endurance, game inventories and research pages are untouched.
- Exact 30% and 70% boundary facts are explicit in the visible HTML. Users are told that nominal 0.1 display limits require using their **actual game-displayed max load**, not treating examples as personal data.
- The title and meta description target load/roll intent without claiming automatic Endurance or armor inventory coverage. Linked source: [Eldenpedia Equip Load](https://eldenring.wiki.gg/wiki/Equip_Load).

## Publication and measurable acceptance

- Production still has exactly the prior **seven reviewed indexed canonical URLs** (home, Build, Class, Rune, Equip, About, Privacy). `weapon-ar-calculator`, `damage-calculator`, `armor-optimizer`, research and Cloudflare preview branches remain `noindex` / HTTP noindex. No keyword stuffing, AI-generated mass pages, schema reviews/ratings, new unlicensed images or changed weapon stats.
- Build-time HTML is compiled from source `CLASSES` and `loadTier` values, before robots/canonical/schema injection. Static deployment audit requires 10 class selection rows / 5 equip rows, including the 20.9 / 48.9 / 49.0 boundary, and the default DLC checkbox to be unchecked.
- Unit checks validate all ten base classes and two explicitly separated optional origins, all exact 30/70/100 tier boundaries, non-negative safe max weight and no duplicate search URL generation.
- Actual Chromium smoke tests open both pages, check initial UI (base-only and unknown unfilled equipped values), click Wretch/Samurai class cases and max70 equip example, check 20.9=Light / 21=Medium / 49=Heavy and 375px overflow containment, and retain the Build/weapon AR/other tool regression suite.
- After squash merge, confirm Cloudflare's `/deployment-info.json` revision matches HEAD, both public HTML headings/tables are visible, sitemap stays seven approved pages and Damage/AR retain noindex. Do not claim Google has indexed or ranked these URLs until URL Inspection/GSC confirms it.

## Next phase after release

Next use real Search Console queries and page data to prioritize which of the *existing seven indexed routes* merits further improvement. If a final custom domain is chosen, review canonical, redirect and GSC domain property before changing production origin. Do not submit current test preview as a second independent indexed site.
