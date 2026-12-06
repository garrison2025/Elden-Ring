import test from 'node:test';
import assert from 'node:assert/strict';
import {compareSimpleSorceryEfficiency} from '../public/src/spell-efficiency.mjs';
import {calculatePinnedV117SimpleSorceryMagic} from '../public/src/v117-spell-scaling-engine.mjs';
const fixture=()=>({weapons:[{name:'Fictional Staff',sorceryTool:true,requirements:{str:10,dex:10,int:10,fai:10,arc:10},attributeScaling:[['int',1]],attackElementCorrectId:1,reinforceTypeId:1,calcCorrectGraphIds:{1:1}}],reinforceTypes:{1:[{attributeScaling:{int:1}}]},attackElementCorrects:{1:{1:{int:true}}},calcCorrectGraphs:{1:[{maxVal:0,maxGrowVal:0,adjPt:1},{maxVal:99,maxGrowVal:1,adjPt:1}]}});
const input={staff:'Fictional Staff',intelligence:60,reinforcement:0};
test('seven supported spells plus three charged modes compare a fixed FP budget',()=>{
 const r=compareSimpleSorceryEfficiency(fixture(),input,150);
 assert.equal(r.rows.length,10);assert.equal(r.excluded.length,0);
 assert.ok(r.rows.every(x=>x.casts*x.fp+x.unusedFp===150&&x.totalDamage===x.casts*x.damage&&x.damagePerFp===x.damage/x.fp));
 assert.deepEqual(r.rows.map(x=>x.damagePerFp),r.rows.map(x=>x.damagePerFp).sort((a,b)=>b-a));
});
test('all five catalyst requirements checked before a damage value is supplied',()=>{
 const root=fixture();root.weapons[0].requirements.fai=20;
 assert.equal(calculatePinnedV117SimpleSorceryMagic(root,input).damage,null);
 assert.equal(compareSimpleSorceryEfficiency(root,input,150).rows.length,0);
 assert.equal(compareSimpleSorceryEfficiency(root,{...input,faith:20},150).rows.length,10);
 assert.throws(()=>compareSimpleSorceryEfficiency(root,input,-1),/FP budget/);
});
