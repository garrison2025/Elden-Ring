import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectPinnedV117Catalyst,comparePinnedV117Catalysts}
 from '../public/src/v117-catalyst-scaling.mjs';
const stats5=[10,10,40,30,12];
const mk=()=>({
 weapons:[
  {name:'Finger Seal',incantationTool:true,requirements:{str:4,fai:10},
   attributeScaling:[['fai',0.5]],reinforceTypeId:7,attackElementCorrectId:4,
   calcCorrectGraphIds:{'4':0}},
  {name:'Golden Order Seal',incantationTool:true,requirements:{int:17,fai:17},
   attributeScaling:[['int',0.5],['fai',0.3]],reinforceTypeId:7,
   attackElementCorrectId:8,calcCorrectGraphIds:{'4':0}},
  {name:"Astrologer's Staff",sorceryTool:true,requirements:{str:7,int:16},
   attributeScaling:[['int',0.6]],reinforceTypeId:7,attackElementCorrectId:5,
   calcCorrectGraphIds:{'1':0}},
  {name:'Numeric correction Seal',incantationTool:true,requirements:{fai:10},
   attributeScaling:[['fai',0.5]],reinforceTypeId:7,attackElementCorrectId:9,
   calcCorrectGraphIds:{'4':0}}
 ],
 reinforceTypes:{'7':[
  {attributeScaling:{int:1,fai:1}},
  {attributeScaling:{int:2,fai:2}}
 ]},
 calcCorrectGraphs:{'0':[
  {maxVal:0,maxGrowVal:0,adjPt:1},
  {maxVal:100,maxGrowVal:1,adjPt:1}
 ]},
 attackElementCorrects:{
  '4':{'4':{fai:true}},'8':{'4':{int:true,fai:true}},
  '5':{'1':{int:true}},'9':{'4':{fai:0.1}}
 }
});
const request=(name,family='Sacred Seal',reinforcement=0,stats=stats5)=>({
 name,family,stats5:stats,reinforcement
});
test('pinned source computes Holy-channel single-stat seal, with exact source floor',()=>{
 const root=mk();
 const result=inspectPinnedV117Catalyst(root,request('Finger Seal'));
 assert.equal(result.status,'PINNED_V117_SOURCE_DERIVED');
 assert.equal(result.scaling,115); // FAI30: 100*(1+0.5*0.3)=115
 assert.ok(Math.abs(result.rawScaling-115)<1e-8,'unrounded floating source result is within machine precision');
 assert.equal(result.sourceDamageChannel,'4');
 assert.equal(result.gameClientVerified,false);
 assert.equal(result.damageOrHealVerified,false);
 assert.equal(result.contributions.length,1);
 assert.equal(result.contributions[0].attribute,'FAI');
 assert.equal(inspectPinnedV117Catalyst(root,request('Finger Seal','Sacred Seal',1)).scaling,130);
});
test('hybrid seal sums real independent source corrections, no imaginary faith-only curve',()=>{
 const r=inspectPinnedV117Catalyst(mk(),request('Golden Order Seal'));
 assert.equal(r.scaling,129); // INT40 *.5=.20, FAI30 *.3=.09
 assert.equal(r.sourceDamageChannel,'4');
 assert.deepEqual(r.contributions.map(x=>x.attribute),['INT','FAI']);
 assert.equal(r.upgradeMax,1);
});
test('staff always reads magic-channel 1, not seal holy-channel 4',()=>{
 const r=inspectPinnedV117Catalyst(mk(),request("Astrologer's Staff",'Glintstone Staff',0));
 assert.equal(r.scaling,124); // INT40 * .6
 assert.equal(r.sourceDamageChannel,'1');
 assert.equal(r.label,'Sorcery Scaling');
 assert.equal(r.gameClientVerified,false);
});
test('source numeric correction and displayed floor guard against floating drift',()=>{
 const v=inspectPinnedV117Catalyst(mk(),request('Numeric correction Seal'));
 assert.equal(v.scaling,103); // 0.1 * reinforcement1 * FAI 0.3 = +0.03
 assert.equal(v.contributions[0].elementCorrection,0.1);
});
test('unmet catalyst requirements fail closed instead of manufacturing penalty-scaled values',()=>{
 const value=inspectPinnedV117Catalyst(mk(),request('Golden Order Seal','Sacred Seal',0,[10,10,9,30,10]));
 assert.equal(value.status,'UNMET_REQUIREMENTS');
 assert.equal(value.scaling,null);
 assert.deepEqual(value.missing,[{attribute:'INT',points:8}]);
 assert.match(value.warning,/penalty/i);
});
test('invalid source upgrade, malformed graph and unexpected cross-attribute flags fail closed',()=>{
 assert.throws(()=>inspectPinnedV117Catalyst(mk(),request('Finger Seal','Sacred Seal',25)),/Upgrade level/i);
 assert.throws(()=>inspectPinnedV117Catalyst(mk(),request('Finger Seal','Glintstone Staff',0)),/absent/i);
 assert.throws(()=>inspectPinnedV117Catalyst(mk(),request('Finger Seal','Sacred Seal',0,[10,10,99.5,30,12])),/five exact/i);
 const malformed=mk();malformed.attackElementCorrects['4']['4'].badAttribute=true;
 assert.throws(()=>inspectPinnedV117Catalyst(malformed,request('Finger Seal')),/Unsupported source/i);
 const graph=mk();graph.calcCorrectGraphs['0'][1].maxVal=0;
 assert.throws(()=>inspectPinnedV117Catalyst(graph,request('Finger Seal')),/Malformed pinned/i);
 const missing=mk();delete missing.reinforceTypes['7'][0].attributeScaling.fai;
 assert.throws(()=>inspectPinnedV117Catalyst(missing,request('Finger Seal')),/Missing source scaling coefficient/i);
});
test('A/B comparison is same-family, same-character and never a damage ranking',()=>{
 const root=mk();
 const r=comparePinnedV117Catalysts(root,request('Finger Seal'),request('Golden Order Seal'));
 assert.equal(r.status,'PINNED_V117_SOURCE_DERIVED_COMPARISON');
 assert.equal(r.difference,14);
 assert.equal(r.relativePercent,12.17);
 assert.equal(r.gameClientVerified,false);
 assert.match(r.note,/NOT compare spell damage/i);
 assert.throws(()=>comparePinnedV117Catalysts(root,request('Finger Seal'),request("Astrologer's Staff",'Glintstone Staff',0)),/same source family/i);
 assert.throws(()=>comparePinnedV117Catalysts(root,request('Finger Seal'),request('Finger Seal')),/different catalyst/i);
 const unmet=comparePinnedV117Catalysts(root,
  request('Finger Seal','Sacred Seal',0,[10,10,9,30,12]),
  request('Golden Order Seal','Sacred Seal',0,[10,10,9,30,12]));
 assert.equal(unmet.difference,null);
 assert.equal(unmet.status,'REQUIREMENTS_UNMET');
});
