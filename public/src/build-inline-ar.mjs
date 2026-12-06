import {findLocalWeaponFamily,describeLocalWeapon} from './ar-workbench-core.mjs';
import {calculateAr,POWER_STATS,DAMAGE_TYPES} from './weapon-ar.mjs';
import {validateBuildLoadout,LOADOUT_WEAPON_SLOTS} from './build-loadout.mjs';
import {V117_PROVENANCE} from './upstream-regulation-v117.mjs';
import {inspectPinnedV117Catalyst} from './v117-catalyst-scaling.mjs';
export function calculateBuildWeaponAr(root,loadout,catalog,stats5){
 if(!Array.isArray(stats5)||stats5.length!==5||stats5.some(n=>!Number.isInteger(n)||n<1||n>99))throw new RangeError('Five valid combat attributes required.');
 if(!root||!Array.isArray(root.weapons)||!Array.isArray(catalog?.weapons))throw new RangeError('Validated reference and catalog required.');
 const state=validateBuildLoadout(loadout);
 const stats=Object.fromEntries(POWER_STATS.map((key,i)=>[key,stats5[i]]));
 return state.weaponSlots.flatMap((slot,i)=>{
  if(!slot.id)return [];
  const weapon=catalog.weapons.find(w=>w.id===slot.id);
  const row={slot:LOADOUT_WEAPON_SLOTS[i],weapon:weapon?.name??slot.id,variant:null,upgrade:null,grip:slot.settings?.twoHanded?'2H':'1H',total:null,components:null,missing:[],scopeFlags:[],catalysts:[],gameClientVerified:false};
  try{
   if(!weapon)throw Error('Unknown catalog weapon.');
   const family=findLocalWeaponFamily(root,weapon.name);
   if(!family.found)throw Error('Exact weapon family unavailable in this source.');
   const variant=slot.settings?.variant||family.defaultName;
   if(!family.names.includes(variant))throw Error('Requested affinity does not exist for this exact weapon family.');
   const upgrade=slot.settings?.upgrade??0;
   const sourceWeapon=root.weapons.find(x=>x.name===variant);
   row.variant=variant;row.upgrade=upgrade;
   // Scaling checks are independent of AR conversion; dual-purpose catalysts
   // retain both channels. Never substitute weapon AR or grip-adjusted STR.
   for(const [flag,family,label] of [['sorceryTool','Glintstone Staff','Sorcery'],['incantationTool','Sacred Seal','Incantation']]){
    if(sourceWeapon?.[flag]!==true)continue;
    try{
     const c=inspectPinnedV117Catalyst(root,{name:variant,family,stats5,reinforcement:upgrade});
     row.catalysts.push({label,scaling:c.scaling,missing:c.missing??[],reason:c.scaling===null?'Catalyst requirements unmet.':''});
    }catch(e){row.catalysts.push({label,scaling:null,missing:[],reason:String(e.message).slice(0,150)});}
   }
   const {profile,description}=describeLocalWeapon(root,variant,'1.17',V117_PROVENANCE);
   if(!description.upgradeLevels.includes(upgrade))throw Error('Requested upgrade not supported by this variant.');
   const r=calculateAr(profile,stats,{affinity:'SOURCE AFFINITY',upgrade,twoHanded:slot.settings?.twoHanded===true});
   const missing=r.missingRequirements;
   return [{...row,variant,upgrade,defaulted:!slot.settings?.variant||slot.settings?.upgrade==null,
    status:missing.length?'requirements-unmet':'calculated',missing,
    total:missing.length?null:r.total,
    components:missing.length?null:Object.fromEntries(DAMAGE_TYPES.map(k=>[k,r.perElement.find(x=>x.element===k)?.displayed??0])),
    scopeFlags:description.scopeFlags,gripMode:description.gripMode}];
  }catch(e){return [{...row,status:'unavailable',reason:String(e.message).slice(0,180)}];}
 });
}

/** The subtotal is accepted only as an explicit separate attribute scenario.
 * An absent, incompatible, capped, mismatched or unchanged scenario yields
 * no comparison. Never certify unknown effects or replace base allocation. */
export function compareBuildAttributeScenarios(root,loadout,catalog,stats5,effects){
 const base=calculateBuildWeaponAr(root,loadout,catalog,stats5);
 const valid=Array.isArray(effects?.base)&&effects.base.length===8&&
  Array.isArray(effects.scenario)&&effects.scenario.length===8&&
  Array.isArray(effects.bonuses)&&effects.bonuses.length===8&&
  ['exact-reference','partial-known-effects','known-effects-preview'].includes(effects.status)&&
  effects.base.slice(3).every((n,i)=>n===stats5[i])&&
  effects.scenario.every((n,i)=>Number.isInteger(n)&&n>=1&&n<=99&&
   Number.isInteger(effects.bonuses[i])&&effects.bonuses[i]>=0&&n===effects.base[i]+effects.bonuses[i])&&
  effects.bonuses.slice(3).some(n=>n>0);
 const preview=valid?calculateBuildWeaponAr(root,loadout,catalog,effects.scenario.slice(3)):null;
 return {base,preview,attributes:valid?effects.scenario.slice(3):null,
  rows:base.map((r,i)=>({base:r,preview:preview?.[i]??null})),
  gameClientVerified:false,
  note:'Base and known-attribute-subtotal scenarios are independent. Weapon passives, skill/spell damage, buff stacking, durations and unknown effects are not inferred. Catalyst scaling is the source-displayed channel with all five raw attribute requirements; no two-hand STR bonus is applied to casting scaling.'};
}
