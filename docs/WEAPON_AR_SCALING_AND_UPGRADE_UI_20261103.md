# Weapon AR scaling and reinforcement decision reports — 2026-11-03

## New visible behavior

Existing /weapon-ar-calculator/ gains two opt-in decision reports without duplicate landing pages:

1. Stat investment / scaling: all five offensive attributes (STR/DEX/INT/FAI/ARC), independently +1/+5/+10, showing points truly spent (99 cap), before and after values, nominal AR, increase, AR per stat point and newly met wield requirements.
2. Reinforcement path: every source-supplied +0..+25 Normal or +0..+10 Somber step for the exactly selected weapon/affinity, separate one-hand/two-hand AR, grip difference and requirements. Missing levels show Unavailable; no made-up interpolation.

Both reports reuse the existing in-browser Worker, established independently tested stat-sensitivity and upgrade-progression functions, and the same verified-input calculation engine. No second network fetch, paid API, backend or storage of source data is introduced. Results are explicitly triggered by the user, and stale outputs are hidden immediately upon changes of stat, source, affinity, weapon, upgrade or grip. Stale Worker replies are discarded by request ID. Text is rendered with textContent, not untrusted HTML, and mobile tables scroll in their own region.

## Historical US Semrush intent mapping

The archived 12 Weapon AR core keywords still map to ONE intended URL, /weapon-ar-calculator/. This is archived user-provided US research, not freshly retrieved keyword metrics:

| Query | Historical US volume | KD | Feature |
| --- | ---: | ---: | --- |
| elden ring weapon calculator | 2400 | 18 | Individual exact weapon/affinity/upgrade nominal AR |
| elden ring ar calculator | 880 | 11 | Same tool |
| elden ring attack rating calculator | 320 | 14 | Same tool |
| elden ring scaling calculator | 40 | 15 | Independent 5-stat AR sensitivity |
| elden ring weapon scaling calculator | 50 | 3 | Independent 5-stat AR sensitivity |

No sum of overlapping search volume or inference about Google rankings. All 41 previously approved core keyword mappings and 26 not-yet-approved core terms remain unchanged.

## Acceptance and game-data bounds

- Original pure numeric engines already tested by tests/ar-stat-sensitivity.test.mjs and tests/ar-progression-recheck.test.mjs.
- Expanded actual Chromium browser workflow: independent fictional +0/+1 source and 15 attribute scenarios, edit-invalidation, then user-clicked real pinned v1.17 reference source (3,296 entries). At STR40/DEX40/INT10/FAI10/ARC10, Standard Uchigatana +0 one-hand 172 / two-hand 180 and +25 one-hand 491 are bounded reference controls, not newly certified current-game facts.
- The current App/Regulation 1.17.3 game-client values, skill animation, enemy defense, status, buffs, smithing stone costs, stat-to-rune-level allocation and optimal build path are not inferred.
- The upstream software license and third-party game-derived data rights are independent from source-site numeric parity.

## SEO status

The canonical Weapon AR page remains research-only noindex/nofollow and excluded from indexable sitemap until game data rights, reliable version scope and high-quality publication gates are cleared. This UI improvement is real feature completion, NOT approval to index those 12 AR keywords. The related Weapon Compare link solves a separate 2–4 weapon task but also remains noindex pending its own gate.
