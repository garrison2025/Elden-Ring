import {findLocalWeaponFamily,describeLocalWeapon} from './ar-workbench-core.mjs';
import {calculateAr,POWER_STATS,DAMAGE_TYPES} from './weapon-ar.mjs';
import {validateBuildLoadout,LOADOUT_WEAPON_SLOTS} from './build-loadout.mjs';
import {V117_PROVENANCE} from './upstream-regulation-v117.mjs';
export function calculateBuildWeaponAr(root,loadout,catalog,stats5){
 if(!Array.isArray(stats5)||stats5.length!==5||stats5.some(n=>!Number.isInteger(n)||n<1||n>99))throw new RangeError('Five valid combat attributes required.');
 if(!root||!Array.isArray(root.weapons)||!Array.isArray(catalog?.weapons))throw new RangeError('Validated reference and catalog required.');
 const state=validateBuildLoadout(loadout);
 const stats=Object.fromEntries(POWER_STATS.map((key,i)=>[key,stats5[i]]));
 return state.weaponSlots.flatMap((slot,i)=>{
  if(!slot.id)return [];
  const weapon=catalog.weapons.find(w=>w.id===slot.id);
  const row={slot:LOADOUT_WEAPON_SLOTS[i],weapon:weapon?.name??slot.id,variant:null,upgrade:null,grip:slot.settings?.twoHanded?'2H':'1H',total:null,components:null,missing:[],scopeFlags:[],gameClientVerified:false};
  try{
   if(!weapon)throw Error('Unknown catalog weapon.');
   const family=findLocalWeaponFamily(root,weapon.name);
   if(!family.found)throw Error('Exact weapon family unavailable in this source.');
   const variant=slot.settings?.variant||family.defaultName;
   if(!family.names.includes(variant))throw Error('Requested affinity does not exist for this exact weapon family.');
   const {profile,description}=describeLocalWeapon(root,variant,'1.17',V117_PROVENANCE);
   const upgrade=slot.settings?.upgrade??0;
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
