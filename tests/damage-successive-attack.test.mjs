import test from 'node:test';
import assert from 'node:assert/strict';
import {CONSECUTIVE_ATTACK_TIERS,evaluateConsecutiveAttackBonus as evalTier}
 from '../public/src/damage-successive-attack.mjs';
import {calculateSituationalEquipmentEffects as run,previewSpecialDamage}
 from '../public/src/damage-special-effects.mjs';
import {reviewTalismanLoadoutCompatibility} from '../public/src/talisman-loadout-compatibility.mjs';
const names=['winged','rotten-winged','millicent','thorny'];
const buffs=Object.fromEntries(CONSECUTIVE_ATTACK_TIERS.map(x=>[x.id,x.factors]));
test('four source-backed successive-hit tables have three levels plus baseline, no auto-inference from attack counts',()=>{
 assert.deepEqual(CONSECUTIVE_ATTACK_TIERS.map(x=>x.id),names);
 assert.deepEqual(buffs.winged,[1,1.03,1.05,1.10]);
 assert.deepEqual(buffs['rotten-winged'],[1,1.06,1.08,1.13]);
 assert.deepEqual(buffs.millicent,[1,1.04,1.06,1.11]);
 assert.deepEqual(buffs.thorny,[1,1.09,1.13,1.20]);
 assert.equal(evalTier({talismans:['winged'],tier:0}).multiplier,1);
 assert.equal(evalTier({talismans:['winged'],tier:1}).multiplier,1.03);
 assert.equal(evalTier({talismans:['winged'],tier:2}).multiplier,1.05);
 assert.equal(evalTier({talismans:['winged'],tier:3}).multiplier,1.1);
});
test('selected but inactive Thorny Tear does not get any damage bonus; active flask and confirmed tier are required',()=>{
 assert.equal(evalTier({tier:3,thornyActive:false}).multiplier,1);
 assert.equal(evalTier({tier:0,thornyActive:true}).multiplier,1);
 assert.equal(evalTier({tier:3,thornyActive:true}).multiplier,1.2);
 assert.equal(run({consecutiveTier:3}).knownMultiplier,1);
 assert.equal(run({consecutiveTier:3,thornyActive:true}).knownMultiplier,1.2);
});
test('Winged and Rotten family are mutually exclusive in Damage and Build, Millicent can coexist',()=>{
 assert.throws(()=>run({talismans:['winged','rotten-winged'],consecutiveTier:3}),/cannot be equipped/);
 const conflict=reviewTalismanLoadoutCompatibility(['Winged Sword Insignia','Rotten Winged Sword Insignia','','']);
 assert.equal(conflict.status,'UNWEARABLE');
 const coexist=reviewTalismanLoadoutCompatibility(['Rotten Winged Sword Insignia',"Millicent's Prosthesis",'','']);
 assert.equal(coexist.conflicts.length,0);
});
test('Rotten + Millicent + Thorny stack when tier 3 confirmed AND AR includes +5 DEX',()=>{
 const x=run({talismans:['rotten-winged','millicent'],thornyActive:true,
  consecutiveTier:3,arIncludesMillicentDexBonus:true});
 assert.equal(x.knownMultiplier,1.50516); // normalized to 8 decimal places
 assert.equal(x.active.length,3);
 assert.equal(x.unverified.length,0);
 const r=previewSpecialDamage({damagePerHit:100,estimatedDps:200},x);
 assert.equal(r.damagePerHit,150.516);
 assert.equal(r.estimatedDps,301.032);
});
test('Millicent +5 Dex passive always requires confirmed corrected AR; without it adjusted damage MUST be suppressed',()=>{
 for(const tier of [0,1,3]){
  const x=run({talismans:['millicent'],consecutiveTier:tier});
  assert.equal(x.unverified.length,1);
  assert.match(x.unverified[0].reason,/\+5 Dexterity/);
  assert.equal(previewSpecialDamage({damagePerHit:100,estimatedDps:200},x).damagePerHit,null);
 }
 const y=run({talismans:['millicent'],arIncludesMillicentDexBonus:true,consecutiveTier:0});
 assert.equal(y.unverified.length,0);
 assert.equal(y.knownMultiplier,1);
});
test('invalid manual tier and nonboolean activation are rejected, not silently clamped',()=>{
 for(const tier of [-1,4,0.5,'3',NaN])
  assert.throws(()=>run({consecutiveTier:tier}),/tier/i);
 assert.throws(()=>run({thornyActive:'true'}),/boolean/);
 assert.throws(()=>run({arIncludesMillicentDexBonus:1}),/boolean/);
 assert.throws(()=>evalTier({talismans:['unknown'],tier:0}),/Unsupported/);
});
test('new tier bonus compounds with existing jump/chest/aura/body per-type support without modifying base formula',()=>{
 const x=run({talismans:['winged','claw'],consecutiveTier:2,
  attackKind:'jump',chestArmor:'raptor',auraBuff:'vow-incantation',
  bodyBuff:'flame-grant'});
 assert.equal(x.knownMultiplier,Math.round(1.05*1.15*1.1*1.15*1e8)/1e8);
 assert.equal(x.channelMultipliers.fire,Math.round(1.05*1.15*1.1*1.15*1.2*1e8)/1e8);
 assert.equal(x.channelMultipliers.magic,x.knownMultiplier);
});
