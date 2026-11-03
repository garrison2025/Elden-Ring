import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CLASSES,runeRange,buildLevel} from '../public/src/core.mjs';
import {BUILD_TARGET_MILESTONES,planBuildTargetLevel,getOriginalClassLevelBudgets}
 from '../public/src/build-target-level-budget.mjs';
import {BUILD_TARGET_BUDGET_MARKER,getOriginalClassLevelBudgets as _,
 renderBuildTargetBudgetReference,injectBuildTargetBudgetReference}
 from '../scripts/build-target-budget-seo.mjs';
const cls=name=>CLASSES.find(x=>x.name===name);
const source=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Wretch 1→150 allocates 149 points, future gap and rune cost use existing core exactly',()=>{
 const w=cls('Wretch'),s=w.stats.slice();
 const r=planBuildTargetLevel(w,s,150);
 assert.equal(r.status,'POINTS_REMAIN');
 assert.equal(r.currentLevel,1);
 assert.equal(r.targetLevel,150);
 assert.equal(r.allocatedPoints,0);
 assert.equal(r.availableAtTarget,149);
 assert.equal(r.remainingPoints,149);
 assert.equal(r.pointsOverTarget,0);
 assert.equal(r.additionalRunes,runeRange(1,150));
 assert.equal(r.linkable,true);
 assert.match(r.note,/not points you currently own/);
 const updated=w.stats.slice();updated[0]=49;
 assert.equal(buildLevel(w,updated),40);
 const future=planBuildTargetLevel(w,updated,150);
 assert.equal(future.allocatedPoints,39);
 assert.equal(future.remainingPoints,110);
 assert.equal(future.additionalRunes,runeRange(40,150));
});
test('at target, over target and below-class-start are distinct and never claimed free respec',()=>{
 const w=cls('Wretch'),s=w.stats.slice();s[0]=49;
 const at=planBuildTargetLevel(w,s,40);
 assert.equal(at.status,'AT_TARGET');
 assert.equal(at.remainingPoints,0);
 assert.equal(at.additionalRunes,0);
 const over=planBuildTargetLevel(w,s,25);
 assert.equal(over.status,'OVER_TARGET');
 assert.equal(over.pointsOverTarget,15);
 assert.equal(over.availableAtTarget,24);
 assert.equal(over.remainingPoints,0);
 assert.equal(over.additionalRunes,null);
 assert.equal(over.linkable,false);
 assert.match(over.note,/not a respec cost/);
 const samurai=cls('Samurai');
 const tooLow=planBuildTargetLevel(samurai,samurai.stats,1);
 assert.equal(tooLow.status,'TARGET_BELOW_CLASS_START');
 assert.equal(tooLow.availableAtTarget,null);
 assert.equal(tooLow.additionalRunes,null);
 assert.equal(tooLow.linkable,false);
 const max=planBuildTargetLevel(w,s,713);
 assert.equal(max.status,'POINTS_REMAIN');
 assert.equal(max.availableAtTarget,712);
 assert.equal(max.remainingPoints,673);
});
test('all ten original classes have arithmetic budgets for RL125/150/200; extra classes remain opt-in',()=>{
 assert.deepEqual(BUILD_TARGET_MILESTONES,[125,150,200]);
 const rows=getOriginalClassLevelBudgets();
 assert.equal(rows.length,10);
 assert.deepEqual(rows.map(x=>x.className).sort(),
  CLASSES.filter(x=>!x.dlc).map(x=>x.name).sort());
 for(const row of rows){
  assert.deepEqual(row.points,[125,150,200].map(level=>level-row.startingLevel));
 }
 assert.deepEqual(rows.find(x=>x.className==='Wretch').points,[124,149,199]);
 assert.deepEqual(rows.find(x=>x.className==='Samurai').points,[116,141,191]);
 assert.deepEqual(rows.find(x=>x.className==='Astrologer').points,[119,144,194]);
 assert.equal(rows.some(x=>x.className==='Idus Knight'),false);
 assert.equal(rows.some(x=>x.className==='Heavy Knight'),false);
 assert.equal(planBuildTargetLevel(cls('Idus Knight'),cls('Idus Knight').stats,150).availableAtTarget,143,
  'User explicitly enabling extra content can use its existing class arithmetic');
});
test('bad targets, invalid attributes and unknown origin fail closed',()=>{
 const w=cls('Wretch'),s=w.stats;
 for(const target of [0,-1,714,1.5,'oops',null,undefined,Infinity])
  assert.throws(()=>planBuildTargetLevel(w,s,target),RangeError,String(target));
 for(const bad of [[],s.slice(1),s.map((v,i)=>i===0?0:v),
  s.map((v,i)=>i===0?100:v)])
  assert.throws(()=>planBuildTargetLevel(w,bad,150),RangeError);
 assert.throws(()=>planBuildTargetLevel({name:'Fake',level:1,stats:s},s,150),RangeError);
 assert.throws(()=>planBuildTargetLevel({...w,level:2},s,150),RangeError);
 assert.throws(()=>getOriginalClassLevelBudgets([125,125,200]),RangeError);
});
test('one already-indexed Build page contains original static source-derived table and functional target UI',()=>{
 const html=source('public/build-planner/index.html');
 const build=source('scripts/build.mjs');
 const app=source('public/src/app.mjs');
 assert.equal(html.split(BUILD_TARGET_BUDGET_MARKER).length-1,1);
 const rendered=injectBuildTargetBudgetReference(html);
 assert.equal(rendered.includes(BUILD_TARGET_BUDGET_MARKER),false);
 assert.match(rendered,/id="build-target-level-reference"/);
 assert.match(rendered,/Stat points available at Elden Ring levels 125, 150 and 200/);
 assert.match(rendered,/Samurai begins at level 9/);
 assert.match(rendered,/Wretch begins at level 1/);
 assert.match(rendered,/149 additional points/);
 assert.match(rendered,/141 additional attribute points/);
 assert.equal((rendered.match(/<tr><th scope="row">/g)||[]).length,10);
 assert.match(renderBuildTargetBudgetReference(),/original starting class vectors/i);
 assert.throws(()=>injectBuildTargetBudgetReference(html.replace(BUILD_TARGET_BUDGET_MARKER,'')));
 assert.throws(()=>injectBuildTargetBudgetReference(html+BUILD_TARGET_BUDGET_MARKER));
 for(const key of ['build-target-level','build-target-125','build-target-150',
  'build-target-200','build-target-available','build-target-allocated',
  'build-target-difference','build-target-runes','build-target-rune-link',
  'build-target-summary','build-target-feedback'])
  assert.equal(html.split('id="'+key+'"').length-1,1,key);
 assert.match(app,/planBuildTargetLevel\(current,read\(\),Number\(targetText\)\)/);
 assert.match(app,/link\.href=queryURL\('\.\.\/level-rune-calculator\/'/);
 assert.match(app,/renderTargetBudget\(\)/);
 assert.match(app,/link\.hidden=true/);
 assert.match(build,/injectBuildTargetBudgetReference\(await readFile\(buildSeoFile,'utf8'\)\)/);
 assert.equal((build.match(/'build-planner'/g)||[]).length,1,'Not a new SEO URL');
 assert.match(html,/id="build-ab-results"/);
 assert.match(html,/id="build-weapon"/);
 assert.match(html,/id="build-smithing-list"/);
});
