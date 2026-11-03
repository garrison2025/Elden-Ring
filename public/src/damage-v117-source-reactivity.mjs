/**
 * Three finite public Tarnished.dev v1.17 SITE-DISPLAY experiments.
 * Data are directly recorded public WEBSITE hit outputs, not game-client goldens.
 *
 * Baseline: archived two-Chrome 41379244818 (four actions, Physical100; exact
 * per-type Slash/negation fields were NOT included in the archived four-move
 * observation, so default100 / negation0 are not claimed to have been directly
 * independently read in that baseline capture).
 *
 * New: two fresh FIRST-result Chrome profiles with enemy VS Slash150 41553272189.
 * New: two fresh FIRST-result Chrome profiles with enemy Slash Dmg Negation raw
 * 0.500, effective VS Slash100 41555430297. The public source normalizes typed
 * 0.5 to 0.500; units (percent / fraction) have NOT been independently proven.
 */
import {V117_FOUR_UCHI_ACTIONS} from './v117-four-uchi-real-moves.mjs';
import {V117_FRESH_SLASH150_SOURCE} from './v117-fresh-slash150-site-goldens.mjs';
const repo='https://github.com/garrison2025/Elden-Ring/actions/runs/';
const fail=m=>{throw Error('Archived source reactivity evidence invalid: '+m)};
export const V117_SLASH_NEGATION_RAW05_SOURCE=Object.freeze({
 sourceWorkflow:41555430297,
 sourceVersion:'v1.17',
 independentChromeProfiles:2,
 sourceFreshFirstRender:true,
 inputId:'Slash Dmg Negation',typedValue:0.5,renderedInput:'0.500',
 sourceInputUnitsConfirmed:false,
 sourceGenericPhysicalDefense:100,
 sourceVsSlashDefense:100,
 displayedSiteHits:Object.freeze([294,298,389,526]),
 currentGameClientVerified:false,
 paidAPIUsed:false,
 siteCalculationInputReactivenessConfirmed:false,
 rightsClearanceConfirmed:false
});
export function getV117SourceDamageReactivityEvidence(){
 const baseline=V117_FOUR_UCHI_ACTIONS.map(x=>x.site);
 const slash150=V117_FRESH_SLASH150_SOURCE.fourMoves.map(x=>x.displayedHit);
 const neg=V117_SLASH_NEGATION_RAW05_SOURCE.displayedSiteHits;
 if(baseline.length!==4||slash150.length!==4||neg.length!==4||
  [baseline,slash150,neg].some(xs=>xs.some(n=>!Number.isSafeInteger(n)||n<0||n>10000))||
  V117_FRESH_SLASH150_SOURCE.independentChromeProfiles!==2||
  V117_FRESH_SLASH150_SOURCE.sourceWorkflow!==41553272189||
  V117_FRESH_SLASH150_SOURCE.enemyPhysicalDefense!==100||
  V117_FRESH_SLASH150_SOURCE.enemySlashDefense!==150||
  V117_FRESH_SLASH150_SOURCE.enemySlashNegation!==0||
  V117_SLASH_NEGATION_RAW05_SOURCE.independentChromeProfiles!==2||
  V117_SLASH_NEGATION_RAW05_SOURCE.sourceGenericPhysicalDefense!==100||
  V117_SLASH_NEGATION_RAW05_SOURCE.sourceVsSlashDefense!==100||
  V117_SLASH_NEGATION_RAW05_SOURCE.renderedInput!=='0.500'||
  V117_SLASH_NEGATION_RAW05_SOURCE.sourceInputUnitsConfirmed!==false)
  fail('Source source-site scope, numeric results, workflow or raw UI units not verified.');
 const rows=[
  {id:'archived-baseline',label:'Archived original table',input:'Physical 100; type-specific baseline defaults not fully captured in this older source run',
   values:baseline,sourceWorkflow:41379244818,
   twoIndependentChromeProfiles:true,strictPerTypeSourceInputsRecorded:false,
   rawNegationUnitsConfirmed:false},
  {id:'slash150',label:'Fresh enemy Slash defense edit',input:'Physical 100; VS Slash 150; Slash Negation 0',
   values:slash150,sourceWorkflow:V117_FRESH_SLASH150_SOURCE.sourceWorkflow,
   twoIndependentChromeProfiles:true,strictPerTypeSourceInputsRecorded:true,
   rawNegationUnitsConfirmed:false},
  {id:'negation-raw05',label:'Fresh enemy Slash negation edit',input:'Physical 100; VS Slash 100; Slash Dmg Negation raw 0.500 (units unverified)',
   values:neg,sourceWorkflow:V117_SLASH_NEGATION_RAW05_SOURCE.sourceWorkflow,
   twoIndependentChromeProfiles:true,strictPerTypeSourceInputsRecorded:true,
   rawNegationUnitsConfirmed:false}
 ];
 const results=rows.map(x=>({
  ...x,
  sourceUrl:repo+x.sourceWorkflow,
  displayedHitDeltasFromArchived:x.values.map((n,i)=>n-baseline[i]),
  allFourDisplayNumbersSameAsArchived:x.values.every((n,i)=>n===baseline[i])
 }));
 return {
  source:'Tarnished.dev public v1.17 site outputs only',
  weapon:'Wretch STR15 DEX20; Standard Uchigatana +25; four one-handed moves',
  rows:results,
  observedSourceWebsiteOutputsUnchangedAcrossTheseCases:results.every(x=>x.allFourDisplayNumbersSameAsArchived),
  exactMatchingSiteBaselineInputConditionsProven:false,
  siteInputToOutputCausalityTestPassed:false,
  sourceRawNegationUnitsVerified:false,
  websiteBugDiagnosed:false,
  sourceFormulaParityEstablished:false,
  gameClientDamageVerified:false,
  gameClientRegulation1173Verified:false,
  publicationApproved:false,
  caveat:'All three SOURCE WEBSITE display tables show 294/298/389/526. The older four-move baseline did not independently record every type-specific enemy input. The new Slash150 and raw-negation0.500 samples separately verified their inputs BEFORE first result rendering. Equal displayed website values alone do not prove the website ignores parameters or that real game damage stays unchanged. Do not infer 0.500 means 50%. No gameplay parity, enemy database, or SEO release approval.'
 };
}
