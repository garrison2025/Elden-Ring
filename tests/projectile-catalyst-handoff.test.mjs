import test from 'node:test';import assert from 'node:assert/strict';
import {deriveProjectileMagicScaling} from '../public/src/projectile-catalyst-handoff.mjs';
import {compareProjectileSorceries} from '../public/src/sorcery-projectile-preview.mjs';
const fixture=()=>({weapons:[{name:'QA Staff',sorceryTool:true,requirements:{str:8,int:10,fai:12},attributeScaling:[['int',2]],reinforceTypeId:1,attackElementCorrectId:1,calcCorrectGraphIds:{1:1}}],reinforceTypes:{1:[{attributeScaling:{int:1}},{attributeScaling:{int:1.5}}]},attackElementCorrects:{1:{1:{int:true}}},calcCorrectGraphs:{1:[{maxVal:0,maxGrowVal:0,adjPt:1},{maxVal:100,maxGrowVal:1,adjPt:1}]}});
test('derive displayed magic scaling from current staff and attributes, never infer physical scaling',()=>{
 const root=fixture(),choice={staff:'QA Staff',stats5:[10,10,60,12,10],reinforcement:1};
 const r=deriveProjectileMagicScaling(root,choice);
 assert.equal(r.magicScaling,280);assert.equal(r.physicalScaling,null);assert.equal(r.gameClientVerified,false);
 const x=compareProjectileSorceries({intelligence:60,magicScaling:r.magicScaling,physicalScaling:0,magicDefense:100,magicNegation:0,physicalDefense:100,physicalNegation:0,rockHits:3,masteryHits:4,fpBudget:150});
 assert.equal(x.rows.length,6);assert.ok(x.excluded.some(s=>s.includes('Rock Sling')));
 assert.throws(()=>deriveProjectileMagicScaling(root,{...choice,stats5:[10,10,60,10,10]}),/requirements unmet/);
 assert.throws(()=>deriveProjectileMagicScaling(root,{...choice,reinforcement:2}),/Upgrade level/);
});
