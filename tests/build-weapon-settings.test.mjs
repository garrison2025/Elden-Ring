import test from 'node:test';import assert from 'node:assert/strict';
import {emptyBuildLoadout,validateBuildLoadout,encodeBuildLoadout,decodeBuildLoadout} from '../public/src/build-loadout.mjs';
import {normalizeWeaponSettings,makeBuildWeaponSettingsUrl} from '../public/src/build-weapon-settings.mjs';
test('optional settings survive draft and share roundtrip without changing old defaults',()=>{
 const a=emptyBuildLoadout();assert.deepEqual(validateBuildLoadout(a),a);
 a.weaponSlots[0]={id:'uchi',manualWeight:'',settings:{variant:'Keen Uchigatana',upgrade:17,twoHanded:true}};
 assert.deepEqual(decodeBuildLoadout(encodeBuildLoadout(a)),a);
 const u=new URL(makeBuildWeaponSettingsUrl('Uchigatana',[20,40,10,10,10],a.weaponSlots[0].settings),'https://example.invalid/build-planner/');
 assert.equal(u.searchParams.get('draft'),'1');assert.equal(u.searchParams.get('variant'),'Keen Uchigatana');assert.equal(u.searchParams.get('upgrade'),'17');assert.equal(u.searchParams.get('grip'),'2h');
 assert.equal(normalizeWeaponSettings({variant:'',upgrade:null,twoHanded:false},''),undefined);
});
test('reject unknown or malformed settings and empty slot settings',()=>{
 for(const x of [{upgrade:26},{upgrade:'10'},{variant:'<bad>'},{twoHanded:'true'},{unknown:1}])assert.throws(()=>normalizeWeaponSettings(x,'uchi'),RangeError);
 assert.throws(()=>normalizeWeaponSettings({upgrade:0},''),/Choose a weapon/);
});
