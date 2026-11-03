# Elden Ring Calculator — official-domain launch checklist

Updated: 2026-11-03. Site: **https://eldenringcalculator.com**. Support: **contact@eldenringcalculator.com**.

This document records what is encoded in the repository and what must still be verified in Cloudflare, DNS, email and Google Search Console. A reported Cloudflare DNS connection **does not, by itself, verify** the custom-domain binding in the specific Pages project. Passing GitHub/Cloudflare builds is not a live HTTP check.

## Production domain and SEO (implemented in GitHub)

- Cloudflare Pages production `main` generates metadata for **https://eldenringcalculator.com** (apex, HTTPS, no `www`). It produces canonical, `og:url`, WebPage/WebApplication/BreadcrumbList JSON-LD and sitemap URLs from the same production origin.
- `/robots.txt` points at `https://eldenringcalculator.com/sitemap.xml`.
- Exactly ten previously reviewed pages stay indexable: `/`, `/build-planner/`, `/class-optimizer/`, `/level-rune-calculator/`, `/equip-load-calculator/`, `/respec-planner/`, `/soft-caps/`, `/weapon-upgrade-calculator/`, `/about/` and `/privacy/`.
- All previously withheld experimental, research, limited-accuracy and preview URLs keep the established `noindex` behavior and Cloudflare `X-Robots-Tag` header safeguards.
- Every page using the shared footer publishes a static support `mailto:contact@eldenringcalculator.com` link. The About and Privacy pages also explain its purpose.
- The new address is provided by the owner; no tool can infer or guarantee the mailbox can receive/send. No paid APIs or mail-sending backend were added.

## Required Cloudflare dashboard checks

1. Open **Cloudflare → Workers & Pages → Elden Ring (existing Pages project) → Custom domains**. Confirm `eldenringcalculator.com` is listed as **Active**, not just that it is present in DNS → Records.
2. Confirm the apex DNS route points to the *existing* Pages project and the Cloudflare-issued HTTPS certificate is active. Avoid re-creating the Pages project, changing GitHub repository or creating a separate deployment.
3. In Cloudflare **Bulk Redirects**, after confirming the apex site loads, configure this production-only host redirect:
   - **Source:** `https://elden-ring-5i9.pages.dev`
   - **Target:** `https://eldenringcalculator.com`
   - **Status:** permanent **301**
   - Enable **Subpath matching**, **Preserve path suffix** and **Preserve query string**.
   - Do **not** enable **Include subdomains** if you want to retain independent `<branch>.elden-ring-5i9.pages.dev` preview URLs.
   - Do not add a sitewide static `_redirects` rule for `/*`: it applies to both hosts and would loop when the custom host serves the same Pages build.
4. If `www.eldenringcalculator.com` is enabled, configure a separate host-specific **301** to the apex domain, preserving path and query. Check that it does not redirect the apex back to `www` and create a loop.
5. In Cloudflare Email Routing or your actual mailbox provider, check the **MX**/forwarding destination and perform a receive test. Test outgoing replies separately if you intend to reply as `contact@eldenringcalculator.com`; DNS/Cloudflare alone does not create an outbound mailbox.

Cloudflare official guide: https://developers.cloudflare.com/pages/how-to/redirect-to-custom-domain/

## Verify after the production deployment

Check *live* HTTP status, redirect chain, TLS, and actual fetched HTML; GitHub tests cannot substitute for this:

- `https://eldenringcalculator.com/` returns 200 over HTTPS, with a self-referencing canonical and an indexable home page.
- `https://eldenringcalculator.com/build-planner/` retains its original calculator and relevant SEO content.
- `https://eldenringcalculator.com/robots.txt` lists the new sitemap, and `https://eldenringcalculator.com/sitemap.xml` contains only the ten reviewed apex URLs.
- `https://eldenringcalculator.com/weapon-compare/` and other research tools still have `noindex` (do not index them just because the domain changed).
- `https://elden-ring-5i9.pages.dev/build-planner/?from=1` returns **301** to the same apex path and preserved query, once Cloudflare Bulk Redirects is enabled.
- `https://www.eldenringcalculator.com/` either redirects with **301** to the apex or is intentionally not served.
- `https://eldenringcalculator.com/deployment-info.json` matches the GitHub production commit; note that its metadata can be unavailable when Cloudflare does not inject the SHA.
- About/Privacy/footer show `contact@eldenringcalculator.com` and an actual inbound email test succeeds.

The publicly accessible new apex could not be verified by the external fetch sources during implementation. Do not mark the domain, TLS or redirects as confirmed until direct HTTP evidence is obtained.

## GSC and SEO migration

- Verify ownership of the `eldenringcalculator.com` domain property in **Google Search Console**, or verify its existing status if already added.
- Submit **https://eldenringcalculator.com/sitemap.xml** only after the live 200/301/canonical tests pass.
- Inspect canonical and indexing for `/`, `/build-planner/`, `/level-rune-calculator/`, and `/weapon-upgrade-calculator/`. Confirm that Google selected the new domain (can take time).
- Preserve internal relative links and user share links. They should remain valid after redirect; do not introduce query-state URLs into the sitemap.
- Historical keyword volume estimates in the planning specification are **not** live GSC metrics. Do not claim rankings, impressions, clicks, rich results or Core Web Vitals without corresponding measurements.

## Unchanged safeguards

No formula, game data, animations, API keys, backend, paid API, index allowlist or research release status is modified by the domain cutover. Domain ownership and merchant/trademark clearance are separate legal considerations.
