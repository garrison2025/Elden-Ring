# SEO wave 3 — Reviewed seven-route release + original worked examples (2026-11-02)

## Verified live starting point

On 2 November 2026, the public Cloudflare Pages deployment served **five** index,follow self-canonical routes (`/`, `/build-planner/`, `/class-optimizer/`, `/level-rune-calculator/`, `/equip-load-calculator/`), an XML sitemap listing those five, and a `robots.txt` allowing crawling. Search engine indexing **eligibility** is not a claim of Google indexing, impressions, ranking or traffic. No GSC access or traffic evidence was available for this PR.

## Explicit new release decisions

**Two additional original trust pages reviewed and approved for index:**

- `/about/`: independently authored description of available browser-only tools, actual source/method claims, the difference between published and experimental models, GitHub evidence and non-affiliation. Removes stale blanket implication that any source AR research must not be publicly accessible.
- `/privacy/`: browser-local calculations, opt-in save/restore, public share-URL parameter disclosure, Cloudflare hosting data, external site transitions, no currently integrated advertising or behavioral analytics. Reviewed 2026-11-02. Not legal advice; update on any ad/analytics integration.

**Seven-route sitemap/robots/canonical allowlist only**: Homepage, Build Planner, Class Optimizer, Level/Rune, Equip Load, About and Privacy. Cloudflare production `main` auto-release still requires `CF_PAGES=1`, `CF_PAGES_BRANCH=main`. Every branch preview and local CI build remains global `noindex` and has no sitemap. `about`/`privacy` remain noindex on previews.

**Research still withheld:** Weapon AR Calculator (pinned external/community v1.17 data, independent same-input results not blanket regulation certification and data rights incomplete), Damage Calculator (enemy defenses and status still experimental), Armor Optimizer, Weapon Database, Weapon Upgrade, weapon requirements, validation dossier and other limited-evidence pages. `updates` remains noindex until current authored release chronology is reviewed. `X-Robots-Tag` route-level defenses protect withheld pages, even if a human removes an HTML `noindex` tag in source.

## User-first, verifiable content and technical SEO

- Added four original worked examples with links to the actual other public tools. The numbers are validated by the same first-party browser formulas rather than fabricated demand data: level 10→11 costs **829**, 10→20 **16,005** runes, hypothetical 3,500-rune farming run requires **5** runs from a zero budget; 21/70 equipment load is **Medium**, 49/70 **Heavy**, 70/70 **Overloaded**; Wretch starts level 1/10 all eight stats and reaches level **6** after adding 5 VIG, or level **11** after adding 5 VIG+5 STR. These are worked math explanations, not arbitrary assumed player builds or SEO keyword spam.
- For only seven released URLs, build-owned static metadata emits a single JSON-LD `@graph` with `WebSite`, `WebPage`, `BreadcrumbList` on subpages and `WebApplication` on actual tool pages. All contain matching canonical URLs, plain descriptions, English language and zero-price browser-only tool offers. No fabricated author, rating, reviews, app-download marketplace or image URL.
- Exactly matching static `og:title`, `og:description`, `og:url`, `og:site_name` and `twitter:card=summary` are emitted for human-readable links. No image is announced because no independently owned OG illustration exists yet.
- Every share-state/URL query and browser fragment uses a canonical **without parameters**, and no shared-state URL enters `sitemap.xml`. The homepage points to real full calculators, not duplicated near-identical keyword pages.
- Script-managed SEO enrichments are rendered into distributed static HTML (`dist/`), independent of client-side JavaScript. They are never injected into a withheld route or a preview. `scripts/verify-deployment-artifact.mjs` and the full SEO fixture tests confirm seven-route allowlist and isolation.

## Why no fake rich snippets

Google's software application rich-result documentation requires a rating or review (in addition to name and offer). We do NOT manufacture user reviews or aggregate scores. The descriptive `WebApplication` JSON-LD is schema-level machine-readable context only, **not a promise** that Google will show a software rich result. No FAQPage rich-results gaming is added. Google also notes `rel=canonical` and sitemap entries are signals, not guarantees of selected canonical or indexing.

Primary guidance: https://developers.google.com/search/docs/appearance/structured-data/software-app ; https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls ; https://developers.google.com/search/docs/fundamentals/creating-helpful-content .

## Validation, tracking and remaining actions

1. `npm test`, production fixture build and headless browser smoke on PR branch; repeat on final merged `main`. Confirm a seven-URL sitemap and route-specific HTML meta, X-Robots-Tag, JSON-LD and correct canonical in the actual Cloudflare build.
2. Validate the live `/sitemap.xml`, `/robots.txt`, all seven canonicals, and five tool functionalities. Preview branches must stay noindex and must not publish indexed route metadata.
3. **User action in Google Search Console after deployment:** add the exact canonical Pages host as a URL-prefix property (or verify the final custom domain when ready), submit `https://elden-ring-5i9.pages.dev/sitemap.xml`, use URL Inspection on the seven canonical pages, and collect impressions/clicks/index coverage after Google crawls. We cannot claim GSC submission or indexation without access.
4. Prioritize real query/page GSC evidence before expanding near-duplicate keywords. The 67 core and 63 auxiliary terms remain the PRD planning set; this PR does not invent new volume/KD or change the approved word-level Semrush data.
5. A custom domain requires a reviewed canonical host/redirect migration; never index Pages previews or simultaneously expose conflicting canonical domains.

SEO wave 3 is a **bounded production-quality improvement**; no new paid API, backend, ads SDK or copyrighted game artwork is added.
