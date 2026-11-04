import test from 'node:test';
import assert from 'node:assert/strict';
import {compareSingleDefenseAxis} from '../public/src/damage-defense-axis.mjs';
import {calculateManualDamage,ENEMY_TYPES} from '../public/src/damage-reference-model.mjs';
const make=(physicalType='slash',ar=376,defense=100)=>({
 attack:{physical:ar,magic:0,fire:0,lightning:0,holy:0},physicalType,
 enemy:Object.fromEntries(ENEMY_TYPES.map(k=>[k,{defense,negation:0}])),
 motionValue:100,damageMultiplier:1,afterNegationMultiplier:1,attacksPerSecond:1
});
test('one controlled Slash-defense change recomputes only physical slash channel',()=>{
 const scene=make();
 const original=JSON.stringify(scene);
 const r=compareSingleDefenseAxis(scene,{channel:'slash',alternativeDefense:150});
 assert.equal(JSON.stringify(scene),original,'Never mutate user input');
 assert.equal(r.originalDefense,100);assert.equal(r.alternativeDefense,150);
 assert.equal(r.channel,'slash');assert.equal(r.active,true);
 assert.equal(r.rows.find(x=>x.type==='physical').defenseType,'slash');
 assert.equal(r.rows.filter(x=>x.delta!==0).length,1);
 assert.ok(r.deltaHit<0);assert.equal(r.changedExactlyOneDefenseField,true);
 assert.equal(r.baselineHit,calculateManualDamage(scene).damagePerHit);
 assert.equal(r.alternativeHit,calculateManualDamage({...scene,enemy:{
  ...scene.enemy,slash:{defense:150,negation:0}}}).damagePerHit);
 for(const flag of ['gameClientVerified','externalWebsiteControlCausalityVerified','gameVersionCertified'])
  assert.equal(r[flag],false);
});
test('generic Physical slider does not alter explicit Slash attack; edited physical attack changes instead',()=>{
 const src=make();
 const inactive=compareSingleDefenseAxis(src,{channel:'physical',alternativeDefense:150});
 assert.equal(inactive.active,false);assert.equal(inactive.deltaHit,0);
 assert.match(inactive.note,/EXPECTED in the LOCAL model/);
 const standard=compareSingleDefenseAxis(make('physical'),{channel:'physical',alternativeDefense:150});
 assert.equal(standard.active,true);assert.ok(standard.deltaHit<0);
});
test('split physical plus magic routes each element independently with zero unrelated-channel impact',()=>{
 const scene=make();scene.attack.magic=150;
 const magic=compareSingleDefenseAxis(scene,{channel:'magic',alternativeDefense:200});
 assert.equal(magic.active,true);
 assert.equal(magic.rows.find(x=>x.type==='physical').delta,0);
 assert.ok(magic.rows.find(x=>x.type==='magic').delta<0);
 const slash=compareSingleDefenseAxis(scene,{channel:'slash',alternativeDefense:200});
 assert.equal(slash.rows.find(x=>x.type==='magic').delta,0);
});
test('unrelated impact, zero AR, same-defense and stronger negative negation remain safe and unverified',()=>{
 const zero=compareSingleDefenseAxis(make('slash',0),{channel:'slash',alternativeDefense:150});
 assert.equal(zero.active,false);assert.equal(zero.deltaHit,0);
 const same=compareSingleDefenseAxis(make(),{channel:'slash',alternativeDefense:100});
 assert.equal(same.deltaHit,0);assert.equal(same.active,true);
 const src=make();src.enemy.slash.negation=-50;
 const vulnerability=compareSingleDefenseAxis(src,{channel:'slash',alternativeDefense:150});
 assert.ok(vulnerability.deltaHit<0);
});
test('invalid user axes, alternate defenses, and malformed baseline fail closed',()=>{
 const scene=make();
 for(const axis of ['other','constructor','',null]){
  assert.throws(()=>compareSingleDefenseAxis(scene,{channel:axis,alternativeDefense:150}),RangeError);
 }
 for(const value of ['','NaN','1e5','-1',-1,Infinity,NaN,100000.001,100.12345]){
  assert.throws(()=>compareSingleDefenseAxis(scene,{channel:'slash',alternativeDefense:value}),RangeError);
 }
 assert.throws(()=>compareSingleDefenseAxis({...scene,attack:{physical:'broken'}},{
  channel:'slash',alternativeDefense:150}),RangeError);
});
