/** Four actual three-category v1.17 Build combinations, each independently read by
 * two Chrome processes, run 41379657078. Source readouts for vitals/defense
 * are NOT independently calculated; only final eight stats are reconstructed.
 */
import {validateBuildLoadout} from './build-loadout.mjs';
import {V117_ISOLATED_SELECTED_EFFECTS as DATA} from './v117-isolated-effect-goldens.mjs';
const CAP=[
 [false,false,[10,10,10,15,10,10,10,10],414,78,96,48.2,78,93],
 [false,true,[10,10,10,15,10,20,10,10],414,78,96,48.2,82,117],
 [true,false,[15,15,15,20,15,15,15,15],522,95,105,56.1,96,119],
 [true,true,[15,15,15,20,15,25,15,15],522,95,105,56.1,100,137]
];
export const V117_MIXED_THREE_CATEGORY_STATES=Object.freeze(CAP.map(([rune,physick,stats,hp,fp,stamina,maxLoad,physicalDefense,magicDefense])=>
 Object.freeze({rune,physick,stats:Object.freeze(stats),hp,fp,stamina,maxLoad,
  equippedWeight:0.8,physicalDefense,magicDefense,independentSourceReads:2})));
export function exactV117MixedTalismanRuneTear(stats,loadout,{
 origin='Wretch',runeActive=false,physickActive=false
}={}){
 if(!Array.isArray(stats)||stats.length!==8||stats.some(x=>!Number.isInteger(x)||x<1||x>99)||
  typeof runeActive!=='boolean'||typeof physickActive!=='boolean')
  throw new RangeError('Eight original integer attributes and boolean activation states required');
 const x=validateBuildLoadout(loadout);
 if(origin!=='Wretch'||stats.some(x=>x!==10)||
  x.greatRune!=="Godrick's Great Rune"||
  x.crystalTears.filter(Boolean).length!==1||
  x.crystalTears.filter(Boolean)[0]!=='Intelligence-knot Crystal Tear'||
  x.talismans.filter(Boolean).length!==1||x.talismans.filter(Boolean)[0]!=='Starscourge Heirloom'||
  x.weaponSlots.some(v=>v.id)||x.armorSlots.some(v=>v.name)||x.spells.some(Boolean))
  return{status:'MIXED_BUILD_CONTEXT_UNOBSERVED',final:null,source:null,
   note:'Only naked Wretch10, one Starscourge, selected Godrick and one INT-knot were twice observed.'};
 const tal=DATA['talisman:Starscourge Heirloom'];
 const rune=DATA["rune:Godrick's Great Rune"];
 const tear=DATA['physick:Intelligence-knot Crystal Tear'];
 if(!tal||!rune||!tear||![tal,rune,tear].every(o=>o.delta?.length===8))
  throw Error('Independent single-item stat delta source missing');
 const result=stats.map((v,i)=>v+tal.delta[i]+(runeActive?rune.delta[i]:0)+
  (physickActive?tear.delta[i]:0));
 const reference=V117_MIXED_THREE_CATEGORY_STATES.find(x=>x.rune===runeActive&&x.physick===physickActive);
 if(!reference||result.some((v,i)=>v!==reference.stats[i]))
  throw Error('Independent item delta composition is numerically different from same-input two-Chrome public v1.17 result');
 return{status:'EXACT_V117_MIXED_THREE_CATEGORY_STATS_MATCH',final:result,
  source:reference,independentFinalStats:8,
  note:'Four directly observed real switch states; eight attributes independently derived from three isolated equipment effects. HP/FP/Stamina/load/defenses are source readouts only, not independent full-build computations.'};
}
