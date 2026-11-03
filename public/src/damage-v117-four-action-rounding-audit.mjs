/**
 * Reuse ONLY archived twice-read Tarnished.dev v1.17 four-action output rows.
 *
 * FIX 2026-11-03: the UI's generic Physical Defense readout is NOT necessarily
 * the defense channel used by a slashing katana attack. Independent earlier
 * source R1 captured Physical 150, Slash 100, R1 hit 294; source code:
 * v117-damage-uchi-first-r1.mjs, workflow 41376804251.
 *
 * The four-action workflow 41379244818 changed the Physical field 100->150;
 * it did NOT establish a change to Slash defense. All four site hits stayed
 * the same. We can numerically explain this by selecting slash defense 100,
 * but this is NOT causal proof of the source website or current game client.
 */
import {DAMAGE_TYPES,ENEMY_TYPES,calculateManualDamage,defenseMultiplier}
 from './damage-reference-model.mjs';
import {V117_FOUR_UCHI_ACTIONS,V117_FOUR_ACTIONS_SCENE}
 from './v117-four-uchi-real-moves.mjs';
import {V117_UCHI_R1_1_REFERENCE} from './v117-damage-uchi-first-r1.mjs';
const fail=message=>{throw new RangeError(message)};
const round6=n=>Math.round(n*1e6)/1e6;
const attack=physical=>Object.fromEntries(
 DAMAGE_TYPES.map(x=>[x,x==='physical'?physical:0]));
const target=(genericPhysicalDefense,slashDefense)=>Object.fromEntries(
 ENEMY_TYPES.map(x=>[x,{defense:x==='physical'?genericPhysicalDefense:
  x==='slash'?slashDefense:100,negation:0}]));
const sourceScene=Object.freeze({
 origin:V117_FOUR_ACTIONS_SCENE.origin,
 weapon:V117_FOUR_ACTIONS_SCENE.weapon,
 affinity:V117_FOUR_ACTIONS_SCENE.affinity,
 upgrade:V117_FOUR_ACTIONS_SCENE.upgrade,
 str:V117_FOUR_ACTIONS_SCENE.strength,
 dex:V117_FOUR_ACTIONS_SCENE.dexterity,
 ar:V117_FOUR_ACTIONS_SCENE.ar,
 attackPhysicalType:'slash',
 target:V117_FOUR_ACTIONS_SCENE.target,
 ng:V117_FOUR_ACTIONS_SCENE.ng,
 sourceWorkflow:V117_FOUR_ACTIONS_SCENE.sourceWorkflow,
 singleR1IndependentSourceRun:V117_UCHI_R1_1_REFERENCE.sourceRun
});
/**
 * displayedPhysicalDefense: the source UI's GENERIC physical field, observed
 * at 100 and 150. This field may be irrelevant for actual slash attacks.
 *
 * modelSlashDefense: LOCAL explicit effective SLASH channel. Only 100 has
 * source-relevant baseline; 150 is UNOBSERVED sensitivity, never a golden.
 */
