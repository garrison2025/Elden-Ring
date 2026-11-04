import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyBuildLoadout} from '../public/src/build-loadout.mjs';
import {SOURCED_TALISMAN_NAMES,compareIsolatedTalismanSelections,
 addObservedTalismanToBuildSlot} from '../public/src/talisman-compare-build-picker.mjs';

test('all fourteen isolated references can be compared with one another, never stacked',()=>{
 assert.equal(SOURCED_TALISMAN_NAMES.length,14);
 assert.equal(new Set(SOURCED_TALISMAN_NAMES).size,14);
 const comparison=compareIsolatedTalismanSelections('Starscourge Heirloom','Two Fingers Heirloom');
 assert.equal(comparison.gameClientCertified,false);
 assert.equal(comparison.combinationVerified,false);
 assert.equal(comparison.stats[3].a,5);
 assert.equal(comparison.stats[3].b,0);
 assert.equal(comparison.stats[3].difference,-5);
 assert.equal(comparison.stats[6].difference,5);
 assert.equal(comparison.fields.find(x=>x.label==='HP · Wretch 10').a,414);
 assert.equal(comparison.fields.find(x=>x.label==='Talisman item weight').a,0.8);
 assert.equal(comparison.fields.find(x=>x.label==='Talisman item weight').b,0.6);
 assert.equal(comparison.fields.find(x=>x.label==='Talisman item weight').difference,-0.2);
 assert.match(comparison.note,/SEPARATE|never two equipped/i);
 assert.throws(()=>compareIsolatedTalismanSelections('Starscourge Heirloom','Starscourge Heirloom'),/two different/i);
 assert.throws(()=>compareIsolatedTalismanSelections('UNKNOWN','Two Fingers Heirloom'),/fourteen/i);
});
test('adding a talisman only fills first free slot without changing saved equipment',()=>{
 const old=emptyBuildLoadout();
 old.weaponSlots[0]={id:'example-weapon-id',manualWeight:'4.5'};
 old.armorSlots[0]={name:'Example Helm',weight:'3.3',weightSource:'manual'};
 old.talismans[0]='Starscourge Heirloom';
 old.talismans[2]='Silver Scarab';
 old.spells[0]='Catch Flame';
 old.crystalTears[0]='Sample';
 old.maxEquipLoad='75';
 const snapshot=JSON.stringify(old);
 const got=addObservedTalismanToBuildSlot(old,'Two Fingers Heirloom');
 assert.equal(got.slotIndex,1);
 assert.deepEqual(got.state.talismans,['Starscourge Heirloom','Two Fingers Heirloom','Silver Scarab','']);
 assert.deepEqual(got.state.weaponSlots,old.weaponSlots);
 assert.deepEqual(got.state.armorSlots,old.armorSlots);
 assert.deepEqual(got.state.spells,old.spells);
 assert.deepEqual(got.state.crystalTears,old.crystalTears);
 assert.equal(got.state.maxEquipLoad,'75');
 assert.equal(JSON.stringify(old),snapshot,'original user draft may not be mutated');
 assert.match(got.warning,/only the item name|only the item/i);
});
test('duplicate, same-family, full-slot and already-conflicted builds reject without side effects',()=>{
 const empty=emptyBuildLoadout();
 const first=addObservedTalismanToBuildSlot(empty,"Radagon's Scarseal");
 assert.throws(()=>addObservedTalismanToBuildSlot(first.state,"Radagon's Soreseal"),/cannot equip|exclusive/i);
 assert.throws(()=>addObservedTalismanToBuildSlot(first.state,"Radagon's Scarseal"),/duplicate/i);
 const full=emptyBuildLoadout();
 full.talismans=['Starscourge Heirloom','Silver Scarab','Two Fingers Heirloom','Stargazer Heirloom'];
 assert.throws(()=>addObservedTalismanToBuildSlot(full,'Great-Jar\'s Arsenal'),/all four/i);
 const broken=emptyBuildLoadout();
 broken.talismans=["Radagon's Scarseal","Radagon's Soreseal",'',''];
 assert.throws(()=>addObservedTalismanToBuildSlot(broken,'Silver Scarab'),/existing talismans/i);
 assert.throws(()=>addObservedTalismanToBuildSlot(empty,'unverified talisman'),/fourteen/i);
 assert.deepEqual(empty.talismans,['','','','']);
});
