/** HISTORICAL / SUPERSEDED 2026-11-02 selected-only browser transcript.
 * An old reference session 41368151680 recorded displayed +5/+10 attributes
 * with both activate checkboxes OFF. New TWO independent fresh Chrome sessions
 * run 41376804251 ACTUALLY toggled those controls and showed OFF+OFF = baseline
 * 10x8, so that earlier scene is contradictory, not same-input certified.
 * Never publish the historic selected-only values as current v1.17 numeric parity.
 * Use exactV117ActivationState() instead.
 */
import {validateBuildLoadout} from './build-loadout.mjs';
import {V117_ISOLATED_SELECTED_EFFECTS} from './v117-isolated-effect-goldens.mjs';
const REFERENCE=Object.freeze([15,15,15,15,15,25,15,15]);
export const V117_RUNE_PHYSICK_SELECTED_SCENE=Object.freeze({
 origin:'Wretch',baseline:Object.freeze(Array(8).fill(10)),
 rune:"Godrick's Great Rune",tear:'Intelligence-knot Crystal Tear',
 actualSiteFinal:REFERENCE,activationControls:Object.freeze({rune:false,physick:false}),
 sourceRun:41368151680,
 supersededByActualActivationRun:41376804251,
 comparatorContradiction:true,
 scope:'Historical selected-only v1.17 capture, CONTRADICTED by later true OFF/OFF check: DO NOT certify as identical source input'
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
  throw new RangeError('Invalid character origin or explicit activation fields');
 const state=validateBuildLoadout(loadout);
 const tears=state.crystalTears.filter(Boolean);
 const runeKey=V117_RUNE_PHYSICK_SELECTED_SCENE.rune;
 const tearKey=V117_RUNE_PHYSICK_SELECTED_SCENE.tear;
 if(state.greatRune!==runeKey||tears.length!==1||tears[0]!==tearKey)
  return{status:'UNKNOWN_RUNE_PHYSICK_EFFECT',final:null,warning:'Only the source-measured specific rune and tear have independent isolated deltas.'};
 if(activatedRune||activatedPhysick)
  return{status:'ACTIVE_EFFECT_VERIFIED_ELSEWHERE',final:null,
   warning:'This obsolete selected-only function does not model activation. Use exactV117ActivationState with actual toggles and independently observed source results.'};
 const emptyElsewhere=state.weaponSlots.every(x=>!x.id)&&state.armorSlots.every(x=>!x.name)&&
  state.talismans.every(x=>!x)&&state.spells.every(x=>!x);
 if(!emptyElsewhere)
  return{status:'ADDITIONAL_EQUIPMENT_UNMODELED',final:null,
   warning:'Other equipment may change effective attributes; cannot independently compose arbitrary total Build.'};
 const rune=V117_ISOLATED_SELECTED_EFFECTS['rune:'+runeKey];
 const tear=V117_ISOLATED_SELECTED_EFFECTS['physick:'+tearKey];
 if(!rune||!tear||rune.delta?.length!==8||tear.delta?.length!==8||
  rune.delta.some(n=>!Number.isInteger(n))||tear.delta.some(n=>!Number.isInteger(n)))
  throw Error('Isolated public source values are unavailable or invalid.');
 const uncapped=stats.map((v,i)=>v+rune.delta[i]+tear.delta[i]);
 if(uncapped.some(v=>v>99||v<1))
  return{status:'STAT_CAP_RULE_UNVERIFIED',final:null,
   warning:'Stacked item selection crosses 99; cannot infer game effective-cap arithmetic from a source selector.'};
 const exact=origin==='Wretch'&&stats.every(v=>v===10);
 if(exact&&uncapped.some((v,i)=>v!==REFERENCE[i]))
  throw Error('Independent composition differs from twice-observed exact source input');
 return{status:exact?'HISTORICAL_SELECTION_CONTRADICTS_REAL_OFF_OFF':'SELECTED_ATTRIBUTE_ARITHMETIC_ONLY',
  final:exact?null:uncapped,bonuses:uncapped.map((v,i)=>v-stats[i]),
  actualReference:null,
  warning:exact?
   'Historical OFF/OFF selected-item display is contradicted by TWO fresh real v1.17 activation sessions. OFF/OFF is Wretch10 baseline, not +5/+10. No site-certified arithmetic from selection alone.':
   'Arithmetic sums isolated reference deltas for research ONLY. No same-input full-Build comparison or activation proof.'};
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
 const rune=V117_ISOLATED_SELECTED_EFFECTS['rune:'+state.greatRune];
 const tear=V117_ISOLATED_SELECTED_EFFECTS['physick:'+tears[0]];
 if(!rune||!tear||rune.delta?.length!==8||tear.delta?.length!==8)
  throw Error('Missing two independent isolated effect sources');
 const independentlyComposed=stats.map((n,i)=>n+rune.delta[i]+tear.delta[i]);
 if(independentlyComposed.some((n,i)=>n!==REFERENCE[i]))
  throw Error('Independently composed attribute changes disagree with two-browser public reference');
 return {status:'SUPERSEDED_BY_ACTUAL_SWITCH_STATE_PROOF',final:null,
  historicalComputation:independentlyComposed,reference:V117_RUNE_PHYSICK_SELECTED_SCENE,
  warning:'Older selected-only site screenshot is contradicted by run 41376804251, which actually clicked both controls twice: OFF/OFF = Wretch10. Use exactV117ActivationState, never label selected-but-unactivated +5/+10 as a verified output.'};
}
