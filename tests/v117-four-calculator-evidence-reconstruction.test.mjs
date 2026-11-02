import test from 'node:test';
import assert from 'node:assert/strict';
import {reconstructV117ArmorReferenceRows,reconstructV117BuildTalismanCombos,
 reconstructV117RunePhysickSelection,inspectV117DamageReferenceRows,inspectV117ArmorTopTenSiteTable}
 from '../public/src/v117-four-calculator-evidence-reconstruction.mjs';
import {comparePoiseResultToPublicReference} from '../public/src/tarnished-v117-scoped-reference-scenes.mjs';

test('armor: three actual reference Top rows independently recomputed from four separate directly measured items',()=>{
 const rows=reconstructV117ArmorReferenceRows();
 assert.deepEqual(rows.map(x=>[x.rank,x.calculatedPoise,x.calculatedWeight]),[
  [1,70,33.7],[2,70,33.3],[3,70,33.7]]);
 assert.ok(rows.every(x=>x.pieces.length===4));
 assert.ok(rows.every(x=>!x.candidatePoolIdentical&&!x.siteRankingAlgorithmVerified));
});
test('armor: even a value match or known reference row must never assert full optimizer equality with unmatched roster',()=>{
 const r=comparePoiseResultToPublicReference({maxEquipLoad:48.176,
  reservedWeight:0,tier:'medium',minPoise:0,metric:'poise',poise:70,
  combination:[{name:'Circlet of Light'},{name:'Tree Sentinel Armor'},
   {name:"Preceptor's Gloves"},{name:'Tree Sentinel Greaves'}]});
 assert.equal(r.status,'OBSERVED_REFERENCE_ROW_VALUE_MATCH_ONLY');
 assert.equal(r.candidatePoolVerified,false);assert.equal(r.fullSiteParity,false);
 const diff=comparePoiseResultToPublicReference({maxEquipLoad:48.176,
  reservedWeight:0,tier:'medium',minPoise:0,metric:'poise',poise:68,
  combination:[{name:'No'},{name:'No'},{name:'No'},{name:'No'}]});
 assert.equal(diff.status,'DIFFERENT_VALUE_WITH_UNMATCHED_POOL');
 assert.equal(diff.fullSiteParity,false);
});
test('Build: five complete site-observed same-input talisman cases independently recalculate 8 stats and 7 visible fields',()=>{
 const rows=reconstructV117BuildTalismanCombos();
 assert.equal(rows.length,5);
 assert.ok(rows.every(x=>x.statsMatched===8&&x.computedVitalsMatched===7));
 assert.ok(rows.every(x=>x.independentBrowserReads===2&&!x.unconstrainedBuildParity));
});
test('Build: actual four-state Rune + Physick checkbox settings were double-read and source-equal',()=>{
 const r=reconstructV117RunePhysickSelection();
 assert.equal(r.statsMatched,8);
 assert.equal(r.runeActuallyActivated,true);
 assert.equal(r.physickActuallyActivated,true);
 assert.equal(r.status,'ACTUAL_FOUR_REFERENCE_ACTIVATION_STATES_MATCH');
});
test('Damage: three exact real site AR/DPS observations do not prove matching independent Damage DPS',()=>{
 const rows=inspectV117DamageReferenceRows();
 assert.deepEqual(rows.map(x=>x.siteSingleDps),[464,483,489]);
 assert.deepEqual(rows.map(x=>x.sitePairedDps),[547,570,577]);
 assert.ok(rows.every(x=>!x.independentDamageOrDpsMatch&&x.needsMotionAndEnemyEvidence));
});

test('Actual Tarnished v1.17 Wretch10 Poise-only Top10 order is retained without manufacturing missing DLC armor fields',()=>{
 const rows=inspectV117ArmorTopTenSiteTable();
 assert.equal(rows.length,10);
 assert.deepEqual(rows.map(x=>x.sitePoise),[70,70,70,70,70,70,70,70,69,69]);
 assert.deepEqual(rows.map(x=>x.siteWeight),[33.7,33.3,33.7,33.7,33.7,33.3,33.3,33.7,33.3,33]);
 assert.equal(rows.filter(x=>x.status==='INDIVIDUAL_SITE_FIELDS_RECONSTRUCT_VISIBLE_RANK_ROW').length,7);
 assert.deepEqual(rows.filter(x=>(x.missingIndependentSourcePieces?.length??0)>0)
  .map(x=>x.rank),[7,9,10]);
 assert.ok(rows.filter(x=>x.status==='INDIVIDUAL_SITE_FIELDS_RECONSTRUCT_VISIBLE_RANK_ROW')
  .every(x=>x.calculatedPoise===x.sitePoise&&x.calculatedWeight===x.siteWeight&&!x.rankingAlgorithmVerified));
});
