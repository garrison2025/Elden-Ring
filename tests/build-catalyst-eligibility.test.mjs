import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateCommunityCatalog} from '../public/src/community-weapons.mjs';
import {makeBuildCatalystCompareUrl,screenHistoricalCatalysts} from '../public/src/build-catalyst-eligibility.mjs';
import {parseBuildIncantationContext,makeReturnToBuildUrl} from '../public/src/spell-build-handoff.mjs';
const catalog=validateCommunityCatalog(JSON.parse(readFileSync(
 new URL('../public/data/community-weapon-catalog.json',import.meta.url),'utf8')));
const base='https://eldenringcalculator.com/build-planner/';
const character={origin:'Confessor',stats:[15,13,10,12,12,9,20,9],
 ownsTarnishedPack:false,ownsSote:false};
const find=(rows,name)=>rows.find(x=>x.name===name);
test('character handoff round trips all eight original attributes and flags, no fictional spell/buff/weapon',()=>{
 const url=new URL(makeBuildCatalystCompareUrl(base,character));
 assert.equal(url.pathname,'/spell-scaling-calculator/');
 assert.deepEqual([...url.searchParams.keys()],['origin','stats']);
 const context=parseBuildIncantationContext(url.search);
 assert.equal(context.status,'valid');
 assert.deepEqual([...context.stats],character.stats);
 const returning=new URL(makeReturnToBuildUrl(url.href,context));
 assert.equal(returning.pathname,'/build-planner/');
 assert.deepEqual([...returning.searchParams.keys()],['origin','stats']);
 assert.equal(returning.searchParams.get('stats'),character.stats.join(','));
 assert.throws(()=>makeBuildCatalystCompareUrl(base,{...character,stats:[10,10,10,10,10,10,10,10]}),
  /minimum|must|below|Confessor/i);
 const extras=new URL(makeBuildCatalystCompareUrl(base,{...character,ownsSote:true}));
 assert.equal(extras.searchParams.get('sote'),'1');
 assert.equal(extras.searchParams.has('scaling'),false);
 assert.equal(extras.searchParams.has('weapon'),false);
});
test('real 487-row catalog contains 12 seals and 20 staffs; source requirements are conservative',()=>{
 const view=screenHistoricalCatalysts(catalog,{stats5:[12,12,9,20,9]});
 assert.equal(view.rows.length,32);
 assert.equal(view.countedSeals,12);
 assert.equal(view.countedStaffs,20);
 assert.equal(view.note.includes('not current'),false); // claim is uppercase NOT current-game verification
 const finger=find(view.rows,'Finger Seal');
 assert.equal(finger.family,'Sacred Seal');
 assert.deepEqual([...finger.requirements],[4,0,0,10,0]);
 assert.equal(finger.status,'SOURCE_REQUIREMENTS_MET');
 assert.equal(finger.gameClientVerified,false);
 const golden=find(view.rows,'Golden Order Seal');
 assert.equal(golden.status,'BELOW_REQUIREMENTS');
 assert.deepEqual([...golden.missing],[{attribute:'INT',points:8}]);
 assert.equal(find(view.rows,'Erdtree Seal').status,'BELOW_REQUIREMENTS');
 assert.equal(find(view.rows,'Meteorite Staff').status,'BELOW_REQUIREMENTS');
 assert.equal(find(view.rows,'Dryleaf Seal').status,'DLC_LOCKED');
 assert.equal(find(view.rows,'Maternal Staff').status,'DLC_LOCKED');
 assert.match(view.note,/no 1\.5× Strength two-hand shortcut/);
 assert.equal(view.rows.some(x=>Object.hasOwn(x,'incantScaling')),false);
 assert.equal(view.rows.some(x=>Object.hasOwn(x,'estimatedSpellDamage')),false);
});
test('strong Faith/Int gives only source equipment requirements, never invented scaling',()=>{
 const view=screenHistoricalCatalysts(catalog,{stats5:[10,10,60,60,22],allowSote:true,onlyEligible:true});
 assert.ok(view.rows.length>12);
 assert.equal(find(view.rows,'Erdtree Seal').status,'SOURCE_REQUIREMENTS_MET');
 assert.equal(find(view.rows,'Golden Order Seal').status,'SOURCE_REQUIREMENTS_MET');
 assert.equal(find(view.rows,'Maternal Staff').status,'SOURCE_REQUIREMENTS_MET');
 const seals=screenHistoricalCatalysts(catalog,{stats5:[10,10,60,60,22],allowSote:true,
  family:'Sacred Seal',onlyEligible:true});
 assert.ok(seals.rows.every(x=>x.family==='Sacred Seal'));
 assert.equal(seals.rows.length,12);
 const staffs=screenHistoricalCatalysts(catalog,{stats5:[10,10,60,60,22],allowSote:true,
  family:'Glintstone Staff'});
 assert.equal(staffs.rows.length,20);
});
test('invalid source membership, state and attribute boundaries fail closed',()=>{
 for(const stats5 of [[10,10,10,10],[0,10,10,10,10],
  [10,10,100,10,10],[10,10,Number.NaN,10,10],
  ['10',10,10,10,10]])
  assert.throws(()=>screenHistoricalCatalysts(catalog,{stats5}),/five actual character stats/i);
 assert.throws(()=>screenHistoricalCatalysts(catalog,{stats5:[10,10,10,10,10],family:'misc'}),/unsupported/i);
 assert.throws(()=>screenHistoricalCatalysts(catalog,{stats5:[10,10,10,10,10],allowSote:'1'}),/unsupported/i);
 assert.throws(()=>screenHistoricalCatalysts({weapons:[],meta:{count:0}},{stats5:[10,10,10,10,10]}),/487-entry/i);
});
