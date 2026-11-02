# Seven sorcery kinds — new Tarnished.dev v1.17 identical-input parity

Run https://github.com/garrison2025/Elden-Ring/actions/runs/41377254094: 4 distinct real browser sessions (2 each per new spell), each independently saw exactly matching Magic Glintblade and Night Comet ordinary+charged rows at INT60 and INT80, Wretch other 7 attributes10, Astrologer's Staff +25, no other gear, zero defense/negation, no buffs.

| Sorcery | INT60 normal | INT60 charged | INT80 normal | INT80 charged | Independently documented coefficient |
|---|---:|---:|---:|---:|---|
| Magic Glintblade | 491 | 621 | 557 | 704 | 182%, 230% charged |
| Night Comet | 621 | 745 | 704 | 845 | 230%, 276% charged |

Source coefficients: https://eldenring.wiki.gg/wiki/Magic_Glintblade and https://eldenring.wiki.gg/wiki/Night_Comet. Values calculated independently from pinned source v1.17 reinforcement/staff graph by `node scripts/check-v117-two-new-sorceries-independent.mjs`; actual site values are NOT used as direct computational lookups. CI total: **62 direct v1.17 site scene matches**, **7 distinct spell kinds**, counting previously checked 54 scenes (including 17 earlier cross-catalyst cases). Charged refers to the primary projectile only and explicitly does not infer real frame DPS, other catalysts, enhanced staves, other INT or enemy defenses. This is NOT universal spell parity.
