import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BOSS_BLEED_REFERENCES,resolveBossBleedReference}
 from '../public/src/damage-boss-bleed-references.mjs';
import {buildRepeatingThrustMove}
 from '../public/src/damage-sourced-status-presets.mjs';
import {calculateFirstProcHitTimeline}
 from '../public/src/damage-first-proc-timeline.mjs';
const attack={physical:200,magic:0,fire:0,lightning:0,holy:0};
const enemy=Object.fromEntries(
 ['physical','strike','slash','pierce','magic','fire','lightning','holy']
 .map(k=>[k,{defense:0,negation:0}])
);
test('boss source rows match community threshold series and internal correction ID',()=>{
 assert.deepEqual(BOSS_BLEED_REFERENCES.map(x=>x.id),
  ['godrick-stormveil-ng','malenia-phase1-ng']);
 const godrick=resolveBossBleedReference('godrick-stormveil-ng');
 assert.deepEqual(godrick.sourceReportedThresholds,[318,416,706,1163]);
 assert.equal(godrick.threshold,318);
 assert.equal(godrick.bloodResistanceCorrectionId,'3003');
 assert.match(godrick.source,/wiki.gg\/wiki\/Godrick_the_Grafted/);
 const malenia=resolveBossBleedReference('malenia-phase1-ng');
 assert.deepEqual(malenia.sourceReportedThresholds,[421,519,809,1266]);
 assert.equal(malenia.threshold,421);
 assert.equal(malenia.phase,'phase 1');
 assert.equal(malenia.gameClientVerified,false);
});
test('unverified NG+, co-op and arbitrary boss IDs are rejected, not guessed',()=>{
 assert.throws(()=>resolveBossBleedReference('godrick-stormveil-ng',{journey:'NG+'}),/NG/);
 assert.throws(()=>resolveBossBleedReference('godrick-stormveil-ng',{cooperators:1}),/no cooperators/);
 assert.throws(()=>resolveBossBleedReference('malenia-phase2-ng'),/Unknown/);
 assert.throws(()=>resolveBossBleedReference('__proto__'),/Unknown/);
 assert.throws(()=>resolveBossBleedReference(null),/Unknown/);
});
test('NG boss bleed references + two explicitly timed skills produce different first-proc hits',()=>{
 const skill=buildRepeatingThrustMove({weaponGroup:'standard',baseStatusBuildup:100});
 const moves=[{...skill,frames:60},{...skill,frames:60}];
 const simulate=id=>{
  const reference=resolveBossBleedReference(id);
  return calculateFirstProcHitTimeline({
   attack,enemy,physicalType:'pierce',moves,status:'blood',
   threshold:reference.threshold,
   bloodResistanceCorrectionId:reference.bloodResistanceCorrectionId
  });
 };
 const godrick=simulate('godrick-stormveil-ng');
 const malenia=simulate('malenia-phase1-ng');
 assert.equal(godrick.firstProcHit,5);
 assert.equal(malenia.firstProcHit,6);
 assert.equal(godrick.rows[4].thresholdAtHit,318);
 assert.equal(malenia.rows[5].thresholdAtHit,421);
 assert.equal(godrick.rows[4].nextThreshold,416);
 assert.equal(malenia.rows[5].nextThreshold,519);
});
test('boss picker never auto-maps damage defenses, weapon AR or builds',()=>{
 const app=readFileSync(new URL('../public/src/damage-reference-app.mjs',import.meta.url),'utf8');
 const html=readFileSync(new URL('../public/damage-calculator/index.html',import.meta.url),'utf8');
 assert.match(app,/resolveBossBleedReference\(/);
 assert.match(html,/id="damage-boss-bleed-select"/);
 assert.match(html,/id="damage-boss-bleed-apply"/);
 assert.match(html,/id="damage-boss-bleed-message"/);
 assert.match(html,/enemy defense and damage negation remain manually entered/i);
 assert.doesNotMatch(app,/Object\.assign\(.*config\(\)/);
});
