import test from 'node:test';import assert from 'node:assert/strict';
import {calculateBuildWeaponAr,compareBuildAttributeScenarios} from '../public/src/build-inline-ar.mjs';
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

test('known attribute scenario is separate; unmet base requirements do not certify the full build',()=>{
 const s=emptyBuildLoadout();s.weaponSlots[0].id='qa';
 const base=[10,40,10,10,10],effects={base:[10,10,10,...base],bonuses:[0,0,0,5,0,0,0,0],scenario:[10,10,10,15,40,10,10,10],status:'partial-known-effects',unknown:[{kind:'weapon'}]};
 const r=compareBuildAttributeScenarios(fixture,s,catalog,base,effects);
 assert.equal(r.base[0].total,null);assert.equal(r.preview[0].status,'calculated');
 assert.deepEqual(r.attributes,[15,40,10,10,10]);assert.equal(r.gameClientVerified,false);
 assert.equal(compareBuildAttributeScenarios(fixture,s,catalog,base,{...effects,status:'incompatible'}).preview,null);
 assert.equal(compareBuildAttributeScenarios(fixture,s,catalog,base,{...effects,scenario:null}).preview,null);
 assert.equal(compareBuildAttributeScenarios(fixture,s,catalog,[20,40,10,10,10],effects).preview,null);
 assert.equal(compareBuildAttributeScenarios(fixture,s,catalog,base,{...effects,scenario:[10,10,10,16,40,10,10,10]}).preview,null);
 assert.deepEqual(base,[10,40,10,10,10]);
});
test('catalysts are evaluated independently for each source flag including dual-purpose tools',()=>{
 const root=structuredClone(fixture);
 const w=root.weapons[0];w.sorceryTool=true;w.incantationTool=true;
 root.attackElementCorrects[1][1]={str:true};root.attackElementCorrects[1][4]={str:true};
 w.calcCorrectGraphIds[1]=1;w.calcCorrectGraphIds[4]=1;
 const s=emptyBuildLoadout();s.weaponSlots[0].id='qa';
 const r=calculateBuildWeaponAr(root,s,catalog,[20,40,10,10,10])[0];
 assert.equal(r.catalysts.length,2);assert.ok(r.catalysts.every(x=>x.scaling>100));
 assert.deepEqual(r.catalysts.map(x=>x.label),['Sorcery','Incantation']);
 const bad=calculateBuildWeaponAr(root,s,catalog,[10,40,10,10,10])[0];
 assert.ok(bad.catalysts.every(x=>x.scaling===null));
});