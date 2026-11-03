# Google SEO — indexed-page priorities and pre-GSC checklist

> **2026-11-03 revision:** The earlier 11-route allowlist and noindex conclusions recorded below are historical. Production now permits all **25** existing HTML routes via [PR #250](https://github.com/garrison2025/Elden-Ring/pull/250). Follow-up code and source auditing: [SEO P1/P2 remediation](SEO-P1-P2-REMEDIATION_20261103.md). This update does not add real GSC or rank evidence.

2026-11-03 · Production site: https://eldenringcalculator.com/ · Scope: Google Search organic results.

This is an engineering audit and keyword-to-page mapping. It is **not** a Google Search Console report, a new Semrush crawl, evidence of Google indexing, confirmed rankings, or evidence that a redirect rule is active.

## Data provenance and high-priority query-to-page mapping

The keyword values below are **from the user-supplied V2.0 project specification, 2026-10-30, Section 10**. They are historical US Semrush estimates unless explicitly identified as an older market-unknown entry, **not actual visits to this new domain**. Overlapping keywords must **not** be summed into an estimated traffic forecast.

| Source keyword / intent | US search volume | US KD | Search landing page | Current strategy |
| --- | ---: | ---: | --- | --- |
| elden ring build calculator | 4,400 | 25 | `/build-planner/` | Principal calculator; verified origin, level and rune math |
| elden ring builder | 2,400 | 21 | `/build-planner/` | Natural synonym on existing page, not a duplicate route |
| elden ring build planner | 1,900 | 19 | `/build-planner/` | Share and stat plan on same URL |
| elden ring character planner | 1,600 | 12 | `/build-planner/` | Same character planning task, single canonical |
| elden ring calculator | 1,000 | 11 | `/` as tools hub; `/build-planner/` specific action | Clear hub-to-tool links; avoid competing duplicate tool pages |
| elden ring stat calculator | 480 | 16 | `/build-planner/` as existing 8-stat allocation workflow | Source plan listed `/stat-calculator/` but it remains a limited `noindex` preview; explain supported stat-level calculations accurately on reviewed Build Planner |
| elden ring level calculator | 1,000 | 13 | `/level-rune-calculator/` | Character level cost only |
| elden ring rune calculator | 720 | 9 | `/level-rune-calculator/` | One formula-driven rune page |
| elden ring equip load calculator | 390 | 23 | `/equip-load-calculator/` | Enter actual equipment weight and max weight |
| elden ring class optimizer | 170 | 19 | `/class-optimizer/` | Separate starting-class decision |
| elden ring weapon calculator | 2,400 | 18 | `/weapon-ar-calculator/` *research only* | Remains `noindex` until independently approved; high volume is **not** grounds for an unsafe release |

The V2 historical auxiliary set lists `elden ring soft caps` as **3,600**, KD **26**, but explicitly states its market is **unknown**. It is not a verified US volume. This distinct educational/attribute topic is currently on the already reviewed `/soft-caps/` route.

## Current source changes

1. Global desktop/mobile `More tools` prioritizes the reviewed Respec, Soft Caps and Smithing pages plus one clear home research-section link. The homepage still contains all five direct research cards, with explicit experimental/limited-source descriptions. No research page was removed or made indexable.
2. The Build Planner stat-calculator guide spells out what it computes (eight attributes, class constraints, character level, rune level-up costs), and what it **does not** compute (unverified combat AR/damage, universal stat returns or buffs). It links contextually to Soft Caps, Respec and Equip Load. No separate `stat calculator` doorway URL was generated.
3. Build audit now guards both navigation lists against promoted unreviewed paths and requires a real root `404.html`. Cloudflare Pages otherwise treats missing routes as SPA paths; Google recommends serving meaningful HTTP status codes for missing pages. Live custom-domain HTTP 404 status still needs a direct check.
4. No new keyword routes, altered game formulas, newly published research model, or changed ten-route sitemap index permissions.

## 2026-11-03: Google title-link and schema consistency release

The full-domain site identity is **Elden Ring Calculator**. Search snippets on individual tool pages should instead describe the **distinct task**, avoiding boilerplate `| Elden Ring Calculator` suffixes that duplicate the already-visible game and calculator words. Google can derive title links from HTML title, H1, Open Graph title and other on-page text; this release makes HTML title, `og:title`, `WebPage.name` and visible breadcrumb label agree on the same descriptive page title.

| Reviewed destination | Approved search title |
| --- | --- |
| `/` | Elden Ring Calculators – Build, Rune & Equip Load Tools |
| `/build-planner/` | Elden Ring Build Calculator & Character Planner |
| `/class-optimizer/` | Elden Ring Starting Class Calculator & Optimizer |
| `/level-rune-calculator/` | Elden Ring Level & Rune Calculator – Costs by Level |
| `/equip-load-calculator/` | Elden Ring Equip Load Calculator – Roll Thresholds |
| `/respec-planner/` | Elden Ring Respec Calculator – Reallocate Stats |
| `/soft-caps/` | Elden Ring Soft Caps – All Stat Breakpoints |
| `/weapon-upgrade-calculator/` | Elden Ring Smithing Stone Calculator – Regular & Somber |
| `/about/` | About Elden Ring Calculator |
| `/privacy/` | Privacy Policy \| Elden Ring Calculator |

The homepage brand, `WebSite.name`, `og:site_name`, canonical origin, and other user-facing logo text **remain** Elden Ring Calculator. This is a one-to-one change to **existing** 10-route metadata, not new pages. Page source HTML and build-generated social/schema data must not diverge; the production search audit now fails the release when they do.

After Google re-crawls, compare GSC page/query impressions and CTR. A simpler title is **not** a guaranteed ranking, indexing or click improvement.

Google references:
- https://developers.google.com/search/docs/appearance/title-link
- https://developers.google.com/search/docs/appearance/site-names
- https://developers.google.com/search/docs/appearance/snippet

## GSC and publishing follow-up (must be verified, not guessed)

- Inspect `https://eldenringcalculator.com/`, `/build-planner/`, `/level-rune-calculator/`, `/equip-load-calculator/`, `/soft-caps/` in Search Console's **URL Inspection**. Record *User-declared canonical* and *Google-selected canonical* separately.
- Verify **Sitemaps → https://eldenringcalculator.com/sitemap.xml** is submitted and fetchable. Crawlable XML does **not** prove indexing; Google ultimately selects canonicals independently.
- Review **Page indexing** exclusions and **Crawl stats** for `soft 404`, duplicate URLs, `Crawled - currently not indexed`, `Discovered - currently not indexed`, `noindex` mistakes, redirects, and malformed URLs.
- Check `https://eldenringcalculator.com/this-url-should-not-exist-seo-check/` actually returns **HTTP 404**, *not* a 200 home-page fallback. The source repository contains root `404.html`; DNS/Pages routing can still be affected by Cloudflare Rules.
- Test that `https://elden-ring-5i9.pages.dev/build-planner/` returns **301** preserving path/query to the apex. Old-host 301 requires a Cloudflare host-aware Bulk Redirect; this repo intentionally does not use a static `_redirects` catch-all, which could also apply to the new domain.
- Only after GSC records real queries/pages/CTR/positions, prioritize rewriting existing page snippets based on actual low-CTR/high-impression data. Do not claim rankings just from CI or keywords in the V2 report.
- Measure actual mobile LCP/INP/CLS via CrUX or field data and verify the newer site on a physical phone. Automated Chromium geometry and JS tests are not field Web Vitals.
- Do not add `FAQPage` for presumed FAQ rich results or invented reviews/aggregateRating. Existing WebApplication JSON-LD is descriptive, not a guarantee of a Google rich result.

## References

- V2.0 source: `docs/BUILD_SPEC_V2.md` §8 and §10.
- Google: https://developers.google.com/search/docs/essentials
- Google internal links: https://developers.google.com/search/docs/crawling-indexing/links-crawlable
- Google soft 404: https://developers.google.com/search/docs/crawling-indexing/troubleshoot-crawling-errors
- Cloudflare static 404: https://developers.cloudflare.com/pages/configuration/serving-pages/

No paid API, tracking pixel, newsletter signup, externally loaded font or database was introduced.
