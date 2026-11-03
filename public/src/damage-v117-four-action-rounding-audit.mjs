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
import {V117_FRESH_SLASH150_SOURCE} from './v117-fresh-slash150-site-goldens.mjs';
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
 * modelSlashDefense: LOCAL explicit SLASH channel. At generic Physical 100,
 * source Slash150 has a NEW double-read first-result observation (41553272189).
 * Generic Physical 150 PLUS Slash150 is still unobserved; no site comparison.
 */
export function auditV117FourActionRounding({
 displayedPhysicalDefense=100,modelSlashDefense=100
}={}){
 if(!Number.isInteger(displayedPhysicalDefense)||
  !V117_FOUR_ACTIONS_SCENE.physicalDefenseReadouts.includes(displayedPhysicalDefense))
  fail('Only the two previously observed GENERIC Physical Defense readouts 100 and 150 are supported.');
 if(!Number.isInteger(modelSlashDefense)||![100,150].includes(modelSlashDefense))
  fail('Slash defense comparison only covers public-source 100/150 options.');
 if(V117_FOUR_ACTIONS_SCENE.distinctBrowserSessions!==2||
  !V117_FOUR_ACTIONS_SCENE.actualAttackOutputsIdenticalDespiteDefenseChange||
  V117_FOUR_UCHI_ACTIONS.length!==4||
  V117_UCHI_R1_1_REFERENCE.physicalType!=='slash'||
  V117_UCHI_R1_1_REFERENCE.physicalDefense!==150||
  V117_UCHI_R1_1_REFERENCE.slashDefense!==100||
  V117_UCHI_R1_1_REFERENCE.siteHitDamage!==294)
  fail('The four-action or independent single-R1 provenance no longer matches the archived input evidence.');
 const slash150SourceValid=V117_FRESH_SLASH150_SOURCE.independentChromeProfiles===2&&
  V117_FRESH_SLASH150_SOURCE.freshFirstTable===true&&
  V117_FRESH_SLASH150_SOURCE.enemyPhysicalDefense===100&&
  V117_FRESH_SLASH150_SOURCE.enemySlashDefense===150&&
  V117_FRESH_SLASH150_SOURCE.enemySlashNegation===0&&
  V117_FRESH_SLASH150_SOURCE.fourMoves.length===V117_FOUR_UCHI_ACTIONS.length&&
  V117_FRESH_SLASH150_SOURCE.fourMoves.every((x,i)=>x.name===V117_FOUR_UCHI_ACTIONS[i].name);
 if(!slash150SourceValid)fail('Independent fresh source Slash150 evidence metadata is incomplete or mismatched.');
 const hasFreshSlash150=modelSlashDefense===150&&displayedPhysicalDefense===100;
 const sourceComparable=modelSlashDefense===100||hasFreshSlash150;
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
  const displayed=sourceComparable?(hasFreshSlash150?
   V117_FRESH_SLASH150_SOURCE.fourMoves.find(x=>x.name===spec.name).displayedHit:spec.site):null;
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
   manualDeltaVsSite:sourceComparable?continuousDisplayed-displayed:null,
   stagedModelHit:round6(stageRaw),
   stagedModelDisplayedInteger:stagedDisplayed,
   stagedDeltaVsSite:sourceComparable?stagedDisplayed-displayed:null
  };
 });
 return{
  status:hasFreshSlash150?
   'FOUR_NEW_SOURCE_SLASH150_FIRST_TABLE_HITS__LOCAL_MODEL_DIVERGES':
   modelSlashDefense===100?
   'FOUR_ARCHIVED_SOURCE_DISPLAY_MATCHES_UNDER_SLASH_100__CAUSALITY_UNPROVEN':
   'GENERIC_PHYSICAL150_PLUS_SLASH150__NO_SAME_INPUT_SITE_DATA',
  scene:{...sourceScene},
  displayedPhysicalDefense,
  modelSlashDefense,
  effectiveDefenseChannel:'slash',
  effectiveDefenseValue:modelSlashDefense,
  sourceOutputsReadIdenticallyAtGenericPhysical100And150:true,
  sourceComparable,
  hasFreshSlash150SiteObservation:hasFreshSlash150,
  sourceWorkflowUsed:hasFreshSlash150?V117_FRESH_SLASH150_SOURCE.sourceWorkflow:sourceScene.sourceWorkflow,
  siteTableFromFreshBrowserFirstRender:hasFreshSlash150,
  sourceWebsiteAppliesEnemySlashDefenseCausallyVerified:false,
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
  evidenceLink:'https://github.com/garrison2025/Elden-Ring/actions/runs/'+
   (hasFreshSlash150?V117_FRESH_SLASH150_SOURCE.sourceWorkflow:sourceScene.sourceWorkflow),
  separateR1EvidenceLink:'https://github.com/garrison2025/Elden-Ring/actions/runs/'+sourceScene.singleR1IndependentSourceRun,
  note:hasFreshSlash150?
   'NEW TWICE-OBSERVED SOURCE WEBSITE BEHAVIOR: in two completely fresh Chrome profiles, Enemy Def/Neg VS Slash was set to 150, generic Physical remained 100 and Slash negation was 0 BEFORE the FIRST Show Table action. The public v1.17 site nevertheless displayed 294/298/389/526, exactly its previously recorded Slash100 outputs. Our local 150-defense community formula predicts different results; this is a reproducible WEBSITE-DISPLAY discrepancy, NOT evidence of actual in-game damage or a verified defect in either game calculation. Site control reactivity, private formula and current Regulation remain unverified.':
   modelSlashDefense===100?
   'Archived public v1.17 hit values 294/298/389/526 under Slash100. Generic Physical input 100 or 150 changes do not alter the local Slash100 model. Continuous stage matches 3/4 and integer-motion stage 4/4. This is bounded source UI display comparison only, not game-client damage or universal rounding certification.':
   'NO SAME-INPUT SOURCE: Generic Physical 150 together with VS Slash150 has NOT been directly observed in a fresh browser table. The real new Slash150 source sample had generic Physical100. Local outputs are hypothetical; site hit numbers and match/mismatch conclusions remain withheld.'
 };
}
