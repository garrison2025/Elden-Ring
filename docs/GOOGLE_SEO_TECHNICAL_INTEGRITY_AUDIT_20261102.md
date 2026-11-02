# Google SEO technical integrity audit — 2026-11-02

## What was actually inspected

Source repository: `garrison2025/Elden-Ring`. Published host: `https://elden-ring-5i9.pages.dev`. This report distinguishes **source/CI verified statements**, **verified public deployed HTML**, and **unknown Google/field metrics**. No Search Console property, real Chrome UX field dataset, Search Analytics or independent US top-ten ranking proof was available.

Current production release: exactly seven indexable routes: `/`, `/build-planner/`, `/class-optimizer/`, `/equip-load-calculator/`, `/level-rune-calculator/`, `/about/` and `/privacy/`. Weapon AR, Damage and other research modules remain out of the sitemap and under their own HTML or HTTP `noindex` gate.

## Actual found and fixed issues

1. **Homepage information hierarchy.** Eleven tool cards previously shared one undifferentiated visual grid: four reviewed and indexable calculator destinations plus seven not-indexable research/reference tools. Now preserve *all* existing links while putting the four source-approved products first and the seven research tools below a clearly labelled `Research & experimental tools` section, with a direct accuracy-source record link and a statement that the research tools are not approved for Google indexing. This is a people-first disclosure, not a promise that Google will transfer more PageRank.
2. **Trust page heading.** `/privacy/` previously had vague `<title>Privacy | Build Lab</title>` and `<h1>Privacy</h1>`; changed to `<title>Privacy & Browser Data | Elden Ring Build Lab</title>` and `<h1>Privacy & Browser Data</h1>`. The existing privacy content explaining optional local saves, URL data sharing, Cloudflare hosting and external links remains intact.
3. **Title signal disagreement.** `/class-optimizer/` previously used `Best Starting Class Calculator` in `<title>` but `Starting Class Calculator & Optimizer` in H1 and structured/OpenGraph name. This conflicted with a mathematically narrow minimum-level task. Align the document `<title>` with H1/structured data; no unsupported blanket statement about best combat class.
4. **Homepage H1 whitespace.** Separate `<em>` phrase was concatenated in source DOM: `Elden Ring calculators.Make every level count.`. Insert an actual separator so title signal and accessible text read naturally.
5. **Missing automated search-integrity guard.** CI already verified the seven-route allowlist and noindex boundaries but did not centrally check seven unique human-readable Titles/Descriptions/H1, canonical-vs-OG-vs-WebPage identity, all static same-origin links/anchors/assets or homepage separation. New `scripts/audit-search-seo.mjs` runs in `npm run check` after the real static build and fails closed on mismatch. Tests build both explicit approved and preview research fixtures, intentionally introduce a dead link or duplicate title, and require the audit to fail.

## Measured build facts (not field traffic)

Post-build audit on the pre-PR review branch returned **771 internal href occurrences** across all source HTML routes (including repeated header/footer links), **13 valid fragment links pointing to approved pages**, **0 broken same-origin links/assets in the inspected build**, **7 reviewed landing pages with unique Titles/Descriptions**, and **4 reviewed versus 7 research cards** on the homepage. These are internal document checks, *not 771 unique pages/URLs*. About **450 links pointed to non-approved routes**, but many are deliberate links on and between research pages. Linking to `noindex` tools is not inherently a Google SEO error; we retained access instead of hiding these tools from users.

`assets/style.css` was about 48 KB as uncompressed source and the shared `src/app.mjs` about 38 KB in that build. These file byte counts are **not** transferred-wire compressed sizes, measured LCP, INP, CLS, real visitor performance, crawl budget or a PageSpeed score. No metric has been fabricated.

## Google guidance used

- [Google Search Essentials](https://developers.google.com/search/docs/essentials): focus on useful, reliable user-first content and clear prominent words, not manufactured keyword pages.
- [Title link guidance](https://developers.google.com/search/docs/appearance/title-link): unique descriptive titles; Google uses title, H1, OG, internal anchor text and other signals and may rewrite title links.
- [Internal link guidance](https://developers.google.com/search/docs/crawling-indexing/links-crawlable): ordinary `<a href>` links and descriptive anchor text help discovery and interpretation.
- [CWV practical improvements](https://web.dev/articles/top-cwv): actual LCP/INP/CLS improvements require performance observation and measurements; this audit is intentionally limited to static metadata/content and internal links.

## Release acceptance and remaining measurable SEO work

1. On PR HEAD and after squash merge, require complete static verification and Chromium browser smoke; new browser test checks 4 reviewed/7 research cards, natural H1 text, Privacy heading/title and mobile 375px no document overflow. AR and game-client calculation code remain unmodified.
2. Independently confirm Cloudflare's `/deployment-info.json` revision matches merged `main`, homepage and Privacy/Class HTML are updated, `sitemap.xml` still has exactly 7 approved addresses, and Weapon AR and Damage continue to be `noindex`.
3. **External user/GSC step:** verify the canonical Pages host or the future real domain in GSC; inspect URL Indexing for the seven exact canonical pages, upload the same seven-route sitemap once, and collect 28-day search queries, landing impressions, clicks, CTR, devices and positions. Do not claim any Google indexing, ranking or click growth until observed.
4. **Performance step:** obtain mobile field/CrUX metrics for LCP, INP, CLS (and repeat lab diagnostics only to identify bottlenecks). If field data unavailable for this small site, report no data, not invented green scores. Prioritize actual hero and calculator first interaction if measurements show issues.
5. **Domain decision:** canonical host remains the Pages test domain by explicit existing architecture. Do not invent a custom domain or split Google index signals across test and final domains. Plan one-to-one 301 redirects and canonical/GSC changes only after the user selects the domain.

## What was not done

No Google Search Console login, sitemap submission, indexing request, external Ahrefs/Semrush paid measurement, keyword-volume invention, JS speed score guess, bought backlinks, new API/service, or bulk removal of the research noindex gates. This wave fixes the actual source-backed audit issues without repeating previously completed weapon data audits.
