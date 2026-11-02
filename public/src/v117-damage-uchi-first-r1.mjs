/** First newly ACTUALLY selected move, distinct from previous AR-only.
 * v1.17 public Damage UI: Wretch STR 15 DEX 20 other attributes 10,
 * Standard Uchigatana +25, non-PvP, default enemy, NG, 1-Handed R1 1,
 * PHYSICAL DEF 150 BUT SLASH DEF remains 100, all negations 0.
 * Double browser: workflow 41376804251 jobs 125058714735 and 125058714615.
 * Actual site displayed 1H R1 1 TOTAL = 294. Separately documented
 * Uchigatana katana 1H R1 first swing Motion Value = 100%.
 * This certifies this single move damage, NOT site DPS timing.
 */
import {calculateManualDamage} from './damage-reference-model.mjs';
export const V117_UCHI_R1_1_REFERENCE=Object.freeze({
 version:'v1.17',origin:'Wretch',strength:15,dexterity:20,
 weapon:'Uchigatana',affinity:'Standard',upgrade:25,ar:376,
 motion:'1-Handed R1 1',motionValue:100,physicalType:'slash',
 physicalDefense:150,slashDefense:100,siteHitDamage:294,
 sourceRun:41376804251,independentSiteReads:2
});
export function compareV117UchiR1One(){
 const scenario=V117_UCHI_R1_1_REFERENCE;
 const enemy=Object.fromEntries(['physical','strike','slash','pierce','magic','fire','lightning','holy']
 .map(type=>[type,{defense:type==='physical'?150:100,negation:0}]));
 const result=calculateManualDamage({
  attack:{physical:376,magic:0,fire:0,lightning:0,holy:0},
  physicalType:'slash',enemy,motionValue:100,damageMultiplier:1,
  afterNegationMultiplier:1,attacksPerSecond:1
 });
 const rounded=Math.round(result.damagePerHit);
 if(rounded!==294||rounded!==scenario.siteHitDamage)
  throw Error('Uchi R1 per-hit target-site v1.17 arithmetic mismatched');
 return{status:'EXACT_V117_ONE_ATTACK_DAMAGE_MATCH',siteDamage:294,
  independentDamage:result.damagePerHit,displayRounded:rounded,
  siteDpsMatched:false,frameDataVerified:false};
}
