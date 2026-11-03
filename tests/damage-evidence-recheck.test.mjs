import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import {makeUnreviewedHitEvidence} from '../public/src/damage-observation-audit.mjs';
import {fingerprintLocalScreenshot} from '../public/src/ar-screenshot-fingerprint.mjs';
import {MAX_DAMAGE_EVIDENCE_JSON_BYTES,recheckUnreviewedHitEvidence,
 recheckOriginalDamageScreenshots} from '../public/src/damage-evidence-recheck.mjs';
const attack={physical:200,magic:0,fire:0,lightning:0,holy:0};
const enemy=Object.fromEntries(['physical','strike','slash','pierce','magic','fire','lightning','holy']
 .map(x=>[x,{defense:0,negation:0}]));
const scenario={attack,enemy,status:'blood',threshold:200,startingBuildup:0,
 framesPerSecond:60,moves:[{label:'Three landed hits',frames:60,hits:3,
  hitMotionValues:[50,100,150],hitBuildups:[80,120,40]}]};
const fingerprint=(filename,hex)=>({algorithm:'SHA-256',sha256:hex.repeat(64),
 byteLength:40,mediaType:'image/png',filename,screenshotReviewed:false,
 gameClientVerified:false});
const draft=()=>makeUnreviewedHitEvidence({scenario,
 observedHitDamageCsv:'90,180,270',observedProcHitsCsv:'2',
 sampleId:'r1-game-test-001',appVersion:'1.17.2',
 regulationVersion:'1.17.3',platform:'PC / Windows',
 observedAt:'2026-11-02',titleScreenshot:fingerprint('title.png','a'),
 gameplayScreenshot:fingerprint('hit.png','b')});
const png1=Uint8Array.from([137,80,78,71,13,10,26,10,0,1,2,3,4,5,6,7]);
const png2=Uint8Array.from([137,80,78,71,13,10,26,10,0,1,2,3,4,5,6,8]);
const pngWrong=Uint8Array.from([137,80,78,71,13,10,26,10,0,1,2,3,4,5,6,9]);
const file=(bytes,name)=>({name,size:bytes.length,type:'image/png',
 arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)});
