import test from 'node:test';import assert from 'node:assert/strict';
import {calculateBuildWeaponAr} from '../public/src/build-inline-ar.mjs';
import {emptyBuildLoadout} from '../public/src/build-loadout.mjs';
const attrs={str:1,dex:1,int:1,fai:1,arc:1};
const fixture={weapons:[{name:'QA blade',weaponName:'QA blade',affinityId:0,attack:[[0,100]],attributeScaling:[['str',.5]],requirements:{str:12},reinforceTypeId:1,attackElementCorrectId:1,calcCorrectGraphIds:{0:1}},{name:'QA Keen blade',weaponName:'QA blade',affinityId:2,attack:[[0,90]],attributeScaling:[['dex',.7]],requirements:{str:12},reinforceTypeId:1,attackElementCorrectId:2,calcCorrectGraphIds:{0:1}}],reinforceTypes:{1:[{attack:{0:1},attributeScaling:attrs},{attack:{0:1.1},attributeScaling:attrs}]},attackElementCorrects:{1:{0:{str:true}},2:{0:{dex:true}}},calcCorrectGraphs:{1:[{maxVal:0,maxGrowVal:0,adjPt:1},{maxVal:99,maxGrowVal:1,adjPt:1}]}};
const catalog={weapons:[{id:'qa',name:'QA blade'}]};
test('per-slot exact variant and upgrade, requirements and defaults, no summed loadout AR',()=>{
 const s=emptyBuildLoadout();s.weaponSlots[0].id='qa';s.weaponSlots[1]={id:'qa',manualWeight:'',settings:{variant:'QA Keen blade',upgrade:1,twoHanded:true}};
 const rows=calculateBuildWeaponAr(fixture,s,catalog,[20,40,10,10,10]);
 assert.equal(rows.length,2);assert.equal(rows[0].status,'calculated');assert.equal(rows[0].defaulted,true);assert.equal(rows[0].upgrade,0);assert.equal(rows[1].variant,'QA Keen blade');assert.equal(rows[1].upgrade,1);assert.equal(rows[1].grip,'2H');assert.ok(rows[1].total>0);assert.equal(rows[1].gameClientVerified,false);
 assert.equal(calculateBuildWeaponAr(fixture,s,catalog,[10,40,10,10,10])[0].total,null);
 s.weaponSlots[1].settings.upgrade=25;assert.equal(calculateBuildWeaponAr(fixture,s,catalog,[20,40,10,10,10])[1].status,'unavailable');
 s.weaponSlots[1].settings.variant='wrong family';assert.equal(calculateBuildWeaponAr(fixture,s,catalog,[20,40,10,10,10])[1].total,null);
});
