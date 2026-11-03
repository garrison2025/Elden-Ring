import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadTier} from '../public/src/core.mjs';
import {EQUIP_GOAL_STEP_UNITS,EQUIP_TARGETS,planEquipWeightGoals}
 from '../public/src/equip-weight-goals.mjs';
import {EQUIP_GOAL_EXAMPLES_MARKER,calculateEquipGoalExamples,
 renderEquipGoalExamples,injectEquipGoalExamples}
 from '../scripts/equip-goal-seo-content.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const find=(r,key)=>r.goals.find(x=>x.key===key);
test('a strict exact 30% / 70% / 100% boundary requires the next 0.1 step, not equality',()=>{
 assert.equal(EQUIP_GOAL_STEP_UNITS,100);
 assert.deepEqual(EQUIP_TARGETS.map(x=>x.key),['light','medium','rollable']);
 for(const [weight,max,goal,current] of [
  ['21','70','light','Medium'],
  ['49','70','medium','Heavy'],
  ['70','70','rollable','Overloaded']
 ]){
  const result=planEquipWeightGoals(weight,max);
  assert.equal(result.status,'PLAYER_INPUT_PLANNING_MATH');
  assert.equal(result.currentTier,current);
  assert.equal(result.gameClientVerified,false);
  const item=find(result,goal);
  assert.equal(item.alreadyMeetsGoal,false);
  assert.equal(item.weightToRemove,0.1);
  assert.equal(item.targetEquippedWeight,Number(weight)-0.1);
  assert.equal(item.capacityIncrease,0.1);
  assert.equal(item.requiredMaximum,Number(max)+0.1);
  assert.equal(loadTier(item.targetEquippedWeight,max).tier,
   goal==='light'?'Light':goal==='medium'?'Medium':'Heavy');
  assert.equal(loadTier(weight,item.requiredMaximum).tier,
   goal==='light'?'Light':goal==='medium'?'Medium':'Heavy');
 }
});
test('20/50 requires removing 5.1 for light or increasing maximum by 16.7, strictly',()=>{
 const result=planEquipWeightGoals('20.000','50.000');
 assert.equal(result.currentTier,'Medium');
 const item=find(result,'light');
 assert.deepEqual([item.weightToRemove,item.targetEquippedWeight,
  item.capacityIncrease,item.requiredMaximum],[5.1,14.9,16.7,66.7]);
 assert.equal(loadTier(15,50).tier,'Medium','exactly 30% does not count');
 assert.equal(loadTier(14.9,50).tier,'Light');
 assert.equal(loadTier(20,66.6).tier,'Medium');
 assert.equal(loadTier(20,66.7).tier,'Light');
 const already=find(result,'medium');
 assert.equal(already.alreadyMeetsGoal,true);
 assert.equal(already.weightToRemove,0);
 assert.equal(already.capacityIncrease,0);
});
test('very small fractions and 1/1000 inputs use integer comparisons without a false exact threshold',()=>{
 const x=planEquipWeightGoals('5.555','20.000');
 const light=find(x,'light');
 assert.equal(light.alreadyMeetsGoal,true);
 assert.equal(light.targetEquippedWeight,5.555);
 assert.equal(light.requiredMaximum,20);
 const near=planEquipWeightGoals('21.000','70.000');
 assert.equal(find(near,'light').weightToRemove,0.1);
 const other=planEquipWeightGoals('20.999','70.000');
 assert.equal(find(other,'light').weightToRemove,0);
 const medium=planEquipWeightGoals('48.999','70.000');
 assert.equal(find(medium,'medium').weightToRemove,0);
 const under=planEquipWeightGoals('0','1');
 for(const goal of under.goals){
  assert.equal(goal.alreadyMeetsGoal,true);
  assert.equal(goal.weightToRemove,0);
  assert.equal(goal.capacityIncrease,0);
 }
});
test('unsupported capacity increase returns explicit null, while removing weight still has a target',()=>{
 const x=planEquipWeightGoals('100000','0.1');
 const light=find(x,'light');
 assert.equal(light.capacityIncrease,null);
 assert.equal(light.requiredMaximum,null);
 assert.ok(light.weightToRemove>0);
 assert.equal(light.targetEquippedWeight,0);
 assert.equal(loadTier(light.targetEquippedWeight,0.1).tier,'Light');
});
test('invalid and blank inputs fail closed rather than becoming a zero-weight inventory',()=>{
 const bad=[null,undefined,'',' ','-1','1e2','NaN','Infinity','1.0000',[],
  {},'100000.001','0x10','1,000'];
 for(const value of bad){
  assert.throws(()=>planEquipWeightGoals(value,70),RangeError,String(value));
  assert.throws(()=>planEquipWeightGoals(21,value),RangeError,String(value));
 }
 assert.throws(()=>planEquipWeightGoals('21','0'),RangeError);
 assert.throws(()=>planEquipWeightGoals(100001,50),RangeError);
 assert.throws(()=>planEquipWeightGoals(21,100001),RangeError);
});
test('four original static examples exactly reuse computation and stay on one already-indexed Equip page',()=>{
 const a=calculateEquipGoalExamples();
 assert.equal(a.length,4);
 assert.deepEqual(a.map(x=>[
  x.weight,x.max,x.target,x.result.weightToRemove,x.result.capacityIncrease
 ]),[
  ['21','70','light',0.1,0.1],
  ['49','70','medium',0.1,0.1],
  ['70','70','rollable',0.1,0.1],
  ['20','50','light',5.1,16.7]
 ]);
 const html=read('public/equip-load-calculator/index.html');
 const output=injectEquipGoalExamples(html);
 assert.equal(html.split(EQUIP_GOAL_EXAMPLES_MARKER).length-1,1);
 assert.equal(output.includes(EQUIP_GOAL_EXAMPLES_MARKER),false);
 assert.equal((renderEquipGoalExamples().match(/<tr><th scope="row">/g)||[]).length,4);
 for(const word of ['Four worked light-roll and medium-roll weight targets',
  'strictly below','21.0','20.9','70.1','48.9','66.7',
  'Endurance reference planner','hypothetical equipment-weight numbers'])
  assert.ok(output.includes(word),'Expected crawlable content '+word);
 assert.match(html,/id="equip-goals-feedback"/);
 assert.match(html,/id="equip-goal-rows"/);
 assert.match(html,/src="\.\.\/src\/equip-weight-goals-app\.mjs"/);
 assert.match(html,/not a claim that every item can be removed in 0.1 steps/);
 assert.throws(()=>injectEquipGoalExamples(html.replace(EQUIP_GOAL_EXAMPLES_MARKER,'')));
 assert.throws(()=>injectEquipGoalExamples(html+EQUIP_GOAL_EXAMPLES_MARKER));
});
test('the live Equip tool is separate and never changes a player's status-menu inputs',()=>{
 const app=read('public/src/equip-weight-goals-app.mjs');
 const build=read('scripts/build.mjs');
 const css=read('public/assets/style.css');
 assert.match(app,/planEquipWeightGoals\(weight.value,maximum.value\)/);
 assert.match(app,/dataset\.source==='build-draft'/);
 assert.match(app,/tbody\.replaceChildren\(\)/);
 assert.doesNotMatch(app,/\.value\s*=|localStorage|sessionStorage|fetch\(/);
 assert.match(build,/injectEquipGoalExamples\(await readFile\(equipFile,'utf8'\)\)/);
 assert.match(css,/.equip-goals-example-table|\.equip-goals-example-table/);
 assert.match(css,/@media\(max-width:570px\)/);
});