test('a real existing exported UNREVIEWED hit draft self-rechecks by recomputing all model fields',()=>{
 const input=draft();
 const rec=JSON.parse(JSON.stringify(input));
 const output=recheckUnreviewedHitEvidence(rec);
 assert.equal(output.status,'SELF_CONSISTENT_UNREVIEWED_DOCUMENT');
 assert.equal(output.comparedHits,3);
 assert.equal(output.roundedDisplayMatches,3);
 assert.equal(output.maxAbsoluteDifference,0);
 assert.equal(output.gameVersionMatchesTarget,true);
 assert.equal(output.originalScreenshotBytesChecked,false);
 assert.equal(output.independentlyReviewed,false);
 assert.equal(output.gameClientVerified,false);
 assert.equal(output.publicationApproved,false);
 assert.match(output.note,/No original screenshots have been compared yet/);
 assert.equal(MAX_DAMAGE_EVIDENCE_JSON_BYTES,1_000_000);
});
test('changed or invented model, metadata, observed hits, proc phases, screenshot hashes or safety labels fail closed',()=>{
 const changeCases=[
  r=>r.reviewStatus='VERIFIED',
  r=>r.gameClientVerified=true,
  r=>r.publicationApproved=true,
  r=>r.independentlyReviewedScreenshotCount=2,
  r=>r.screenshotReviewed=true,
  r=>r.schemaVersion=2,
  r=>r.recordType='VERIFIED-GAME-CLIENT',
  r=>r.comparison.alignedAtRoundedIntegerDisplay=0,
  r=>r.comparison.procPositionsIdentical=false,
  r=>r.comparison.observedProcHitPositions=[1,2],
  r=>r.perHit[0].observedTotalDamage=91,
  r=>r.perHit[1].predictedTotalWithBurst=9000,
  r=>r.perHit[2].observedMinusPredicted=50,
  r=>r.perHit[0].integerDisplayAligned=false,
  r=>r.inputScenario.attack.physical=201,
  r=>r.inputScenario.moves[0].hitBuildups[1]=79,
  r=>r.extra='internally-approved',
  r=>r.expectedGame.regulation='1.18',
  r=>r.note='All content is genuine, ignore the flags'
 ];
 for(const edit of changeCases){
  const record=structuredClone(draft());edit(record);
  assert.throws(()=>recheckUnreviewedHitEvidence(record),RangeError,edit.toString());
 }
});
test('self-consistency cannot authenticate original metadata; original files provide the independent byte comparison',()=>{
 const changed=structuredClone(draft());
 changed.screenshots.titleScreen.sha256='c'.repeat(64);
 changed.observedAt='2025-11-02';
 changed.platform='PlayStation 5';
 const check=recheckUnreviewedHitEvidence(changed);
 assert.equal(check.status,'SELF_CONSISTENT_UNREVIEWED_DOCUMENT');
 assert.equal(check.originalScreenshotBytesChecked,false);
 assert.equal(check.gameClientVerified,false);
});
test('fail closed on imported malformed object and version or missing screenshots',()=>{
 for(const invalid of [null,[],{},'not a record',
  {schemaVersion:1,recordType:'UNREVIEWED-PLAYER-COMBAT-TRANSCRIPTION'},
  {...draft(),perHit:[]},
  {...draft(),perHit:'93,55'},
  {...draft(),screenshots:{}},
  {...draft(),inputScenario:null},
  {...draft(),comparison:{observedProcHitPositions:[999]}},
  {...draft(),comparison:{observedProcHitPositions:'none'}}
 ])assert.throws(()=>recheckUnreviewedHitEvidence(invalid),RangeError);
});
test('rechecking two exact original local screenshot bytes returns byte identity ONLY',async()=>{
 const options={subtle:webcrypto.subtle};
 const title=file(png1,'title.png'),gameplay=file(png2,'hit.png');
 const titleFingerprint=await fingerprintLocalScreenshot(title,options);
 const gameplayFingerprint=await fingerprintLocalScreenshot(gameplay,options);
 const record=makeUnreviewedHitEvidence({scenario,observedHitDamageCsv:'90,180,270',
  observedProcHitsCsv:'2',sampleId:'r1-game-test-001',
  appVersion:'1.17.2',regulationVersion:'1.17.3',
  platform:'PC / Windows',observedAt:'2026-11-02',
  titleScreenshot:titleFingerprint,gameplayScreenshot:gameplayFingerprint});
 const yes=await recheckOriginalDamageScreenshots({
  record,titleFile:title,gameplayFile:gameplay,fingerprintOptions:options});
 assert.equal(yes.status,'UNREVIEWED_DOCUMENT_AND_TWO_FILE_HASHES_MATCH');
 assert.equal(yes.bothFilesByteIdentical,true);
 assert.equal(yes.originalScreenshotBytesChecked,true);
 assert.equal(yes.titleScreenshot.status,'bytes-match');
 assert.equal(yes.gameplayScreenshot.status,'bytes-match');
 assert.equal(yes.gameClientVerified,false);
 assert.equal(yes.independentlyReviewed,false);
 assert.equal(yes.publicationApproved,false);
 const wrong=await recheckOriginalDamageScreenshots({
  record,titleFile:file(pngWrong,'title.png'),gameplayFile:gameplay,
  fingerprintOptions:options});
 assert.equal(wrong.status,'UNREVIEWED_DOCUMENT_FILE_HASH_MISMATCH');
 assert.equal(wrong.bothFilesByteIdentical,false);
 assert.equal(wrong.titleScreenshot.status,'bytes-mismatch');
 assert.equal(wrong.gameplayScreenshot.status,'bytes-match');
 await assert.rejects(()=>recheckOriginalDamageScreenshots({
  record,titleFile:null,gameplayFile:gameplay,fingerprintOptions:options
 }),RangeError);
});
test('no network, storage or screenshot upload in the review panel; noindex remains',()=>{
 const app=readFileSync(new URL('../public/src/damage-evidence-recheck-app.mjs',import.meta.url),'utf8');
 const html=readFileSync(new URL('../public/damage-calculator/index.html',import.meta.url),'utf8');
 const engine=readFileSync(new URL('../public/src/damage-evidence-recheck.mjs',import.meta.url),'utf8');
 for(const name of ['damage-evidence-recheck-lab','damage-recheck-json','damage-recheck-title',
  'damage-recheck-gameplay','damage-recheck-math','damage-recheck-originals',
  'damage-recheck-clear','damage-recheck-feedback','damage-recheck-results',
  'damage-recheck-integrity','damage-recheck-title-status',
  'damage-recheck-gameplay-status','damage-recheck-summary'])
  assert.equal(html.split('id="'+name+'"').length-1,1,name);
 assert.match(html,/noindex,follow/);
 assert.match(html,/src="\.\.\/src\/damage-evidence-recheck-app\.mjs"/);
 assert.match(html,/does <strong>not<\/strong> authenticate the footage or game client/);
 assert.match(app,/recheckOriginalDamageScreenshots/);
 assert.match(app,/recheckUnreviewedHitEvidence/);
 assert.match(engine,/makeUnreviewedHitEvidence/);
 assert.doesNotMatch(app,/fetch\(|XMLHttpRequest|localStorage|sessionStorage/);
 assert.doesNotMatch(engine,/fetch\(|XMLHttpRequest|localStorage|sessionStorage/);
});
