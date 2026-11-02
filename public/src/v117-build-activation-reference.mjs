/** Actual live Tarnished.dev v1.17 activation-state parity, not mere selection.
 * Two separate real Chrome jobs 125058714600 and 125058714575, workflow
 * https://github.com/garrison2025/Elden-Ring/actions/runs/41376804251
 * All four states were observed in each browser. Rune/Physick are explicitly
 * switched ON/OFF, no other equipment; only naked Wretch10 is certified.
 */
import {validateBuildLoadout} from './build-loadout.mjs';
const BASE=[10,10,10,10,10,10,10,10];
const STATES=[
 {rune:false,physick:false,stats:[10,10,10,10,10,10,10,10],hp:414,fp:78,stamina:96,maxLoad:48.2,physicalDefense:75,magicDefense:91},
 {rune:false,physick:true,stats:[10,10,10,10,10,20,10,10],hp:414,fp:78,stamina:96,maxLoad:48.2,physicalDefense:79,magicDefense:115},
 {rune:true,physick:false,stats:[15,15,15,15,15,15,15,15],hp:522,fp:95,stamina:105,maxLoad:56.1,physicalDefense:92,magicDefense:117},
 {rune:true,physick:true,stats:[15,15,15,15,15,25,15,15],hp:522,fp:95,stamina:105,maxLoad:56.1,physicalDefense:96,magicDefense:135}
];
export const V117_FOUR_ACTIVATION_SITE_STATES=Object.freeze(STATES.map(x=>Object.freeze({
 ...x,stats:Object.freeze([...x.stats]),observedChromeSessions:2
})));
export function exactV117ActivationState(stats,loadout,{origin='Wretch',runeActive=false,physickActive=false}={}){
 if(!Array.isArray(stats)||stats.length!==8||stats.some(x=>!Number.isInteger(x)||x<1||x>99)||
  typeof runeActive!=='boolean'||typeof physickActive!=='boolean')
  throw new RangeError('Provide eight valid integer base stats and explicit boolean activation switches.');
 const s=validateBuildLoadout(loadout);
 const chosenTears=s.crystalTears.filter(Boolean);
 if(origin!=='Wretch'||stats.some((v,i)=>v!==BASE[i])||
  s.greatRune!=="Godrick's Great Rune"||
  chosenTears.length!==1||chosenTears[0]!=='Intelligence-knot Crystal Tear'||
  s.weaponSlots.some(x=>x.id)||s.armorSlots.some(x=>x.name)||
  s.talismans.some(Boolean)||s.spells.some(Boolean))
  return{status:'ACTIVATION_SCENE_NOT_IDENTICAL',scene:null,
   note:'Only an otherwise empty Wretch10 with the exact rune and one INT-knot tear was independently observed twice.'};
 const scene=V117_FOUR_ACTIVATION_SITE_STATES.find(x=>x.rune===runeActive&&x.physick===physickActive);
 const derived=BASE.map((n,i)=>n+(runeActive?5:0)+(physickActive&&i===5?10:0));
 if(!scene||derived.some((n,i)=>n!==scene.stats[i]))
  throw Error('Public v1.17 activation output contradicts independently derived +5 and +10 item effects');
 return{status:'EXACT_V117_ACTIVATION_STATE_MATCH',scene,final:derived,
  note:'Direct same-input PUBLIC v1.17 UI values from 2 distinct real Chromium sessions. Reference-site activation states only; no in-game Rune Arc duration, other origin, arbitrary gear, buffs or conditional stacking certified.'};
}
