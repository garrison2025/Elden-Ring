import {exactV117ActivationState} from './v117-build-activation-reference.mjs';
/** HISTORICAL INVALIDATED v1.17 Rune+Physick interpretation.
 * Earlier claimed selection bonuses while two Activate boxes were OFF.
 * New independent interactive browser runs 41376804251 establish OFF/OFF
 * baseline 10x8, and ON/ON = [15,15,15,15,15,25,15,15].
 * The original fixture is preserved ONLY as superseded provenance.
 */
import {validateBuildLoadout} from './build-loadout.mjs';
import {V117_ISOLATED_SELECTED_EFFECTS} from './v117-isolated-effect-goldens.mjs';
const REFERENCE=Object.freeze([15,15,15,15,15,25,15,15]);
export const V117_RUNE_PHYSICK_SELECTED_SCENE=Object.freeze({
 origin:'Wretch',baseline:Object.freeze(Array(8).fill(10)),
 rune:"Godrick's Great Rune",tear:'Intelligence-knot Crystal Tear',
 actualSiteFinal:REFERENCE,activationControls:Object.freeze({rune:false,physick:false}),
 sourceRun:41368151680,
 scope:'SUPERSEDED: old OFF/OFF 15/25 output contradicts actual two-Chrome ON/OFF transitions; not acceptance evidence'
});
/** Explicit arithmetic preview for a user-selected rune and single tear.
 * This is NOT an independently observed source result except for the
 * single frozen Wretch10 case in exactV117RunePhysickSelectedAttributes.
 * Selection is not activation: both reference Activate boxes were OFF.
 */
export function previewSelectedRunePhysickArithmetic(stats,loadout,{
 origin='Wretch',activatedRune=false,activatedPhysick=false
}={}){
 if(!Array.isArray(stats)||stats.length!==8||stats.some(v=>!Number.isInteger(v)||v<1||v>99))
  throw new RangeError('Expected eight integer character attributes 1–99');
 if(typeof origin!=='string'||!origin.trim()||
  typeof activatedRune!=='boolean'||typeof activatedPhysick!=='boolean')
  throw new RangeError('Invalid origin or boolean activation state');
 const state=validateBuildLoadout(loadout),tears=state.crystalTears.filter(Boolean);
 if(state.greatRune!==V117_RUNE_PHYSICK_SELECTED_SCENE.rune||
   tears.length!==1||tears[0]!==V117_RUNE_PHYSICK_SELECTED_SCENE.tear)
  return {status:'UNKNOWN_RUNE_PHYSICK_EFFECT',final:null,
   warning:'Only the directly observed Godrick Rune and INT-knot Tear selection are source-backed.'};
 if(state.weaponSlots.some(x=>x.id)||state.armorSlots.some(x=>x.name)||
  state.talismans.some(Boolean)||state.spells.some(Boolean))
  return {status:'ADDITIONAL_EQUIPMENT_UNMODELED',final:null,
   warning:'Any additional equipped effect invalidates the reference state.'};
 const actual=exactV117ActivationState(stats,state,{origin,runeActive:activatedRune,physickActive:activatedPhysick});
 if(actual.status==='EXACT_V117_ACTIVATION_STATE_MATCH')
  return{status:actual.status,final:actual.final,
   bonuses:actual.final.map((v,i)=>v-stats[i]),actualReference:actual.scene,warning:actual.note};
 if(!activatedRune&&!activatedPhysick)
  return{status:'DEACTIVATED_NO_EFFECT_PREVIEW',final:[...stats],
   bonuses:Array(8).fill(0),actualReference:null,
   warning:'No effect activated: selection alone does not grant +5 or +10; other origins were not externally checked.'};
 return{status:'ACTIVE_EFFECT_UNVERIFIED',final:null,actualReference:null,
  warning:'Activated non-Wretch10 Runic/Physick stacking lacks identical input Tarnished v1.17 evidence.'};
}

export function exactV117RunePhysickSelectedAttributes(stats,loadout,{origin='Wretch'}={}){
 if(!Array.isArray(stats)||stats.length!==8||stats.some(v=>!Number.isInteger(v)||v<1||v>99))
  throw new RangeError('Expected eight integer character attributes 1–99');
 const state=validateBuildLoadout(loadout);
 const emptyElsewhere=state.weaponSlots.every(x=>!x.id)&&
  state.armorSlots.every(x=>!x.name)&&state.spells.every(x=>!x)&&
  state.talismans.every(x=>!x);
 const tears=state.crystalTears.filter(Boolean);
 if(origin!=='Wretch'||stats.some(n=>n!==10)||!emptyElsewhere||
  state.greatRune!==V117_RUNE_PHYSICK_SELECTED_SCENE.rune||
  tears.length!==1||tears[0]!==V117_RUNE_PHYSICK_SELECTED_SCENE.tear)
  return {status:'NOT_OBSERVED',final:null,reference:null,
   warning:'Only one exact no-other-gear Wretch10 selected Rune + tear scenario has reference evidence.'};
 return{status:'HISTORICAL_OFF_TOGGLE_CAPTURE_SUPERSEDED',final:null,
  reference:V117_RUNE_PHYSICK_SELECTED_SCENE,
  warning:'Prior OFF/OFF +5/+10 claim refuted by newer actual activation-click evidence. Use explicit exactV117ActivationState instead.'};
}
