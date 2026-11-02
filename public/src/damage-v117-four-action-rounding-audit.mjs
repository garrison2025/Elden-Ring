/**
 * Reproducible evidence-scoped AR -> single-hit damage arithmetic, using
 * four PRE-EXISTING twice-read public Tarnished.dev v1.17 observations.
 *
 * This is NOT a new live browser observation; the current game's damage or
 * enemy settings are not authenticated. In particular the source displayed
 * unchanged hit values while its Physical Defense readout changed 100->150.
 */
import {DAMAGE_TYPES,ENEMY_TYPES,calculateManualDamage,defenseMultiplier}
 from './damage-reference-model.mjs';
import {V117_FOUR_UCHI_ACTIONS,V117_FOUR_ACTIONS_SCENE}
 from './v117-four-uchi-real-moves.mjs';
const fail=message=>{throw new RangeError(message)};
const num=(n)=>Math.round(n*1e6)/1e6;
const attack=(physical)=>Object.fromEntries(
 DAMAGE_TYPES.map(x=>[x,x==='physical'?physical:0]));
const enemy=(flat)=>Object.fromEntries(
 ENEMY_TYPES.map(x=>[x,{defense:flat,negation:0}]));
const stableScene=Object.freeze({
 origin:V117_FOUR_ACTIONS_SCENE.origin,
 weapon:V117_FOUR_ACTIONS_SCENE.weapon,
 affinity:V117_FOUR_ACTIONS_SCENE.affinity,
 upgrade:V117_FOUR_ACTIONS_SCENE.upgrade,
 str:V117_FOUR_ACTIONS_SCENE.strength,
 dex:V117_FOUR_ACTIONS_SCENE.dexterity,
 ar:V117_FOUR_ACTIONS_SCENE.ar,
 target:V117_FOUR_ACTIONS_SCENE.target,
 ng:V117_FOUR_ACTIONS_SCENE.ng,
 sourceWorkflow:V117_FOUR_ACTIONS_SCENE.sourceWorkflow
});

/**
 * Reconstruct fixed Wretch STR15/DEX20 Standard Uchigatana+25, no buffs,
 * five-channel physical-only AR376 and the four individually observed MVs.
 * The optional 100/150 argument names the site's DISPLAYED defense field.
 * It does not imply that field actually controls the observed hit table.
 */
export function auditV117FourActionRounding({displayedPhysicalDefense=100}={}){
 if(!Number.isInteger(displayedPhysicalDefense)||
  !V117_FOUR_ACTIONS_SCENE.physicalDefenseReadouts.includes(displayedPhysicalDefense))
  fail('Only the independently recorded displayed defense readouts 100 and 150 can be inspected.');
 if(V117_FOUR_ACTIONS_SCENE.distinctBrowserSessions!==2||
  !V117_FOUR_ACTIONS_SCENE.actualAttackOutputsIdenticalDespiteDefenseChange||
  V117_FOUR_UCHI_ACTIONS.length!==4)
  fail('Frozen reference metadata no longer satisfies the published four-action evidence gate.');
 const rows=V117_FOUR_UCHI_ACTIONS.map(spec=>{
  const manual=calculateManualDamage({
   attack:attack(stableScene.ar),
   physicalType:'physical',
   enemy:enemy(displayedPhysicalDefense),
   motionValue:spec.mv,
   damageMultiplier:1,
   afterNegationMultiplier:1,
   attacksPerSecond:1
  });
  const continuousHit=manual.damagePerHit;
  const continuousDisplayed=Math.round(continuousHit);
  const attackBeforeDefense=stableScene.ar*spec.mv/100;
  const integerMotionAttack=Math.round(attackBeforeDefense);
  const stagedContinuous=integerMotionAttack*
   defenseMultiplier(integerMotionAttack,displayedPhysicalDefense);
  const stagedDisplayed=Math.round(stagedContinuous);
  return {
   action:spec.name,motionValue:spec.mv,
   publishedSiteHit:spec.site,
   attackBeforeDefense:num(attackBeforeDefense),
   stagedIntegerAttack:integerMotionAttack,
   manualModelHit:continuousHit,
   manualModelDisplayedInteger:continuousDisplayed,
   manualDeltaVsSite:continuousDisplayed-spec.site,
   stagedModelHit:num(stagedContinuous),
   stagedModelDisplayedInteger:stagedDisplayed,
   stagedDeltaVsSite:stagedDisplayed-spec.site,
   siteReadoutChangedOutput:false
  };
 });
 return {
  status:displayedPhysicalDefense===100?
   'FOUR_ACTIONS_NUMERIC_SITE_DISPLAY_MATCH_AT_RECORDED_100':
   'DISPLAYED_150_INPUT_MAPPING_UNRESOLVED',
  scene:{...stableScene},
  displayedPhysicalDefense,
  sourceOutputsReadIdenticallyAt100And150:true,
  rows,
  continuousRoundedMatches:rows.filter(r=>r.manualDeltaVsSite===0).length,
  stagedRoundedMatches:rows.filter(r=>r.stagedDeltaVsSite===0).length,
  numberOfRecordedActions:rows.length,
  independentlyObservedLiveThisRun:false,
  sameInputGameClientVerified:false,
  externalDefenseControlSemanticsVerified:false,
  independentFrameDpsVerified:false,
  publicationApproved:false,
  evidenceLink:'https://github.com/garrison2025/Elden-Ring/actions/runs/'+stableScene.sourceWorkflow,
  note:displayedPhysicalDefense===100?
   'Fixed public v1.17 table scene only: integer motion-stage rounding reproduces all four recorded displayed hit numbers, but the unrounded manual formula does not reproduce the R1 2 row after integer display rounding. This alone does NOT prove the game engine or target-defense model uses that rounding sequence. Enemy Default identity, frames, statuses and DPS are unresolved.':
   'At the source website displayed defense readout 150, the observed public table STILL displayed the four original 294/298/389/526 hits. Both local models here deliberately treat 150 as actual defense for a SENSITIVITY EXPERIMENT, which changes predicted hits. This is evidence that the public UI readout cannot yet be treated as a verified target-defense input mapping. These differences are NOT a proven game-client algorithm failure or same-input damage parity test.'
 };
}