export function auditV117FourActionRounding({
 displayedPhysicalDefense=100,modelSlashDefense=100
}={}){
 if(!Number.isInteger(displayedPhysicalDefense)||
  !V117_FOUR_ACTIONS_SCENE.physicalDefenseReadouts.includes(displayedPhysicalDefense))
  fail('Only the two previously observed GENERIC Physical Defense readouts 100 and 150 are supported.');
 if(!Number.isInteger(modelSlashDefense)||![100,150].includes(modelSlashDefense))
  fail('The Slash defense model accepts recorded-baseline 100 or clearly hypothetical 150 only.');
 if(V117_FOUR_ACTIONS_SCENE.distinctBrowserSessions!==2||
  !V117_FOUR_ACTIONS_SCENE.actualAttackOutputsIdenticalDespiteDefenseChange||
  V117_FOUR_UCHI_ACTIONS.length!==4||
  V117_UCHI_R1_1_REFERENCE.physicalType!=='slash'||
  V117_UCHI_R1_1_REFERENCE.physicalDefense!==150||
  V117_UCHI_R1_1_REFERENCE.slashDefense!==100||
  V117_UCHI_R1_1_REFERENCE.siteHitDamage!==294)
  fail('The four-action or independent single-R1 provenance no longer matches the archived input evidence.');
 const sourceComparable=modelSlashDefense===100;
 const rows=V117_FOUR_UCHI_ACTIONS.map(spec=>{
  const manual=calculateManualDamage({
   attack:attack(sourceScene.ar),
   physicalType:'slash',
   enemy:target(displayedPhysicalDefense,modelSlashDefense),
   motionValue:spec.mv,
   damageMultiplier:1,afterNegationMultiplier:1,attacksPerSecond:1
  });
  const effectiveChannel=manual.perType[0].defenseType;
  if(effectiveChannel!=='slash'||manual.perType[0].enemyDefense!==modelSlashDefense)
   fail('Physical attack must resolve the explicitly selected Slash defense, not generic Physical.');
  const continuousHit=manual.damagePerHit;
  const attackBeforeDefense=sourceScene.ar*spec.mv/100;
  const integerMotionAttack=Math.round(attackBeforeDefense);
  const stageRaw=integerMotionAttack*
   defenseMultiplier(integerMotionAttack,modelSlashDefense);
  const displayed=sourceComparable?spec.site:null;
  const continuousDisplayed=Math.round(continuousHit);
  const stagedDisplayed=Math.round(stageRaw);
  return{
   action:spec.name,motionValue:spec.mv,
   publishedSiteHit:displayed,
   archivedBaselineSiteHit:spec.site,
   attackBeforeDefense:round6(attackBeforeDefense),
   stagedIntegerAttack:integerMotionAttack,
   activeDefenseChannel:effectiveChannel,
   activeDefense:modelSlashDefense,
   displayedGenericPhysicalDefense:displayedPhysicalDefense,
   manualModelHit:continuousHit,
   manualModelDisplayedInteger:continuousDisplayed,
   manualDeltaVsSite:sourceComparable?continuousDisplayed-spec.site:null,
   stagedModelHit:round6(stageRaw),
   stagedModelDisplayedInteger:stagedDisplayed,
   stagedDeltaVsSite:sourceComparable?stagedDisplayed-spec.site:null
  };
 });
 return{
  status:sourceComparable?
   'FOUR_ARCHIVED_SOURCE_DISPLAY_MATCHES_UNDER_SLASH_100__CAUSALITY_UNPROVEN':
   'HYPOTHETICAL_SLASH_150__NO_MATCHING_SITE_OBSERVATION',
  scene:{...sourceScene},
  displayedPhysicalDefense,
  modelSlashDefense,
  effectiveDefenseChannel:'slash',
  effectiveDefenseValue:modelSlashDefense,
  sourceOutputsReadIdenticallyAtGenericPhysical100And150:true,
  sourceComparable,
  rows,
  continuousRoundedMatches:sourceComparable?
   rows.filter(x=>x.manualDeltaVsSite===0).length:null,
  stagedRoundedMatches:sourceComparable?
   rows.filter(x=>x.stagedDeltaVsSite===0).length:null,
  numberOfRecordedActions:V117_FOUR_UCHI_ACTIONS.length,
  independentlyObservedLiveThisRun:false,
  sameInputGameClientVerified:false,
  externalDefenseControlSemanticsVerified:false,
  allFourAttacksSlashTypeSiteVerified:false,
  independentFrameDpsVerified:false,
  publicationApproved:false,
  evidenceLink:'https://github.com/garrison2025/Elden-Ring/actions/runs/'+sourceScene.sourceWorkflow,
  separateR1EvidenceLink:'https://github.com/garrison2025/Elden-Ring/actions/runs/'+sourceScene.singleR1IndependentSourceRun,
  note:sourceComparable?
   'The archived public site displayed identical four hit values after its GENERIC Physical Defense field moved 100 to 150. The separate R1 source record actually shows Physical 150 AND Slash 100, with the R1 slash hit unchanged at 294. This local model explicitly routes slash-type damage to SLASH 100, which explains the unchanged four numbers numerically (continuous rounded 3/4, integer motion stage 4/4). It does NOT prove the source-site attack-type routing for ALL FOUR moves, that its inputs were reactive, a universal rounding order, or current game-client damage parity.':
   'HYPOTHETICAL ONLY: local SLASH defense 150 was NOT recorded as an exact public-site four-action observation. The archived 294/298/389/526 values belong to an earlier Slash-100 reference and are withheld from this comparison. Model damage at Slash 150 may change; no site numerical match/mismatch or current-game certification can be claimed.'
 };
}
