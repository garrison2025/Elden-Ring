# Equip Load: actionable roll goal math, original static examples — 2026-11-03

## Motivation and exact SEO intent
Existing approved /equip-load-calculator/ correctly identified current Light/Medium/Heavy/Overloaded tier from user-entered weight and max, plus a separate Endurance 10–99 source estimate. It did not answer the actionable next step: exactly how much EQUIPPED weight should be removed to return to Light or Medium, or how much actual maximum load would need to be added if weight remains unchanged. This is an original functional extension to one already-reviewed search-intent page, NOT a set of per-target keyword doorway URLs.

## Calculated, deterministic behavior
- Pure module public/src/equip-weight-goals.mjs uses ONLY the two existing inputs and the already implemented strict 30%, 70% and 100% boundaries. No new game facts, enemy/weapon source data or paid runtime services are involved.
- Every result reports the smallest weight removal, remaining equipped-weight target, minimum max-load increase and required new max for Light (<30%), Medium or lighter (<70%), and able to roll (<100%).
- Source inputs may carry up to 3 decimal digits because a Build equipped draft may include thousandth weights; computation uses INTEGER thousandths and cross-multiplies rather than floating-point comparisons. All proposed CHANGES are 0.1-weight-unit steps. These are planning steps, NOT assertions that real equipment comes in 0.1-unit removable parts or that any bonus can actually supply the required max.
- At exact 21/70 = 30%: current tier Medium; need remove 0.1 (to 20.9) OR increase max by 0.1 (to 70.1) to reach Light. At 49/70 = 70%: current Heavy; need remove 0.1 or gain 0.1 max to reach Medium. At 70/70 = 100%: current Overloaded; need remove 0.1 or gain 0.1 max to roll at all. At 20/50, to reach Light: remove at least 5.1 (to 14.9) OR gain 16.7 maximum (to 66.7).
- A maximum-load target outside the existing main formula's 100000-unit supported range is returned as explicit null/no-match, NOT fabricated. Missing or bad inputs clear old computed results and no zero-weight guess is made.
- Source-marked Build → Equip Load drafts stay visibly SOURCE-MARKED as unconfirmed for this planning table after an explicit draft-use click. All existing game checker inputs, tier bar and source state remain controlled by their existing modules; the new module never writes those fields, and it does not save any data.

## Visible authored content and quality
- Adds one first-screen-adjacent action panel on existing Equip Load URL, a 3-target accessible table with statuses and overflow behavior on mobile.
- During the static build, scripts/equip-goal-seo-content.mjs calls EXACT same pure module to render four original worked examples, two boundary FAQs and an Endurance/source caveat. Crawlers can read it with JavaScript disabled.
- No new sitemap entry, no duplicate canonical URL, no changes to frozen 67 USA primary plus 63 auxiliary historical keyword data, no claim of new ranking or traffic. Existing production index allowlist stays ten approved routes and research pages remain noindex.
- No live API, worker, backend, dependency or background task; no animation or oversized asset added.

## Acceptance gate
- Node unit tests: 30/70/100 strict equalities, fractional precision, already-meets-goal, support limits, invalid/blank input, four static examples, SEO route and source isolation.
- Real Chromium test: 21/70, 49/70, 20/50 changes; blank field clears results; Build draft doesn't auto-enter; after manual draft approval provenance is labeled; 375px table stays inside scrolling regions.
- Merge only after all three CI suites green; verify exact Cloudflare Pages main SHA plus live new output/sitemap and research noindex.

Exact action math is reproducible for entered numbers; real item weight, equipment modifiers and game-client state are not independently validated by this new feature.