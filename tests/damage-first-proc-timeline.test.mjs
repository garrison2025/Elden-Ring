import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calculateFirstProcHitTimeline as timeline} from '../public/src/damage-first-proc-timeline.mjs';
import {calculateManualMoveSequence} from '../public/src/damage-moveset-sequence.mjs';
const attack={physical:200,magic:0,fire:0,lightning:0,holy:0};
const enemy=Object.fromEntries(['physical','strike','slash','pierce','magic','fire','lightning','holy'].map(x=>[x,{defense:0,negation:0}]));
const moves=[{label:'Three distinct hits',frames:60,hits:3,hitMotionValues:[50,100,150],hitBuildups:[80,120,40]}];
const calc=(opts={})=>timeline({attack,enemy,moves,status:'blood',threshold:200,startingBuildup:0,...opts});
test('first proc crossing hit stays before buff; later hits use new pre-defense attack factor',()=>{
 const r=calc({afterProcAttackMultiplier:2,procBurstDamage:50});
 assert.equal(r.firstProcHit,2);
 assert.deepEqual(r.rows.map(x=>x.phase),['BEFORE_FIRST_PROC','TRIGGER_HIT','AFTER_FIRST_PROC']);
 assert.deepEqual(r.rows.map(x=>x.damagePerHit),[90,180,540]);
 assert.deepEqual(r.rows.map(x=>x.buildupAfter),[80,200,null]);
 assert.equal(r.rows[1].procBurstDamage,50);
 assert.equal(r.totalHitDamage,810);
 assert.equal(r.totalProcBurstDamage,50);
 assert.equal(r.damagePerSequence,860);
 assert.equal(r.estimatedDps,860);
});
test('post-proc taken multiplier operates after defense/negation on later hits only',()=>{
 const r=calc({afterProcTakenMultiplier:1.2});
 assert.deepEqual(r.rows.map(x=>x.damagePerHit),[90,180,324]);
 assert.equal(r.totalProcBurstDamage,0);
});
test('immunity blocks proc and bonuses despite sufficient buildup',()=>{
 const r=calc({immune:true,afterProcAttackMultiplier:3,procBurstDamage:999});
 assert.equal(r.firstProcHit,null);
 assert.equal(r.damagePerSequence,540);
 assert.equal(r.totalProcBurstDamage,0);
 assert.ok(r.rows.every(x=>x.phase==='BEFORE_FIRST_PROC'));
});
test('not reached, exact boundary, no repeated procs and phase between moves',()=>{
 assert.equal(calc({threshold:300}).firstProcHit,null);
 const r=calc({moves:[{label:'A',hits:1,frames:30,motionValue:100,hitBuildups:[200]},
  {label:'B',hits:2,frames:30,hitMotionValues:[50,150],hitBuildups:[200,200]}],afterProcAttackMultiplier:1.5});
 assert.equal(r.firstProcHit,1);
 assert.deepEqual(r.rows.map(x=>x.phase),['TRIGGER_HIT','AFTER_FIRST_PROC','AFTER_FIRST_PROC']);
 assert.equal(r.rows[1].buildupAfter,null);
 assert.equal(r.rows[2].triggered,false);
});
test('each split damage channel still respects its defense and negation',()=>{
 const split={...attack,physical:100,magic:100};
 const target={...enemy,magic:{defense:0,negation:50}};
 const r=calc({attack:split,enemy:target,threshold:100,afterProcAttackMultiplier:2});
 assert.equal(r.rows[0].damagePerHit,67.5);
 assert.equal(r.rows[1].damagePerHit,135);
 assert.equal(r.rows[2].damagePerHit,405);
});
test('invalid, missing, malformed and nonfinite inputs fail closed',()=>{
 assert.throws(()=>calc({moves:[{label:'X',hits:2,frames:60,motionValue:100}]}),/Explicit buildup/);
 assert.throws(()=>calc({moves:[{label:'X',hits:2,frames:60,motionValue:100,hitBuildups:[50]}]}),/Explicit buildup/);
 assert.throws(()=>calc({moves:[{label:'X',hits:1,frames:60,motionValue:100,hitBuildups:[NaN]}]}),/finite/);
 assert.throws(()=>calc({afterProcAttackMultiplier:Infinity}),/finite/);
 assert.throws(()=>calc({threshold:0}),/threshold/);
 assert.throws(()=>calc({startingBuildup:200}),/less than/);
 assert.throws(()=>calc({moves:[{label:'',hits:1,frames:60,motionValue:100,hitBuildups:[1]}]}),/label/);
 assert.throws(()=>calc({moves:[{label:'X',hits:1,frames:0,motionValue:100,hitBuildups:[1]}]}),/frames/);
 assert.throws(()=>calc({moves:[{label:'X',hits:1,frames:60,motionValue:100,hitBuildups:[-1]}]}),/finite/);
});
test('old frame-sequence damage engine remains unchanged',()=>{
 const r=calculateManualMoveSequence({attack,enemy,moves:[{label:'A',hits:1,frames:30,motionValue:100}]});
 assert.equal(r.damagePerSequence,180);
});
test('UI contains opted-in timeline and keeps confirmed proc equipment separate',()=>{
 const app=readFileSync(new URL('../public/src/damage-reference-app.mjs',import.meta.url),'utf8');
 const html=readFileSync(new URL('../public/damage-calculator/index.html',import.meta.url),'utf8');
 assert.match(app,/calculateFirstProcHitTimeline\(/);
 assert.match(app,/name:'hitBuildups'/);
 for(const id of ['damage-timeline-calculate','damage-timeline-status','damage-timeline-rows',
  'damage-timeline-threshold','damage-timeline-post-attack','damage-timeline-post-taken'])
  assert.ok(html.includes('id="'+id+'"'),id);
 assert.match(html,/not a confirmed nearby status event/i);
});

test('composed fractional stage factors retain full internal precision, never truncate to 3 decimals',()=>{
 const r=calc({damageMultiplier:1.155,afterProcAttackMultiplier:1.155,
  afterNegationMultiplier:1.125,afterProcTakenMultiplier:1.125});
 // Before crossing, only base stage factors apply.
 assert.equal(r.rows[0].damagePerHit,116.94375);
 assert.equal(r.rows[1].damagePerHit,233.8875);
 // After crossing, both independently validated 1.155 factors are
 // multiplied inside the formula, not rejected/truncated to 1.334.
 assert.equal(r.rows[2].damagePerHit,405.21009375);
 assert.equal(r.rows[2].appliedAttackMultiplier,1.155);
 assert.equal(r.rows[2].appliedTakenMultiplier,1.125);
});
