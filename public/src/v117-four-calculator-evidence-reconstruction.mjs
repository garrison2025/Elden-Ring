/** Actual v1.17 external observations independently reassembled from separate
 * pinned direct per-item and combined-Build reference evidence. This is NOT
 * a complete reference optimizer score or a complete Damage DPS model.
 */
import {TARNISHED_V117_WIDE_ARMOR_GOLDENS} from './tarnished-v117-armor-wide.mjs';
import {V117_ARMOR_POISE_TOP10_CAPTURE} from './v117-armor-poise-top-ten-observed.mjs';
import {DIRECT_V117_CIRCLET_OF_LIGHT} from './tarnished-v117-dlc-circlet.mjs';
import {DIRECT_V117_GRAVEBIRD_BRACELETS} from './tarnished-v117-dlc-gravebird.mjs';
import {V117_ARMOR_POISE_REFERENCE,V117_UCHIGATANA_DAMAGE_ROWS,
 exactPublicUchigatanaDamage} from './tarnished-v117-scoped-reference-scenes.mjs';
import {V117_EXACT_TALISMAN_COMBOS} from './v117-talisman-combos-direct.mjs';
import {calculateV117BuildTalismanAttributeComposition} from './v117-build-talisman-composition.mjs';
import {exactV117RunePhysickSelectedAttributes} from './v117-rune-physick-selected-combo.mjs';
import {exactV117ActivationState} from './v117-build-activation-reference.mjs';
import {emptyBuildLoadout} from './build-loadout.mjs';
const fail=s=>{throw Error('v1.17 evidence reconstruction: '+s)};
const asPiece=(name,slot)=>{
 const supplemental=[DIRECT_V117_CIRCLET_OF_LIGHT,DIRECT_V117_GRAVEBIRD_BRACELETS];
 const list=[...TARNISHED_V117_WIDE_ARMOR_GOLDENS,...supplemental].filter(x=>x.name===name&&x.slot===slot);
 if(list.length!==1)fail('Nonunique or absent source item '+slot+' / '+name);
 return list[0];
};
const close=(a,b)=>Math.abs(a-b)<1e-8;
export function reconstructV117ArmorReferenceRows(){
 const slots=['Head','Chest','Arms','Legs'];
 const rows=V117_ARMOR_POISE_REFERENCE.ranked.map((site,i)=>{
  const parts=[site.head,site.chest,site.arms,site.legs].map((name,j)=>asPiece(name,slots[j]));
  const weight=Math.round(parts.reduce((a,x)=>a+x.weight,0)*1000)/1000;
  const poise=parts.reduce((a,x)=>a+x.poise,0);
  if(!close(weight,site.weight)||poise!==site.poise)
   fail('Independent four-item sum differs from reference visible row '+(i+1));
  if(!(weight<48.176*.7))
   fail('Reference armor row exceeds actual strict Wretch 10 medium roll cap '+(i+1));
  return {rank:i+1,siteWeight:site.weight,calculatedWeight:weight,
   sitePoise:site.poise,calculatedPoise:poise,
   evidence:'INDIVIDUAL_SITE_FIELDS_RECONSTRUCT_SITE_ROW',
   candidatePoolIdentical:false,siteRankingAlgorithmVerified:false,
   pieces:parts.map(x=>({name:x.name,slot:x.slot,weight:x.weight,poise:x.poise}))};
 });
 if(rows.length!==3||rows[0].sitePoise!==70||
   !(rows[1].siteWeight<rows[0].siteWeight))
  fail('Observed v1.17 order/tie-break changed or incomplete');
 return rows;
}
/** Whole visible table: only seven ranks have four independently sourced
 * individual fields. Never manufacture the three missing DLC item values.
 */
