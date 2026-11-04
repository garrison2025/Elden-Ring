# Crawlable breadcrumbs for 7 existing high-intent keyword hubs · 2026-11-04

- Seven previously indexed topical pages now present a **visible, keyboard-accessible Home → Current Topic** breadcrumb before the hero, as well as an exact matching `BreadcrumbList` entry in the existing one-graph JSON-LD. URLs use the approved canonical `https://eldenringcalculator.com` only. The non-hub limited research pages do not receive fake breadcrumbs.
- Home's existing seven topic cards retain their exact URLs and card count; three descriptive summaries now accurately mention Strength/Dexterity/Faith sourced weapon requirements, incantation casting steps and bounded Build decision paths, rather than obscuring them in generic wording.
- Reject missing, duplicated or title-inconsistent visible breadcrumbs at SEO injection. Existing metadata markup, `WebPage` names and canonical URLs stay consistent.
- Release SEO remains 27 index-eligible pages and five developer-workspace noindex pages. The main GitHub branch deploys via Cloudflare as previously configured; this change does **not** touch a generated preview hostname or DNS.
- Structured data eligibility is not a promise of Google breadcrumbs, rankings, indexing or richer results. Independent real GSC inspection remains necessary. No fabricated ratings/FAQ/how-to-rich-result markup, commercial data or paid runtime dependencies.

Source: https://developers.google.com/search/docs/appearance/structured-data/breadcrumb
