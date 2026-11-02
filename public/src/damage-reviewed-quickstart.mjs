/**
 * FINITE, source-observed Tarnished.dev v1.17 quick start.
 * Reuses the existing two-Chromium published-reference evidence; it does not
 * infer an enemy, hit animation frames, status buildup, or game-client parity.
 */
import {exactPublicUchigatanaDamage} from './tarnished-v117-scoped-reference-scenes.mjs';
import {V117_FOUR_UCHI_ACTIONS,V117_FOUR_ACTIONS_SCENE}
 from './v117-four-uchi-real-moves.mjs';
const fail=msg=>{throw new RangeError(msg)};
const PHYSICAL_AR_CHANNELS=Object.freeze(['physical','magic','fire','lightning','holy']);
export function makeObservedUchigatanaArQuickStart({str,dex}={}){
 if(!Number.isInteger(str)||!Number.isInteger(dex))
  fail('Select an exact integer STR / DEX source scene');
 const observed=exactPublicUchigatanaDamage({str,dex});
 if(observed.status!=='REFERENCE_UI_OBSERVED_TWICE'||!observed.reference)
  fail('No twice-observed source AR for this exact build');
 const attack=Object.fromEntries(PHYSICAL_AR_CHANNELS.map(x=>[x,x==='physical'?
  observed.reference.ar:0]));
 return{
  status:'REFERENCE_UI_OBSERVED_TWICE__AR_ONLY',referenceVersion:'Tarnished.dev public v1.17',
  weapon:'Uchigatana',affinity:'Standard',upgrade:25,origin:'Wretch',str,dex,
  attack,sourceDpsSingle:observed.reference.dpsSingle,
  sourceDpsPaired:observed.reference.dpsPaired,
  source:observed.source,
  caveat:'Only the five attack channels are copied to the manual damage calculator. Enemy defense/negation, special buffs, attack timing, status and all other inputs remain unchanged. The public-site DPS numbers are observations, not our calculated DPS or a current-regulation game client measurement.'
 };
}
export function makeObservedUchigatanaActionQuickStart({str,dex,actionIndex}={}){
 if(str!==V117_FOUR_ACTIONS_SCENE.strength||dex!==V117_FOUR_ACTIONS_SCENE.dexterity)
  fail('These four action source rows were observed only at STR 15 / DEX 20');
 if(!Number.isInteger(actionIndex)||actionIndex<0||actionIndex>=V117_FOUR_UCHI_ACTIONS.length)
  fail('Unknown verified reference action');
 const a=V117_FOUR_UCHI_ACTIONS[actionIndex];
 return{
  status:'SOURCED_MOTION__FOUR_ACTION_DAMAGE_SOURCE_MATCH',
  label:a.name,motionValue:a.mv,hits:1,
  hitMotionValues:[a.mv],hitBuildups:null,frames:null,
  sourceHitDamage:a.site,sourcePoise:a.sitePoise,
  sourceWorkflow:V117_FOUR_ACTIONS_SCENE.sourceWorkflow,
  caveat:'The source action and its specific v1.17 damage have a two-session reference match. Its motion % originates from independently documented Katana motion data. This imports ONLY the move name and MV; it does not set damage AR, target defense, buffs, animation frames or status buildup. The independent manual damage engine has not been proven to reproduce each source hit or real-game DPS.'
 };
}
