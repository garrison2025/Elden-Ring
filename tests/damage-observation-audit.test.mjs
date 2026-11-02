import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeUnreviewedHitEvidence} from '../public/src/damage-observation-audit.mjs';
const file=p=>readFileSync(new URL('../public/'+p,import.meta.url),'utf8');
const attack={physical:200,magic:0,fire:0,lightning:0,holy:0};
const enemy=Object.fromEntries(['physical','strike','slash','pierce','magic','fire','lightning','holy'].map(k=>[k,{defense:0,negation:0}]));
const scenario={attack,enemy,status:'blood',threshold:200,startingBuildup:0,
 framesPerSecond:60,moves:[{label:'Three landed hits',frames:60,hits:3,
  hitMotionValues:[50,100,150],hitBuildups:[80,120,40]}]};
const stamp=(name,digit)=>({algorithm:'SHA-256',sha256:digit.repeat(64),
 byteLength:40,mediaType:'image/png',filename:name,screenshotReviewed:false,
 gameClientVerified:false});
const base={scenario,observedHitDamageCsv:'90, 180, 270',
 observedProcHitsCsv:'2',sampleId:'godrick-first-001',
 appVersion:'1.17.2',regulationVersion:'1.17.3',platform:'PC / Windows',
 observedAt:'2026-11-02',
 titleScreenshot:stamp('title.png','a'),gameplayScreenshot:stamp('hit.png','b')};
test('exact synthetic manual scenario produces UNREVIEWED comparison, never a golden',()=>{
 const r=makeUnreviewedHitEvidence(base);
 assert.equal(r.recordType,'UNREVIEWED-PLAYER-COMBAT-TRANSCRIPTION');
 assert.equal(r.gameClientVerified,false);
 assert.equal(r.reviewStatus,'UNREVIEWED');
 assert.equal(r.publicationApproved,false);
 assert.equal(r.independentlyReviewedScreenshotCount,0);
 assert.equal(r.comparison.alignedAtRoundedIntegerDisplay,3);
 assert.equal(r.comparison.procPositionsIdentical,true);
 assert.deepEqual(r.comparison.predictedProcHitPositions,[2]);
 assert.deepEqual(r.perHit.map(x=>x.observedMinusPredicted),[0,0,0]);
 assert.equal(r.perHit[1].phase,'TRIGGER_HIT');
});
test('numeric and status disagreements are flagged, never averaged away',()=>{
 const r=makeUnreviewedHitEvidence({...base,observedHitDamageCsv:'90, 200, 240',
  observedProcHitsCsv:'1,3'});
 assert.deepEqual(r.perHit.map(x=>x.observedMinusPredicted),[0,20,-30]);
 assert.equal(r.comparison.alignedAtRoundedIntegerDisplay,1);
 assert.equal(r.comparison.maxAbsoluteDifference,30);
 assert.deepEqual(r.comparison.missingPredictedProcPositions,[2]);
 assert.deepEqual(r.comparison.unexpectedObservedProcPositions,[1,3]);
 assert.equal(r.comparison.procPositionsIdentical,false);
 assert.equal(r.gameClientVerified,false);
});
test('zero-proc assertion is explicit, non-comparable version still unreviewed',()=>{
 const r=makeUnreviewedHitEvidence({...base,observedProcHitsCsv:'none',
  regulationVersion:'1.16.1'});
 assert.equal(r.gameVersionMatchesTarget,false);
 assert.equal(r.comparison.procPositionsIdentical,false);
 assert.deepEqual(r.comparison.observedProcHitPositions,[]);
 assert.equal(r.comparison.modelComparison,'UNCERTIFIED_COMMUNITY_FORMULA_DIFFERENCE_ONLY');
});
test('strict fail closed on incomplete, duplicate, malformed or staged data',()=>{
 const cases=[
  {observedHitDamageCsv:'90,180'},
  {observedHitDamageCsv:'90,180,'},
  {observedHitDamageCsv:'90,180,foo'},
  {observedHitDamageCsv:'90,180,1e2'},
  {observedHitDamageCsv:'90,180,-1'},
  {observedHitDamageCsv:''},
  {observedProcHitsCsv:''},
  {observedProcHitsCsv:'2,2'},
  {observedProcHitsCsv:'3,1'},
  {observedProcHitsCsv:'4'},
  {observedProcHitsCsv:'1.5'},
  {observedProcHitsCsv:'None'},
  {sampleId:'../../../foo'},
  {observedAt:'2026-02-30'},
  {appVersion:'v1.17.2'},
  {platform:'Switch'},
  {titleScreenshot:stamp('hit.png','b')},
  {scenario:{...scenario,threshold:0}}
 ];
 for(const change of cases)assert.throws(()=>makeUnreviewedHitEvidence({...base,...change}),
  RangeError,JSON.stringify(change));
});
test('model is independently recomputed from original input and accepts no spoofed predictions',()=>{
 const input={...scenario,moves:[{...scenario.moves[0],hitBuildups:[80,119,40]}]};
 const r=makeUnreviewedHitEvidence({...base,scenario:input});
 assert.equal(r.comparison.predictedProcHitPositions.length,0);
 assert.equal(r.comparison.procPositionsIdentical,false);
 assert.deepEqual(r.comparison.unexpectedObservedProcPositions,[2]);
});
test('app requires explicit calculate event, fingerprints images locally and never uploads',()=>{
 const app=file('src/damage-evidence-app.mjs');
 const main=file('src/damage-reference-app.mjs');
 const html=file('damage-calculator/index.html');
 assert.match(main,/damage:timeline-calculated/);
 assert.match(main,/damage:timeline-cleared/);
 assert.match(app,/fingerprintLocalScreenshot/);
 assert.match(app,/makeUnreviewedHitEvidence/);
 assert.match(app,/UNREVIEWED/);
 assert.doesNotMatch(app,/fetch\(|XMLHttpRequest|localStorage|sessionStorage/);
 assert.match(html,/noindex,follow/);
 const ids=['damage-evidence-lab','damage-evidence-status','damage-evidence-sample-id',
  'damage-evidence-app-version','damage-evidence-reg-version','damage-evidence-hit-values',
  'damage-evidence-proc-hits','damage-evidence-title-image','damage-evidence-gameplay-image',
  'damage-evidence-compare','damage-evidence-export','damage-evidence-rows'];
 for(const name of ids)assert.equal(html.split('id="'+name+'"').length-1,1,name);
 assert.equal(html.split('src="../src/damage-evidence-app.mjs"').length-1,1);
});
