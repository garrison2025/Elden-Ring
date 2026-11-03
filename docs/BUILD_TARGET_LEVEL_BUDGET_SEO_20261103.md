# Build Planner: target RL125 / RL150 / RL200 stat-point budgets — 2026-11-03

## Scope, rationale, and existing search intent

The indexed \`/build-planner/\` already accepts eight attributes, selects real base classes, computes current character level/runes, compares Builds A/B and shares configurations. However, there was **no direct answer** to: “At target rune level 125 or 150, how many additional attribute points may I allocate without exceeding that target?” Adding this distinct planning task improves the existing page rather than creating thin per-level SEO doorways. It uses the SAME known class vectors + level/rune arithmetic as the Build Planner. **No third-party data is imported and no existing numerical research is repeated.**

This is original functional coverage of existing user intents such as \`elden ring build calculator\`, \`build planner\` and level-budget use cases. There are NO new keyword volume/KD checks; preserve the original 67 US core plus 63 auxiliary historical keyword rows unchanged.

## Implementation and boundaries

- Pure helper \`public/src/build-target-level-budget.mjs\` accepts one recognized starting class, the current eight legal stats and user target level 1–713.
- Counts \`allocatedPoints = actualBuildLevel − classStartLevel\` and \`availableAtTarget = desiredLevel − classStartLevel\`; returns points remaining, or the number allocated over the chosen target. "Remaining" means **potential future level-up allocations**, not free/spendable points in the user's current game.
- When the build is below or at target, \`additionalRunes = runeRange(currentBuildLevel,targetLevel)\` is computed from exactly the already-reviewed rune cost function. The explicit link to Rune Calculator passes only current and target level. When over target there is NO fake level-down rune cost; a respec is separate. Target below a starting class's level shows unsupported instead of inventing a class.
- UI has RL125, RL150, RL200 quick buttons and custom whole level 1–713. It **does not edit actual Build stats, origin, weapon, equipment, shares or saves**. Input edits immediately recompute; invalid target or attributes hide older results and the previous rune link.
- Build-time \`scripts/build-target-budget-seo.mjs\` creates one static 10-class HTML table and original related explanations. For each **original** starting class, level targets 125, 150 and 200 yield \`target − startingLevel\`. E.g., Wretch Lv1 → 149 additional points at Lv150, Samurai Lv9 → 141. These do NOT mean Wretch is always better: base stat allocation differs. Two edition-dependent origins are not silently included in the original-class table; interactive target math supports them **only** when the user enables their separate extra-content origin switch.
- All 8-stats-plus-origin model remains unchanged; 713 max and 99 max per attribute enforced by existing core. This is a character level plan, NOT a game damage/weapon AR calculation.

## SEO/GEO and publishing

- Existing approved page \`/build-planner/\`, existing canonical and current sitemap reused. **10 approved indexed routes remain 10**. All other research pages still noindex. No new URLs, keyword doorway pages, backend, database, paid API or updated weapon dataset.
- Original HTML presents specific, reusable answers to “how many points at level 150?” and “how many runes to reach target?” with clearly explained methods and a working interactive next step. No fabricated FAQ rich-results schema or Search Console/earnings promises.
- Site's existing target keyword/traffic estimates remain historical, not current rankings or validated revenue.
- Automated Node unit tests cover class budget arithmetic, point deficits/surplus, rune costs, invalid inputs, original class exclusion and build-time static markup; existing browser workflow adds actual RL125/150/200 interaction, stale target rejection, Rune Calculator URL consistency, and 375px responsive comparison table.

## Acceptance

CI must pass static + full Chromium browser + Weapon AR compatibility tests; only green PR will be squash merged. Confirm exact SHA and original static table at Cloudflare Pages after deployment. This does not change Damage Calculator numerical validation.
