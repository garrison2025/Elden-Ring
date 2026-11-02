import test from 'node:test';
import assert from 'node:assert/strict';
import {estimateFirstStatusProc as run,STATUS_FAMILIES} from '../public/src/damage-status-buildup.mjs';
test('six status effects map to original four status resistance categories with no fabricated enemy value',()=>{
 assert.equal(STATUS_FAMILIES.length,6);
 assert.deepEqual(STATUS_FAMILIES.map(x=>x.resistedBy),
 ['Robustness','Robustness','Immunity','Immunity','Focus','Focus']);
});
test('no-decay manual 200 threshold and 80 buildup procs on the third landed hit',()=>{
 const r=run({status:'blood',perHit:80,targetThreshold:200,maxHits:5});
 assert.equal(r.status,'FIRST_PROC_WITHOUT_DECAY');
 assert.equal(r.firstProcHit,3);
 assert.equal(r.noDecayLowerBoundHits,3);
 assert.deepEqual(r.rows.map(x=>x.totalBeforeProc),[80,160,240]);
 assert.equal(r.rows[2].triggered,true);
});
test('starting buildup and non-proc finite observation horizon are distinguished',()=>{
 const r=run({perHit:30,targetThreshold:200,startingBuildup:150,maxHits:2});
 assert.equal(r.firstProcHit,2);
 assert.equal(r.rows[1].totalBeforeProc,210);
 const partial=run({perHit:30,targetThreshold:200,maxHits:4});
 assert.equal(partial.firstProcHit,null);
 assert.equal(partial.noDecayLowerBoundHits,7);
 assert.equal(partial.status,'NOT_REACHED_IN_SCENARIO');
});
test('explicit multihit sequence uses actual per-hit values not number of button presses',()=>{
 const r=run({perHit:80,targetThreshold:200,hitSequence:'40,70,90',maxHits:8});
 assert.equal(r.firstProcHit,3);
 assert.deepEqual(r.rows.map(x=>x.landedBuildup),[40,70,90]);
 assert.equal(r.noDecayLowerBoundHits,null);
 const second=run({perHit:80,targetThreshold:200,hitSequence:'40,70,89'});
 assert.equal(second.firstProcHit,null);
 assert.equal(second.rows[2].totalBeforeProc,199);
});
test('target immunity suppresses procs even if mathematically any positive buildup would reach threshold',()=>{
 const r=run({status:'rot',perHit:500,targetThreshold:200,immune:true});
 assert.equal(r.status,'IMMUNE_NO_PROC');
 assert.equal(r.firstProcHit,null);
 assert.equal(r.noDecayLowerBoundHits,null);
 assert.equal(r.rows.length,0);
});
test('strict guards: invalid status, blank or negative hit, out-of-range and already-processed inputs',()=>{
 assert.throws(()=>run({status:'arcane'}),/Unsupported/);
 assert.throws(()=>run({perHit:0}),/buildup/);
 assert.throws(()=>run({perHit:''}),/decimal/);
 assert.throws(()=>run({targetThreshold:0}),/threshold/);
 assert.throws(()=>run({startingBuildup:200,targetThreshold:200}),/below/);
 assert.throws(()=>run({startingBuildup:-1}),/buildup/);
 assert.throws(()=>run({hitSequence:'50,,40'}),/comma-separated/);
 assert.throws(()=>run({hitSequence:'50,wat'}),/Hit buildup/);
 assert.throws(()=>run({maxHits:101}),/1 to 100/);
 assert.throws(()=>run({immune:'yes'}),/boolean/);
});
