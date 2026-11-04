/**
 * Controlled one-axis Defense A/B hypothesis for manually provided combat inputs.
 * Reuses EXACTLY the live damage-model engine. No enemy database, no site fetch
 * and absolutely no inference that a game-client screenshot exists.
 */
import {calculateManualDamage,ENEMY_TYPES} from './damage-reference-model.mjs';
const fail=m=>{throw new RangeError(m)};
const round=n=>Math.round(n*1e6)/1e6;
/* The main Damage model only reads the active physical style. An inactive
 * defense field (e.g. generic Physical while attacking with Slash) must STILL
 * be fully validated in the A/B editor, rather than silently ignored.
 */
const strictDefense=(raw,label)=>{
 if((typeof raw!=='string'&&typeof raw!=='number')||
   (typeof raw==='string'&&!/^(?:[0-9]+(?:[.][0-9]{1,3})?|[.][0-9]{1,3})$/.test(raw.trim())))
  fail(label+' must be a nonnegative decimal with at most 3 digits after the point.');
 const n=Number(raw);
 if(!Number.isFinite(n)||n<0||n>100000||Math.abs(Math.round(n*1000)/1000-n)>1e-9)
  fail(label+' must be between 0 and 100000.');
 return n;
};
export function compareSingleDefenseAxis(scenario,{
 channel,alternativeDefense
}={}){
 if(!scenario||typeof scenario!=='object'||Array.isArray(scenario)||
  !ENEMY_TYPES.includes(channel))fail('Select one of eight real defense channels.');
 // Baseline must pass the same strict validation as the current live calculator.
 const baseline=calculateManualDamage(scenario);
 const row=scenario.enemy?.[channel];
 if(!row||typeof row!=='object'||Array.isArray(row))
  fail('Selected defense channel is missing from the current scenario.');
 const originalDefense=strictDefense(row.defense,'Original '+channel+' defense');
 const newDefense=strictDefense(alternativeDefense,'Alternative '+channel+' defense');
 const enemy=Object.fromEntries(ENEMY_TYPES.map(k=>[k,
  {...scenario.enemy[k],...(k===channel?{defense:newDefense}:{})}]));
 const variant=calculateManualDamage({...scenario,enemy});
 const affected=baseline.perType.map((x,i)=>{
  const next=variant.perType[i];
  if(x.type!==next.type||x.defenseType!==next.defenseType)
   fail('Damage channel routing changed unexpectedly.');
  return Object.freeze({
   type:x.type,defenseType:x.defenseType,attackRating:x.attackRating,
   baselineDefense:x.enemyDefense,variantDefense:next.enemyDefense,
   baselineHit:x.afterNegation,variantHit:next.afterNegation,
   delta:round(next.afterNegation-x.afterNegation),
   selectedAxisIsActive:x.defenseType===channel&&x.attackRating>0
  });
 });
 const active=affected.some(x=>x.selectedAxisIsActive);
 const delta=round(variant.damagePerHit-baseline.damagePerHit);
 // Increasing a modeled defense with identical attack/negation cannot increase
 // damage. Fail CLOSED if a formula regression breaks this useful invariant.
 const baseD=originalDefense,newD=newDefense;
 if(Number.isFinite(baseD)&&Number.isFinite(newD)&&
   newD>baseD&&delta>0.000002)fail('Defense increased but predicted hit increased.');
 if(Number.isFinite(baseD)&&Number.isFinite(newD)&&
   newD<baseD&&delta< -0.000002)fail('Defense decreased but predicted hit decreased.');
 if(!active&&Math.abs(delta)>0.000002)
  fail('Inactive defense channel must not affect an unrelated hit.');
 return Object.freeze({
  schemaVersion:1,channel,physicalStyle:scenario.physicalType??'physical',
  originalDefense:baseD,alternativeDefense:newD,
  baselineHit:baseline.damagePerHit,alternativeHit:variant.damagePerHit,
  deltaHit:delta,
  baselineIntegerDisplay:Math.round(baseline.damagePerHit),
  alternativeIntegerDisplay:Math.round(variant.damagePerHit),
  deltaIntegerDisplay:Math.round(variant.damagePerHit)-Math.round(baseline.damagePerHit),
  baselineEstimatedDps:baseline.estimatedDps,
  alternativeEstimatedDps:variant.estimatedDps,
  active,changedExactlyOneDefenseField:true,rows:Object.freeze(affected),
  engine:'USER_INPUT_COMMUNITY_DEFENSE_RATIO_HYPOTHESIS',
  gameClientVerified:false,externalWebsiteControlCausalityVerified:false,
  gameVersionCertified:false,
  note:active?
   'Changed ONE explicitly selected enemy defense. Other AR, motion, negation and buffs were held constant. Predictions use the community damage-ratio model, not observed game hits.':
   'The selected defense axis does not route to any nonzero Attack Rating channel in this attack. An unchanged result is EXPECTED in the LOCAL model; it does not demonstrate how any external website handles its controls.'
 });
}