export function inspectV117ArmorTopTenSiteTable(){
 return V117_ARMOR_POISE_TOP10_CAPTURE.rows.map(site=>{
  const slots=['Head','Chest','Arms','Legs'];
  const names=[site.head,site.chest,site.arms,site.legs];
  const known=names.map((name,i)=>{
   const found=[...TARNISHED_V117_WIDE_ARMOR_GOLDENS,
    DIRECT_V117_CIRCLET_OF_LIGHT,DIRECT_V117_GRAVEBIRD_BRACELETS]
    .filter(x=>x.name===name&&x.slot===slots[i]);
   return found.length===1?found[0]:null;
  });
  if(known.some(x=>x===null))return {rank:site.rank,sitePoise:site.poise,
   siteWeight:site.weight,missingIndependentSourcePieces:names.filter((_,i)=>!known[i]),
   status:'SITE_ROW_OBSERVED_ONLY_NOT_INDEPENDENTLY_RECONSTRUCTED'};
  const sum=known.reduce((a,x)=>a+x.poise,0);
  const weight=Math.round(known.reduce((a,x)=>a+x.weight,0)*1000)/1000;
  if(sum!==site.poise||Math.abs(weight-site.weight)>1e-7)
   fail('One independently sourced reference Top10 armor row differs '+site.rank);
  return{rank:site.rank,sitePoise:site.poise,siteWeight:site.weight,
   calculatedPoise:sum,calculatedWeight:weight,
   status:'INDIVIDUAL_SITE_FIELDS_RECONSTRUCT_VISIBLE_RANK_ROW',
   rankingAlgorithmVerified:false};
 });
}
export function reconstructV117BuildTalismanCombos(){
 const baseline=Array(8).fill(10);
 const fields=['HP','FP','Stamina','Discovery'];
 return V117_EXACT_TALISMAN_COMBOS.map((site,i)=>{
  const calc=calculateV117BuildTalismanAttributeComposition(baseline,site.names);
  if(calc.status!=='REAL_TARNISHED_V117_ATTRIBUTES_MATCH'||
    !calc.reference?.matched||calc.final.some((x,j)=>x!==site.stats[j])||
    fields.some(key=>calc.computedVitals?.[key]!==site.vitals[key])||
    calc.computedVitals.maxEquipLoad!==site.maxEquipLoad||
    calc.computedVitals.weight!==site.weight||
    calc.computedVitals.damageNegation!==site.negation.physical)
   fail('Derived seven-value Build input mismatch '+i);
  return {case:i+1,selected:site.names,statsMatched:8,
   computedVitalsMatched:7,independentBrowserReads:site.sourceJobs.length,
   status:'SAME_INPUT_WRETCH10_8_STATS_7_VITALS_MATCH',
   unconstrainedBuildParity:false};
 });
}
export function reconstructV117RunePhysickSelection(){
 const loadout=emptyBuildLoadout();
 loadout.greatRune="Godrick's Great Rune";
 loadout.crystalTears[0]='Intelligence-knot Crystal Tear';
 const legacy=exactV117RunePhysickSelectedAttributes(Array(8).fill(10),loadout);
 if(legacy.status!=='SUPERSEDED_BY_ACTUAL_SWITCH_STATE_PROOF'||legacy.final!==null)
  fail('Older contradictory selected-only scene not quarantined');
 const states=[false,true].flatMap(runeActive=>[false,true].map(physickActive=>
  exactV117ActivationState(Array(8).fill(10),loadout,{runeActive,physickActive})));
 if(states.length!==4||states.some(x=>x.status!=='EXACT_V117_ACTIVATION_STATE_MATCH'))
  fail('Four actual switch states missing from source');
 return {status:'FOUR_ACTUAL_SWITCH_STATES_MATCH_V117',statsMatched:32,
  runeActuallyActivated:true,physickActuallyActivated:true,
  fourObservedStateCount:states.length,
  exactSourceSiteActivationProof:true,
  fullBuildEffectsVerified:false};
}
export function inspectV117DamageReferenceRows(){
 return V117_UCHIGATANA_DAMAGE_ROWS.map(site=>{
  const r=exactPublicUchigatanaDamage({str:site.str,dex:site.dex});
  if(r.status!=='REFERENCE_UI_OBSERVED_TWICE'||
    r.reference.ar!==site.ar||r.reference.dpsSingle!==site.dpsSingle||
    r.reference.dpsPaired!==site.dpsPaired)
   fail('Observed source Damage/AR row unexpectedly changed');
  return {str:site.str,dex:site.dex,siteAr:site.ar,siteSingleDps:site.dpsSingle,
   sitePairedDps:site.dpsPaired,
   status:'REFERENCE_OBSERVED_ONLY_NOT_INDEPENDENT_DPS_PARITY',
   independentDamageOrDpsMatch:false,needsMotionAndEnemyEvidence:true};
 });
}
