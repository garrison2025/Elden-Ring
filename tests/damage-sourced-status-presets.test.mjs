import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildRepeatingThrustMove,getBloodCorrection,
 BLOOD_RESISTANCE_CORRECTIONS,STATUS_REFERENCE_SOURCES}
 from '../public/src/damage-sourced-status-presets.mjs';
import {calculateFirstProcHitTimeline} from '../public/src/damage-first-proc-timeline.mjs';
const attack={physical:200,magic:0,fire:0,lightning:0,holy:0};
const enemy=Object.fromEntries(['physical','strike','slash','pierce','magic','fire','lightning','holy']
 .map(x=>[x,{defense:0,negation:0}]));
const go=(moves,more={})=>calculateFirstProcHitTimeline({
 attack,enemy,physicalType:'pierce',moves,threshold:100,
 status:'blood',framesPerSecond:60,...more
});
test('Repeating Thrust sourced four-hit pattern has 328% total normal MV, 300% status',()=>{
 const r=buildRepeatingThrustMove({weaponGroup:'standard',baseStatusBuildup:100});
 assert.deepEqual(r.hitMotionValues,[99,57,57,115]);
 assert.deepEqual(r.hitBuildups,[100,50,50,100]);
 assert.equal(r.hitMotionValues.reduce((a,b)=>a+b,0),328);
 assert.equal(r.hitBuildups.reduce((a,b)=>a+b,0),300);
 assert.equal(r.physicalType,'pierce');
 assert.equal(r.frames,null);
 assert.equal(r.source,STATUS_REFERENCE_SOURCES.repeatingThrust);
 assert.match(r.sourceStatus,/UNVERIFIED/);
});
test('Dagger variant keeps distinct first/last MV while preserving status factors',()=>{
 const r=buildRepeatingThrustMove({weaponGroup:'dagger',baseStatusBuildup:80});
 assert.deepEqual(r.hitMotionValues,[80,57,57,80]);
 assert.deepEqual(r.hitBuildups,[80,40,40,80]);
 assert.equal(r.hitMotionValues.reduce((a,b)=>a+b,0),274);
});
test('No default status buildup or animation frames are fabricated',()=>{
 assert.throws(()=>buildRepeatingThrustMove(),/base status/);
 assert.throws(()=>buildRepeatingThrustMove({baseStatusBuildup:6.25}),/integer/);
 assert.throws(()=>buildRepeatingThrustMove({weaponGroup:'unknown',baseStatusBuildup:100}),/variant/);
});
test('source table contains explicitly reviewed Blood correction IDs, no enemy ID mapping',()=>{
 assert.deepEqual(getBloodCorrection('3000'),[21,49,91,189,479]);
 assert.deepEqual(getBloodCorrection('3001'),[28,70,168,458,915]);
 assert.deepEqual(getBloodCorrection('3010'),[64,92,134,232,522]);
 assert.equal(Object.keys(BLOOD_RESISTANCE_CORRECTIONS).length,7);
 assert.throws(()=>getBloodCorrection('5000'),/Unknown blood/);
 assert.throws(()=>getBloodCorrection(''),/Unknown blood/);
});
test('opt-in repeated Blood Loss replaces, not stacks, correction and resets buildup',()=>{
 const r=go([{label:'five hits',hits:5,frames:100,motionValue:100,
  hitBuildups:[100,100,100,100,100]}],{
   bloodResistanceCorrectionId:'3000',procBurstDamage:10
  });
 assert.deepEqual(r.procHits,[1,3,5]);
 assert.equal(r.procCount,3);
 assert.equal(r.firstProcHit,1);
 assert.equal(r.nextBloodThreshold,191);
 assert.equal(r.totalProcBurstDamage,30);
 assert.deepEqual(r.rows.map(x=>x.phase),[
  'TRIGGER_HIT','AFTER_FIRST_PROC','REPEAT_TRIGGER_HIT','AFTER_FIRST_PROC','REPEAT_TRIGGER_HIT'
 ]);
 assert.deepEqual(r.rows.map(x=>x.thresholdAtHit),[100,121,121,149,149]);
 assert.deepEqual(r.rows.map(x=>x.buildupBefore),[0,0,100,0,100]);
 assert.equal(r.rows[2].nextThreshold,149);
 assert.equal(r.rows[4].nextThreshold,191);
});
test('without explicit correction ID, old first proc behavior remains and burst occurs once',()=>{
 const r=go([{label:'five hits',hits:5,frames:100,motionValue:100,
  hitBuildups:[100,100,100,100,100]}],{procBurstDamage:10});
 assert.deepEqual(r.procHits,[1]);
 assert.equal(r.firstProcHit,1);
 assert.equal(r.totalProcBurstDamage,10);
 assert.equal(r.nextBloodThreshold,null);
 assert.equal(r.rows[1].buildupAfter,null);
});
test('only blood repeated-proc logic can use blood correction IDs',()=>{
 const move={label:'A',hits:1,frames:60,motionValue:100,hitBuildups:[100]};
 assert.throws(()=>go([move],{status:'frost',bloodResistanceCorrectionId:'3000'}),/Blood Loss only/);
 assert.throws(()=>go([move],{bloodResistanceCorrectionId:'bogus'}),/Unknown blood/);
 const immune=go([move],{immune:true,bloodResistanceCorrectionId:'3000',procBurstDamage:1000});
 assert.equal(immune.procCount,0);
 assert.equal(immune.totalProcBurstDamage,0);
});
test('sourced pattern integrates with per-hit trace, but real frames are still user-required',()=>{
 const p=buildRepeatingThrustMove({baseStatusBuildup:100});
 assert.throws(()=>go([p]),/Move frames/);
 const r=go([{...p,frames:60}],{threshold:150,bloodResistanceCorrectionId:'3000'});
 assert.deepEqual(r.rows.map(x=>x.motionValue),[99,57,57,115]);
 assert.deepEqual(r.rows.map(x=>x.buildup),[100,50,50,100]);
 assert.equal(r.procHits[0],2);
 assert.equal(r.procHits[1],4);
});
test('browser keeps source labels, manual frame gate, and repeat correction opt-in',()=>{
 const app=readFileSync(new URL('../public/src/damage-reference-app.mjs',import.meta.url),'utf8');
 const html=readFileSync(new URL('../public/damage-calculator/index.html',import.meta.url),'utf8');
 assert.match(app,/buildRepeatingThrustMove\(/);
 assert.match(app,/assign\('frames',''\)/);
 assert.match(app,/bloodResistanceCorrectionId:/);
 for(const id of ['damage-frame-preset','damage-preset-base-status','damage-timeline-blood-correction','damage-timeline-procs'])
  assert.ok(html.includes('id="'+id+'"'),id);
 assert.match(html,/current game-version parity is not certified/i);
});
