import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateSituationalEquipmentEffects as run,previewSpecialDamage,
 SPECIAL_TALISMAN_EFFECTS as TAL,SPECIAL_CHEST_EFFECTS as ARMOR} from '../public/src/damage-special-effects.mjs';
const base={damagePerHit:300,estimatedDps:450};
test('known PvE jump + Claw + Raptor chest uses multiplicative 1.15*1.10 (not additive 25%)',()=>{
 const x=run({talismans:['claw'],chestArmor:'raptor',attackKind:'jump'});
 assert.equal(x.knownMultiplier,1.265);
 assert.equal(x.active.length,2);
 assert.equal(previewSpecialDamage(base,x).damagePerHit,379.5);
 const other=run({talismans:['claw'],chestArmor:'gravebird',attackKind:'jump'});
 assert.equal(other.knownMultiplier,1.265);
 assert.equal(run({talismans:['claw'],chestArmor:'raptor',attackKind:'normal'}).knownMultiplier,1);
});
test('PvP jump separately applies documented 7.5% Claw +5% chest armor',()=>{
 const x=run({talismans:['claw'],chestArmor:'gravebird',attackKind:'jump',pvp:true});
 assert.equal(x.knownMultiplier,1.12875);
 assert.equal(previewSpecialDamage(base,x).damagePerHit,338.625);
});
test('Axe triggers on charged heavy not charged skill or charged sorcery',()=>{
 const x=run({talismans:['axe'],attackKind:'charged-heavy'});
 assert.equal(x.knownMultiplier,1.1);
 assert.equal(run({talismans:['axe'],attackKind:'skill',charged:true}).knownMultiplier,1);
 assert.equal(run({talismans:['axe'],attackKind:'sorcery',charged:true}).knownMultiplier,1);
 const holy=run({talismans:['axe'],attackKind:'charged-heavy',pvp:true,holyDamage:true});
 assert.equal(holy.status,'PARTIAL_UNKNOWN_SPECIAL_MECHANIC');
 assert.equal(previewSpecialDamage(base,holy).damagePerHit,null);
});
test('Shard of Alexander skills only, Warrior Jar variant skill only and cannot be equipped together',()=>{
 assert.equal(run({talismans:['alexander'],attackKind:'skill'}).knownMultiplier,1.15);
 assert.equal(run({talismans:['warrior'],attackKind:'skill'}).knownMultiplier,1.1);
 assert.equal(run({talismans:['alexander'],attackKind:'normal'}).knownMultiplier,1);
 assert.throws(()=>run({talismans:['alexander','warrior'],attackKind:'skill'}),/cannot be equipped/);
});
test('two-handed stance conditional excludes paired weapons, skills and spells',()=>{
 assert.equal(run({talismans:['two-handed'],attackKind:'normal',twoHanded:true}).knownMultiplier,1.15);
 assert.equal(run({talismans:['two-handed'],attackKind:'normal',twoHanded:true,pvp:true}).knownMultiplier,1.1);
 assert.equal(run({talismans:['two-handed'],attackKind:'normal',twoHanded:true,pairedStance:true}).knownMultiplier,1);
 assert.equal(run({talismans:['two-handed'],attackKind:'skill',twoHanded:true}).knownMultiplier,1);
});
test('Godfrey eligible sorcery only: charged Comet, Night Comet and Magic Glintblade',()=>{
 for(const name of ['Comet','Night Comet','Magic Glintblade'])
  assert.equal(run({talismans:['godfrey'],attackKind:'sorcery',charged:true,spellName:name}).knownMultiplier,1.15);
 assert.equal(run({talismans:['godfrey'],attackKind:'sorcery',spellName:'Comet'}).knownMultiplier,1);
 const unknown=run({talismans:['godfrey'],attackKind:'sorcery',charged:true,spellName:'Unknown'});
 assert.equal(unknown.unverified.length,1);
 assert.equal(previewSpecialDamage(base,unknown).damagePerHit,null);
 assert.equal(run({talismans:['godfrey'],attackKind:'charged-heavy',charged:true}).knownMultiplier,1);
});
test('full-HP Ritual Sword applies to melee and sorcery only when explicitly full HP',()=>{
 assert.equal(run({talismans:['ritual'],attackKind:'sorcery',fullHp:true}).knownMultiplier,1.1);
 assert.equal(run({talismans:['ritual'],attackKind:'normal',fullHp:false}).knownMultiplier,1);
 const stacked=run({talismans:['claw','ritual'],chestArmor:'raptor',attackKind:'jump',fullHp:true});
 assert.equal(stacked.knownMultiplier,1.3915);
});
test('all inputs have hard bounds, invalid equipment never gets a partial advertised success',()=>{
 assert.equal(TAL.length,12);assert.equal(ARMOR.length,2);
 assert.throws(()=>run({talismans:['no-such-item']}),/supported talismans/);
 assert.throws(()=>run({talismans:Array(5).fill('claw')}),/at most four/);
 assert.throws(()=>run({talismans:['claw','claw']}),/different/);
 assert.throws(()=>run({chestArmor:'unknown'}),/chest armor/);
 assert.throws(()=>run({pvp:'true'}),/boolean/);
 assert.throws(()=>run({attackKind:'jump-spell'}),/category/);
 assert.throws(()=>run({spellName:'x'.repeat(100)}),/spell name/);
 assert.throws(()=>previewSpecialDamage({damagePerHit:NaN,estimatedDps:200},run()),/Compute the base/);
});
test('no effect leaves original base preview exactly unchanged',()=>{
 const x=run();const y=previewSpecialDamage(base,x);
 assert.equal(x.knownMultiplier,1);
 assert.equal(y.baseDamage,300);assert.equal(y.damagePerHit,300);
 assert.equal(y.estimatedDps,450);
});
