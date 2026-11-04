/**
 * One-at-a-time TALISMAN comparison and non-destructive Build slot selection.
 * Source: fourteen Wretch-10 public Tarnished.dev v1.17 isolated observations
 * re-read in two fresh Chromium contexts. This is NOT a pair/stacking model,
 * current-game-client certification, or general Build stats projection.
 */
import {V117_TALISMAN_SINGLE_SELECTION} from './v117-talisman-isolated-matrix.mjs';
import {validateBuildLoadout} from './build-loadout.mjs';
import {reviewTalismanLoadoutCompatibility} from './talisman-loadout-compatibility.mjs';
const fail=message=>{throw new RangeError(message);};
export const TALISMAN_COMPARE_STATS=Object.freeze([
 'VIG','MND','END','STR','DEX','INT','FAI','ARC'
]);
export const SOURCED_TALISMAN_NAMES=Object.freeze(
 Object.keys(V117_TALISMAN_SINGLE_SELECTION).sort((a,b)=>a.localeCompare(b))
);
const observed=name=>{
 if(typeof name!=='string'||!Object.hasOwn(V117_TALISMAN_SINGLE_SELECTION,name))
  fail('Choose a named talisman from the fourteen two-pass source-site observations.');
 return V117_TALISMAN_SINGLE_SELECTION[name];
};
const row=(label,a,b,unit='')=>{
 if(!Number.isFinite(a)||!Number.isFinite(b))
  fail('Source contains a missing observed numeric field: '+label);
 // Only the numeric DIFFERENCE between two separately observed Wretch-10
 // selections, never a hypothetical total obtained by equipping both.
 const difference=Math.round((b-a)*1000)/1000;
 return Object.freeze({label,a,b,difference,unit});
};
export function compareIsolatedTalismanSelections(nameA,nameB){
 const a=observed(nameA),b=observed(nameB);
 if(nameA===nameB)fail('Select two different observed talismans.');
 const stats=TALISMAN_COMPARE_STATS.map((label,i)=>
  row(label+' independent stat change',a.delta[i],b.delta[i],'points')
 );
 const fields=[
  row('HP · Wretch 10',a.vitals.HP,b.vitals.HP,'HP'),
  row('FP · Wretch 10',a.vitals.FP,b.vitals.FP,'FP'),
  row('Stamina · Wretch 10',a.vitals.Stamina,b.vitals.Stamina,'points'),
  row('Discovery · Wretch 10',a.vitals.Discovery,b.vitals.Discovery,'points'),
  row('Maximum equip load · Wretch 10',a.maxEquipLoad,b.maxEquipLoad,'weight'),
  row('Talisman item weight',a.weight,b.weight,'weight')
 ];
 return Object.freeze({
  nameA,nameB,stats:Object.freeze(stats),fields:Object.freeze(fields),
  sourceVersion:'Tarnished.dev public v1.17; Wretch 10, one item at a time',
  note:'A and B are SEPARATE site-observed Wretch-10 single-item scenes. B − A is an observed difference between those scenes, never two equipped together. Do not apply source HP, FP, buffs or max equip load to other Builds or infer current-patch effects.',
  gameClientCertified:false,combinationVerified:false
 });
}
/**
 * Only an explicit click may apply this returned loadout. Preserves all
 * character stats, other equipped gear, talismans and manual weight fields.
 * Refuses full slots, duplicates and source-documented exclusive tiers.
 * A source-observed single-item weight is not a combined-effect golden.
 */
export function addObservedTalismanToBuildSlot(rawLoadout,name){
 observed(name);
 const prior=validateBuildLoadout(rawLoadout);
 const before=reviewTalismanLoadoutCompatibility(prior.talismans);
 if(before.status==='UNWEARABLE')
  fail('Existing talismans already have an unresolved duplicate or exclusive-family conflict. Fix it first.');
 if(prior.talismans.includes(name))
  fail('Talisman is already equipped; duplicate names cannot occupy two slots.');
 const slotIndex=prior.talismans.indexOf('');
 if(slotIndex===-1)fail('All four talisman slots are occupied. Remove one manually before adding another.');
 const names=[...prior.talismans];names[slotIndex]=name;
 const checked=reviewTalismanLoadoutCompatibility(names);
 if(checked.status==='UNWEARABLE')
  fail('Cannot equip the candidate with the current talismans: '+
   checked.conflicts.map(x=>x.family??x.type).join('; '));
 const next=validateBuildLoadout({...prior,talismans:names});
 return Object.freeze({slotIndex,
  state:next,sourceName:name,
  warning:'Only the item name is inserted. The website knows its independent public v1.17 weight, but does NOT add single-item stat effects, seal scaling, or any unverified stacking to this Build.'
 });
}
