import {calculateAr,POWER_STATS,DAMAGE_TYPES} from './weapon-ar.mjs';
import {describeLocalWeapon} from './ar-workbench-core.mjs';

const fail=message=>{throw new RangeError(message)};
export const COMPARE_MIN_WEAPONS=2;
export const COMPARE_MAX_WEAPONS=4;
const owned=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);

/**
 * A genuine side-by-side task, DISTINCT from the one-weapon AR calculator:
 * exactly 2–4 source-defined weapon/affinity variants, separately supported
 * reinforcement levels, ONE shared five-attribute build and grip mode.
 *
 * Inference boundary: nominal AR (five damage components) is not final
 * PvE/PvP damage, DPS, status buildup, or game-client certification.
 * No source interpolation, synthetic fallback, or silent unknown = zero.
 */
export function compareSourceWeaponLoadouts(regulation,selections,stats,{
  twoHanded=false,gameVersion='v1.17-reference',
  sourceReference='User-loaded, unverified source parameters'
}={}){
 if(!regulation||!Array.isArray(regulation.weapons)||regulation.weapons.length===0||
    regulation.weapons.length>50000)fail('Load a valid source before comparing weapons.');
 if(!Array.isArray(selections)||selections.length<COMPARE_MIN_WEAPONS||
    selections.length>COMPARE_MAX_WEAPONS)fail('Select 2–4 weapon variants.');
 if(typeof twoHanded!=='boolean')fail('Grip mode must be one-handed or two-handed.');
 if(!stats||Array.isArray(stats)||typeof stats!=='object'||
    POWER_STATS.some(k=>!Number.isInteger(stats[k])||stats[k]<1||stats[k]>99))
   fail('All five offensive stats must be whole numbers from 1 to 99.');
 if(typeof gameVersion!=='string'||!gameVersion.trim()||gameVersion.length>60||
    typeof sourceReference!=='string'||!sourceReference.trim()||sourceReference.length>300)
   fail('Version and source reference must be explicit.');
 const known=new Set(regulation.weapons.map(x=>x.name));
 const keys=new Set(),rows=[];
 for(const selected of selections){
  if(!selected||typeof selected.name!=='string'||selected.name.length>120||
     !known.has(selected.name))fail('Choose an exact source-defined weapon/affinity variant.');
  if(!Number.isInteger(selected.upgrade)||selected.upgrade<0||selected.upgrade>25)
    fail('Reinforcement must be a whole number within the source-supported range.');
  const key=JSON.stringify([selected.name,selected.upgrade]);
  if(keys.has(key))fail('The same weapon/affinity/upgrade choice was selected twice.');
  keys.add(key);
  const {profile,description}=describeLocalWeapon(
   regulation,selected.name,gameVersion,sourceReference);
  if(!description.upgradeLevels.includes(selected.upgrade))
   fail('No +'+selected.upgrade+' upgrade is available for '+selected.name+
    '. Do not infer missing upgrade levels.');
  const result=calculateAr(profile,stats,{
   affinity:'SOURCE AFFINITY',upgrade:selected.upgrade,twoHanded});
  if(!Number.isInteger(result.total)||result.total<0)
   fail('AR source result must contain a non-negative integer.');
  const components={};
  for(const damage of DAMAGE_TYPES){
   const part=result.perElement.find(x=>x.element===damage);
   if(part&&(!Number.isInteger(part.displayed)||part.displayed<0))
     fail('Invalid source component: '+damage);
   // Zero only for a component the validated profile explicitly lacks.
   components[damage]=part?.displayed??0;
  }
  rows.push({
   name:selected.name,family:description.referenceFamily,
   affinityId:description.referenceAffinityId,
   reinforcement:description.referenceReinforcement,
   upgrade:selected.upgrade,
   total:result.total,
   components,requirementsMet:result.missingRequirements.length===0,
   unmet:[...result.missingRequirements],
   scopeFlags:[...description.scopeFlags],
   effectiveStrength:result.effectiveStats.str,
   gripMode:description.gripMode,
   sourceStatus:description.status
  });
 }
 const comparable=rows.filter(x=>x.requirementsMet);
 const highestNominal=comparable.length?
  Math.max(...comparable.map(x=>x.total)):null;
 return {
  rows,stats:Object.fromEntries(POWER_STATS.map(k=>[k,stats[k]])),
  twoHanded,gameVersion,sourceReference,
  highestNominalEligible:highestNominal,
  deltaFromFirst:rows.map(x=>x.total-rows[0].total),
  note:'Source-calculated, unverified nominal AR. A higher displayed total, especially split physical/elemental AR, does NOT establish higher actual hit damage. Different attack motions, status, buffs, enemy defenses and animations are excluded. Check source rights and game-client evidence before treating as game-certified.',
  certification:'SOURCE_PARAMETER_RESEARCH_ONLY'
 };
}

/** Source-controlled variant details for an upgrade picker; no guessed +25. */
export function inspectCompareVariant(regulation,name,gameVersion,sourceReference){
 if(typeof name!=='string'||name.length>120||
   !Array.isArray(regulation?.weapons)||!regulation.weapons.some(w=>w.name===name))
  fail('Select a real exact variant name from the loaded source.');
 const {description}=describeLocalWeapon(regulation,name,gameVersion,sourceReference);
 return {name,upgrades:[...description.upgradeLevels],
  scopeFlags:[...description.scopeFlags],requirements:description.requirements,
  reinforcement:description.referenceReinforcement,
  family:description.referenceFamily,affinityId:description.referenceAffinityId};
}
