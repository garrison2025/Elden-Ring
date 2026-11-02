/** Two ACTUAL separate real v1.17 reference browser rows per INT, normal and charged
 * for each genuinely selected sorcery and Astrologer's Staff +25.
 * Workflow: https://github.com/garrison2025/Elden-Ring/actions/runs/41377415394
 * Independent attack coefficients are documented separately at
 * https://eldenring.wiki.gg/wiki/Magic_Glintblade and
 * https://eldenring.wiki.gg/wiki/Night_Comet
 * They are not inferred from the source site's numbers.
 * Single projectiles only; not reference DPS, active buffs or nonzero enemy defenses.
 */
export const V117_NEW_TWO_SORCERY_DIRECT=Object.freeze([
 Object.freeze({spell:'Magic Glintblade',staff:"Astrologer's Staff",reinforcement:25,
  baseMagic:182,chargedBaseMagic:230,fp:12,intRequirement:14,
  rows:Object.freeze([
   Object.freeze({int:60,magic:491,chargedMagic:621}),
   Object.freeze({int:80,magic:557,chargedMagic:704})
  ])}),
 Object.freeze({spell:'Night Comet',staff:"Astrologer's Staff",reinforcement:25,
  baseMagic:230,chargedBaseMagic:276,fp:21,intRequirement:38,
  rows:Object.freeze([
   Object.freeze({int:60,magic:621,chargedMagic:745}),
   Object.freeze({int:80,magic:704,chargedMagic:845})
  ])})
]);
export const V117_NEW_TWO_SORCERY_RUN=41377415394;
