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

test('player-facing A/B page isolates exact one enemy axis, no source-site or game-client certification',async()=>{
 const {readFileSync}=await import('node:fs');
 const html=readFileSync(new URL('../public/damage-calculator/index.html',import.meta.url),'utf8');
 const app=readFileSync(new URL('../public/src/damage-reference-app.mjs',import.meta.url),'utf8');
 const css=readFileSync(new URL('../public/assets/damage-reference.css',import.meta.url),'utf8');
 for(const id of ['damage-defense-axis','damage-axis-channel','damage-axis-alternative',
  'damage-axis-run','damage-axis-feedback','damage-axis-results',
  'damage-axis-rows','damage-axis-before','damage-axis-after','damage-axis-delta']){
  assert.equal(html.split('id="'+id+'"').length-1,1,id);
 }
 assert.match(html,/id="damage-axis-results" hidden/);
 assert.match(html,/current manually entered AR/);
 assert.match(html,/not a replacement for original in-game hit screenshots/);
 assert.match(app,/compareSingleDefenseAxis\(config\(\)/);
 assert.match(app,/function invalidateDefenseAxis\(\)/);
 assert.match(app,/function render\(\)\{[\s\S]*?invalidateDefenseAxis\(\)/);
 assert.match(css,/\.damage-axis-table-wrap\{max-width:100%;overflow-x:auto/);
 assert.doesNotMatch(app,/fetch\([^)]*damage-defense-axis/);
});

test('inactive physical defense is also validated, not skipped because current physical style uses Slash',()=>{
 const s=make('slash');s.enemy.physical.defense='bad-data';
 assert.throws(()=>compareSingleDefenseAxis(s,{channel:'physical',alternativeDefense:150}),/Original physical defense/);
 s.enemy.physical.defense='100';
 assert.throws(()=>compareSingleDefenseAxis(s,{channel:'physical',alternativeDefense:'-1'}),/Alternative physical defense/);
 assert.throws(()=>compareSingleDefenseAxis(s,{channel:'physical',alternativeDefense:'100.1234'}),/Alternative physical defense/);
 assert.equal(compareSingleDefenseAxis(s,{channel:'physical',alternativeDefense:'150'}).deltaHit,0);
});
