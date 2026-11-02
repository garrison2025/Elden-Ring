/** Eight NEW independently sourced actual v1.17 UI cases, TWO Chromium sessions each.
 * Reference run 41377254094; jobs 125060081878, 125060082031,
 * 125060082124, 125060082030. Wretch INT60/80 other 7 stats10,
 * Astrologer's Staff +25, no effect, enemy zero defense/negation.
 * Coefficients independently documented on eldenring.wiki.gg (not site-output fitted):
 * Magic Glintblade 182 / charged 230; Night Comet 230 / charged 276.
 * NOTE: charged Magic Glintblade alters delayed release timing; result is
 * SINGLE projectile damage, not time-normalized FPS/DPS.
 */
export const V117_TWO_NEW_SORCERIES_DOUBLE_SITE=Object.freeze([
 Object.freeze({spell:'Magic Glintblade',coefficient:182,chargedCoefficient:230,fp:12,intRequirement:14,
  source:'https://eldenring.wiki.gg/wiki/Magic_Glintblade',
  rows:Object.freeze([Object.freeze({int:60,magic:491,chargedMagic:621}),
    Object.freeze({int:80,magic:557,chargedMagic:704})])}),
 Object.freeze({spell:'Night Comet',coefficient:230,chargedCoefficient:276,fp:21,intRequirement:38,
  source:'https://eldenring.wiki.gg/wiki/Night_Comet',
  rows:Object.freeze([Object.freeze({int:60,magic:621,chargedMagic:745}),
    Object.freeze({int:80,magic:704,chargedMagic:845})])})
]);
