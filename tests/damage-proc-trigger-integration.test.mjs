import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calculateSituationalEquipmentEffects as effects,previewSpecialDamage}
 from '../public/src/damage-special-effects.mjs';
const file=p=>readFileSync(new URL('../public/'+p,import.meta.url),'utf8');
test('proc effect integration multiplies conditional source bonuses without altering base inputs',()=>{
 const x=effects({talismans:['lord-blood'],headArmor:'white-mask',
  bloodProcConfirmed:true,bloodSecondsElapsed:10});
 assert.equal(x.knownMultiplier,1.32);
 assert.equal(x.triggered.active.length,2);
 assert.equal(previewSpecialDamage({damagePerHit:100,estimatedDps:100},x).damagePerHit,132);
 assert.equal(effects({talismans:['lord-blood'],headArmor:'white-mask'}).knownMultiplier,1);
});
test('pvp versus pve, independent blood and poison events and poison hand 30sec are wired',()=>{
 const x=effects({talismans:['lord-blood','kindred-rot'],headArmor:'mushroom-crown',
  poisonedHandInActiveSlot:true,bloodProcConfirmed:true,bloodSecondsElapsed:2,
  poisonOrRotProcConfirmed:true,poisonSecondsElapsed:29,pvp:true});
 assert.equal(x.triggered.active.length,2);
 assert.equal(x.knownMultiplier,1.12*1.05);
 assert.equal(effects({talismans:['lord-blood'],headArmor:'white-mask',
  bloodProcConfirmed:true,bloodSecondsElapsed:5,pvp:true}).knownMultiplier,1.1872);
});
test('URL supports safe affirmative evidence but never automatically uses status buildup result',()=>{
 const app=file('src/damage-reference-app.mjs'),html=file('damage-calculator/index.html');
 for(const id of ['damage-special-head','damage-special-poisoned-hand','damage-special-blood-confirmed',
  'damage-special-poison-confirmed','damage-special-blood-elapsed','damage-special-poison-elapsed'])
  assert.match(html,new RegExp('id="'+id+'"'));
 for(const x of ['shead','sphand','sbproc','sbtime','spproc','sptime'])assert.ok(app.includes("'"+x+"'"),x);
 assert.match(html,/never automatically activates/);
 assert.match(app,/bloodProcConfirmed:/);
 assert.match(app,/poisonOrRotProcConfirmed:/);
 assert.match(app,/bloodSecondsElapsed:/);
 assert.match(app,/poisonSecondsElapsed:/);
 assert.doesNotMatch(app,/estimateFirstStatusProc\([^]*calculateSituationalEquipmentEffects/);
});
test('Build transfers head equipment and source talismans but no proc confirmation',()=>{
 const build=file('src/build-loadout-app.mjs');
 assert.match(build,/headByName/);
 assert.match(build,/if\(head\)link\.searchParams\.set\('shead',head\)/);
 assert.match(build,/Selecting a bleed\/poison talisman or head armor NEVER assumes a status proc has occurred/);
 assert.doesNotMatch(build,/link\.searchParams\.set\('sbproc'/);
});
