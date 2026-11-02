import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateSituationalEquipmentEffects as run,previewSpecialDamage,
 SPECIAL_AURA_BUFFS as AURA,SPECIAL_BODY_BUFFS as BODY}
 from '../public/src/damage-special-effects.mjs';
const perType=Object.freeze(['physical','magic','fire','lightning','holy'].map(type=>
 ({type,afterNegation:type==='physical'||type==='magic'?175:0})));
const base={damagePerHit:350,estimatedDps:700,perType};
test('golden vow incantation aura + Flame Grant Me Strength body buff are independently restricted to correct channels',()=>{
 const x=run({auraBuff:'vow-incantation',bodyBuff:'flame-grant'});
 assert.equal(x.knownMultiplier,1.15);
 assert.equal(x.channelMultipliers.physical,1.38);
 assert.equal(x.channelMultipliers.fire,1.38);
 assert.equal(x.channelMultipliers.magic,1.15);
 assert.equal(x.active.length,2);
 const r=previewSpecialDamage(base,x);
 assert.equal(r.damagePerHit,442.75);
 assert.equal(r.estimatedDps,885.5);
 assert.equal(r.baseDamage,350);
});
test('Golden Vow incantation and skill variants are numerically distinct, non-stacking aura choices',()=>{
 assert.equal(AURA.length,2);assert.equal(BODY.length,2);
 assert.equal(run({auraBuff:'vow-incantation'}).knownMultiplier,1.15);
 assert.equal(run({auraBuff:'vow-skill'}).knownMultiplier,1.115);
 assert.equal(run({auraBuff:'vow-incantation',pvp:true}).knownMultiplier,1.075);
 assert.equal(run({auraBuff:'vow-skill',pvp:true}).knownMultiplier,1.025);
 assert.throws(()=>run({auraBuff:'vow-vow'}),/aura buff/);
});
test('Flame Grant Me Strength vs Exalted Flesh: two exclusive body choices and different fire applicability',()=>{
 const f=run({bodyBuff:'flame-grant'}),e=run({bodyBuff:'exalted-flesh'});
 assert.equal(f.channelMultipliers.physical,1.2);
 assert.equal(f.channelMultipliers.fire,1.2);
 assert.equal(e.channelMultipliers.physical,1.2);
 assert.equal(e.channelMultipliers.fire,1);
 assert.equal(e.channelMultipliers.magic,1);
 assert.equal(run({bodyBuff:'flame-grant',pvp:true}).channelMultipliers.fire,1.15);
 assert.throws(()=>run({bodyBuff:'flame-grant,exalted-flesh'}),/body buff/);
});
test('physical-only body buff refuses to invent a final number without base channel breakdown',()=>{
 const x=run({bodyBuff:'exalted-flesh'});
 assert.equal(previewSpecialDamage({damagePerHit:350,estimatedDps:700},x).status,'MISSING_BASE_DAMAGE_CHANNELS');
 assert.equal(previewSpecialDamage({damagePerHit:350,estimatedDps:700},x).damagePerHit,null);
});
test('jump talisman, chest and aura and physical-only body multiply per channel, not add percent bonuses',()=>{
 const x=run({talismans:['claw'],chestArmor:'raptor',attackKind:'jump',
  auraBuff:'vow-incantation',bodyBuff:'flame-grant'});
 assert.equal(x.knownMultiplier,1.45475); // Claw 1.15 * Raptor 1.1 * Vow 1.15
 assert.equal(x.channelMultipliers.physical,1.7457);
 assert.equal(x.channelMultipliers.magic,1.45475);
 const r=previewSpecialDamage(base,x);
 assert.equal(r.damagePerHit,560.07875);
});
test('v1.17 aura/body preview does not elevate any observed source hit or real DPS parity',()=>{
 const x=run({bodyBuff:'exalted-flesh',auraBuff:'vow-skill',pvp:true});
 assert.equal(x.generalGameParity,false);
 assert.equal(x.active.length,2);
 assert.equal(x.channelMultipliers.physical,1.17875);
 assert.equal(x.channelMultipliers.magic,1.025);
});
