import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateStatusProcTriggeredEffects as run,PROC_TRIGGER_EQUIPMENT,PROC_HEAD_OPTIONS}
 from '../public/src/damage-proc-trigger-effects.mjs';
test('five source-attributed proc effects with explicit equipment slot constraints',()=>{
 assert.equal(PROC_TRIGGER_EQUIPMENT.length,5);
 assert.deepEqual(PROC_HEAD_OPTIONS.map(x=>x.id),['white-mask','mushroom-crown']);
 assert.equal(run().multiplier,1);
 assert.equal(run({headArmor:'white-mask'}).multiplier,1);
});
test('Lord of Blood + White Mask stack only after confirmed blood event within 20s',()=>{
 const c={talismans:['lord-blood'],headArmor:'white-mask'};
 const off=run(c);
 assert.equal(off.multiplier,1);
 assert.equal(off.inactive.length,2);
 const on=run({...c,bloodProcConfirmed:true,bloodSecondsElapsed:2});
 assert.equal(on.multiplier,1.32);
 assert.equal(on.active.length,2);
 assert.equal(on.active[0].remainingSeconds,18);
 assert.equal(run({...c,bloodProcConfirmed:true,bloodSecondsElapsed:20}).multiplier,1);
 assert.equal(run({...c,bloodProcConfirmed:true,bloodSecondsElapsed:19.999}).multiplier,1.32);
});
test('PvP blood proc uses source-specific +12% and +6%, not PvE multipliers',()=>{
 const x=run({talismans:['lord-blood'],headArmor:'white-mask',pvp:true,
  bloodProcConfirmed:true,bloodSecondsElapsed:0});
 assert.equal(x.multiplier,1.1872);
});
test('Poison/Rot activates Kindred, Mushroom Crown and active-slot Poisoned Hand, with different durations',()=>{
 const args={talismans:['kindred-rot'],headArmor:'mushroom-crown',poisonedHandInActiveSlot:true,
  poisonOrRotProcConfirmed:true};
 const x=run({...args,poisonSecondsElapsed:5});
 assert.equal(x.multiplier,1.419);
 assert.equal(x.active.length,3);
 const later=run({...args,poisonSecondsElapsed:25});
 assert.equal(later.multiplier,1.075);
 assert.equal(later.active.length,1);
 assert.equal(later.inactive.length,2);
 assert.equal(run({...args,poisonSecondsElapsed:30}).multiplier,1);
});
test('poison and blood events are independent; no proc means no effect, simultaneous events multiply',()=>{
 const c={talismans:['lord-blood','kindred-rot'],headArmor:'white-mask'};
 assert.equal(run({...c,bloodProcConfirmed:true,bloodSecondsElapsed:2}).multiplier,1.32);
 assert.equal(run({...c,poisonOrRotProcConfirmed:true,poisonSecondsElapsed:2}).multiplier,1.2);
 assert.equal(run({...c,bloodProcConfirmed:true,bloodSecondsElapsed:2,
  poisonOrRotProcConfirmed:true,poisonSecondsElapsed:2}).multiplier,1.584);
});
test('false triggered-event inputs, empty time, invalid elapsed and head combinations rejected',()=>{
 assert.throws(()=>run({bloodProcConfirmed:true}),/needs elapsed/);
 assert.throws(()=>run({poisonOrRotProcConfirmed:true}),/needs elapsed/);
 assert.throws(()=>run({bloodSecondsElapsed:0}),/without an actual confirmed proc/);
 assert.throws(()=>run({poisonSecondsElapsed:0}),/without an actual confirmed proc/);
 assert.throws(()=>run({bloodProcConfirmed:'true'}),/boolean/);
 assert.throws(()=>run({poisonedHandInActiveSlot:1}),/boolean/);
 assert.throws(()=>run({headArmor:['white-mask','mushroom-crown']}),/headpiece/);
 assert.throws(()=>run({talismans:['lord-blood','lord-blood']}),/distinct/);
 for(const v of [-0.1,301,'0',NaN,Infinity,0.0001])
  assert.throws(()=>run({bloodProcConfirmed:true,bloodSecondsElapsed:v}),/seconds/);
});
