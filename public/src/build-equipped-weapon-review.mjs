import {CLASSES,validateStats} from './core.mjs';
import {weaponWieldShortfall} from './community-weapons.mjs';
import {LOADOUT_WEAPON_SLOTS,evaluateBuildLoadout} from './build-loadout.mjs';
import {makeWeaponCompareCandidatesUrl} from './weapon-compare-candidate-handoff.mjs';

/** Base-stat feasibility and comparison handoff, never an effective buffed build. */
export function reviewEquippedWeapons(input,catalog,stats8,{origin,allowSote=false,allowTarnishedPack=false,armorReference=null}={}){
 const cls=CLASSES.find(c=>c.name===origin);
 if(!cls||cls.dlc&&!allowTarnishedPack)throw new RangeError('Choose an available starting class.');
 const base=validateStats(stats8,cls),stats=base.slice(3);
 const evaluated=evaluateBuildLoadout(input,catalog,{allowSote,allowTarnishedPack,armorReference});
 const rows=evaluated.state.weaponSlots.flatMap((slot,index)=>{
  if(!slot.id)return [];
  const weapon=catalog.weapons.find(w=>w.id===slot.id),label=LOADOUT_WEAPON_SLOTS[index];
  const item=evaluated.items.find(x=>x.slot===label);
  const req=weaponWieldShortfall(weapon,stats);
  return [{slot:label,id:weapon.id,name:weapon.name,category:weapon.category,
   weight:item.weight,weightProvenance:item.provenance,known:req.known,
   sourceDisputed:req.sourceDisputed,oneHandPoints:req.oneHandPoints,twoHandPoints:req.twoHandPoints,
   oneHandMissing:req.oneHandMissing,twoHandMissing:req.twoHandMissing,
   twoHandAssumption:req.twoHandAssumption}];
 });
 const names=[...new Set(rows.map(r=>r.name))];
 // No silent truncation: six occupied slots may have more than four unique
 // names. User chooses a group before opening the existing 2–4 comparison.
 return {rows,stats,uniqueNames:names,
  comparisonUrl:names.length>=2&&names.length<=4?makeWeaponCompareCandidatesUrl(names,stats):null,
  compareSelectionRequired:names.length>4,
  knownCount:rows.filter(r=>r.known).length,
  oneHandEligible:rows.filter(r=>r.known&&r.oneHandPoints===0).length,
  twoHandEligible:rows.filter(r=>r.known&&r.twoHandPoints===0).length,
  gameClientVerified:false,
  note:'Base allocated stats only; source-listed requirements and weapon-specific two-hand assumptions. Equipment effects, active buffs, affinities, upgrade and actual AR are not inferred.'};
}
