#!/usr/bin/env node
/** Four advanced calculators: site v1.17-specific numeric evidence.
 * Raw source rows were twice observed in separate Chromium. Reconstruct
 * independent arithmetic where the same output fields actually exist;
 * never re-label stored DPS as an independent site computation.
 */
import {mkdir,writeFile} from 'node:fs/promises';
import {V117_CROSS_CATALYST_DIRECT} from '../public/src/v117-cross-catalyst-direct.mjs';
import {V117_TWO_NEW_SORCERIES_DOUBLE_SITE} from '../public/src/v117-two-new-sorceries-direct.mjs';
import {resolve} from 'node:path';
import {downloadV117Source} from '../public/src/upstream-regulation-v117.mjs';
import {calculatePinnedV117SimpleSorceryMagic,
 V117_GREAT_SHARD_DIRECT,V117_OTHER_SIMPLE_SORCERY_DIRECT}
 from '../public/src/v117-spell-scaling-engine.mjs';
import {V117_PEBBLE_STAFF_ROWS,V117_PEBBLE_ACADEMY_STAFF_ROWS,
 V117_PEBBLE_ACADEMY_PLUS20_ROWS}
 from '../public/src/tarnished-v117-scoped-reference-scenes.mjs';
import {reconstructV117ArmorReferenceRows,reconstructV117BuildTalismanCombos,
 reconstructV117RunePhysickSelection,inspectV117DamageReferenceRows}
 from '../public/src/v117-four-calculator-evidence-reconstruction.mjs';

const armor=reconstructV117ArmorReferenceRows();
const damage=inspectV117DamageReferenceRows();
const builds=reconstructV117BuildTalismanCombos();
const rune=reconstructV117RunePhysickSelection();
const scenarios=[
 ...V117_PEBBLE_STAFF_ROWS.map(r=>({spell:'Glintstone Pebble',staff:"Astrologer's Staff",reinforcement:25,int:r.int,magic:r.magic,charged:false})),
 ...V117_PEBBLE_ACADEMY_STAFF_ROWS.map(r=>({spell:'Glintstone Pebble',staff:'Academy Glintstone Staff',reinforcement:25,int:r.int,magic:r.magic,charged:false})),
 ...V117_PEBBLE_ACADEMY_PLUS20_ROWS.map(r=>({spell:'Glintstone Pebble',staff:'Academy Glintstone Staff',reinforcement:20,int:r.int,magic:r.magic,charged:false})),
 ...V117_GREAT_SHARD_DIRECT.map(r=>({spell:'Great Glintstone Shard',staff:"Astrologer's Staff",reinforcement:25,int:r.int,magic:r.magic,charged:false})),
 ...Object.entries(V117_OTHER_SIMPLE_SORCERY_DIRECT).flatMap(([spell,rows])=>
  rows.map(r=>({spell:spell.replace(':charged',''),staff:"Astrologer's Staff",
   reinforcement:25,int:r.int,magic:r.magic,charged:spell.endsWith(':charged')}))),
 ...V117_CROSS_CATALYST_DIRECT.flatMap(g=>g.rows.flatMap(r=>[
  {spell:g.spell,staff:g.staff,reinforcement:g.reinforcement,int:r.int,magic:r.magic,charged:false},
  ...(Number.isInteger(r.chargedMagic)?
    [{spell:g.spell,staff:g.staff,reinforcement:g.reinforcement,int:r.int,magic:r.chargedMagic,charged:true}]:[])
 ])),
 ...V117_TWO_NEW_SORCERIES_DOUBLE_SITE.flatMap(g=>g.rows.flatMap(r=>[
  {spell:g.spell,staff:"Astrologer's Staff",reinforcement:25,int:r.int,magic:r.magic,charged:false},
  {spell:g.spell,staff:"Astrologer's Staff",reinforcement:25,int:r.int,magic:r.chargedMagic,charged:true}
 ]))
];
if(scenarios.length!==62||new Set(scenarios.map(r=>[r.spell,r.staff,r.reinforcement,r.int,r.charged].join('|'))).size!==62)
 throw Error('62 unique v1.17 site Spell rows required');
const source=JSON.parse((await downloadV117Source(fetch)).text);
const spellRows=scenarios.map(x=>{
 const r=calculatePinnedV117SimpleSorceryMagic(source,{
  spell:x.spell,charged:x.charged,staff:x.staff,reinforcement:x.reinforcement,
  intelligence:x.int,strength:10,defense:0,negation:0});
 if(r.status!=='INDEPENDENT_MODEL_MATCHES_TARNISHED_V117_SCENE'||
    r.damage!==x.magic||r.referenceCompared?.publicSiteMagic!==x.magic)
  throw Error('Public v1.17 exact spell parity failure '+JSON.stringify({input:x,calculated:r.damage,status:r.status}));
 return {spell:x.spell,charged:x.charged,staff:x.staff,reinforcement:x.reinforcement,
  intelligence:x.int,siteMagic:x.magic,independentMagic:r.damage,status:'MATCH'};
});
const matrix={
 benchmark:'Tarnished.dev public v1.17, same effective input and observable display only',
 actualFourFullParityAccepted:0,
 armor:{observablePerPieceReconstructions:armor.length,status:'3_DIRECT_ROW_ARITHMETIC_MATCHES_NOT_FULL_OPTIMIZER_PARITY',
   comparableFullRankedOptimizer:false,rows:armor},
 damage:{siteObservationRows:damage.length,independentDpsMatched:0,
   status:'THREE_REFERENCE_DPS_OBSERVATIONS_NO_INDEPENDENT_SAME_INPUT_ENGINE',rows:damage},
 spell:{namedSpellKinds:7,exactReferenceScenarios:spellRows.length,independentSiteMatches:spellRows.length,
   status:'62_OF_62_SCOPED_SOURCE_MATH_MATCHES',rows:spellRows},
 build:{independentSameInputTalismanCombos:builds.length,
   observedStatsAndVitalsPerCombo:'8 stats + 7 numeric fields',selectedRunePhysick:rune.status,
   status:'FIVE_SCOPED_COMBOS_MATCH_NOT_GENERAL_GEAR_STACK_PARITY',rows:builds,
   selected:rune},
 releaseDecision:'LIMITED_SCENES_ONLY_FULL_REFERENCE_PARITY_NOT_PROVEN',
 note:'All site-reference goldens are historical double-Chromium v1.17 observations. This offline/new-parameter reconstruction is NOT a new live double-browser capture. In particular the source Armor candidate pool differs from the reference and Damage lacks moveset/target inputs.'
};
await mkdir(resolve('.audit'),{recursive:true});
await writeFile(resolve('.audit/four-calculators-v117-numeric-matrix.json'),JSON.stringify(matrix,null,2)+'\n');
console.log('[FOUR V1.17 CALCULATOR NUMERIC RECONSTRUCTION PASSED]',JSON.stringify({
 armorReferenceRowsRebuilt:armor.length,damageReferenceDpsOnly:damage.length,
 spellDirectIndependentMatches:spellRows.length,buildCombinedMatched:builds.length,
 fullParityAccepted:matrix.actualFourFullParityAccepted,releaseDecision:matrix.releaseDecision
}));
