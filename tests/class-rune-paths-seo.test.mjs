import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CLASSES,STATS,optimizeClasses,runeRange,validateStats} from '../public/src/core.mjs';
import {
 CLASS_RUNE_PRESETS,compareClassRunePaths,getClassRunePresetSummaries
} from '../public/src/class-rune-compare.mjs';
import {
 CLASS_RUNE_SCENARIOS_MARKER,renderClassRuneScenarios,injectClassRuneScenarios
} from '../scripts/class-rune-seo.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const page=read('public/class-optimizer/index.html');
const app=read('public/src/class-app.mjs');
const build=read('scripts/build.mjs');

test('ten original classes share existing minimum-level engine; runes use own starting level',()=>{
 const target=[40,12,25,35,15,9,9,7];
 const expected=optimizeClasses(target,false);
 const result=compareClassRunePaths(target);
 assert.equal(result.rows.length,10);
 assert.equal(result.lowestFinalLevel,expected[0].level);
 assert.deepEqual(result.rows.map(x=>x.className),expected.map(x=>x.className));
 for(const row of result.rows){
  const c=CLASSES.find(x=>x.name===row.className);
  assert.equal(row.startingLevel,c.level);
  assert.equal(row.levelUps,row.level-c.level);
  assert.equal(row.extraFinalLevels,row.level-result.lowestFinalLevel);
  assert.equal(row.runeTotal,runeRange(c.level,row.level));
  assert.ok(validateStats(row.stats.map((x,i)=>Math.max(x,target[i])),c));
 }
});

test('rune objective can differ from minimum final level and comparison is stable',()=>{
 const target=[10,11,8,10,5,5,13,15];
 const levels=compareClassRunePaths(target,{sortBy:'level'});
 const runes=compareClassRunePaths(target,{sortBy:'runes'});
 assert.equal(levels.rows[0].className,'Wretch');
 assert.equal(levels.rows[0].level,10);
 assert.equal(levels.rows[0].runeTotal,6667);
 assert.equal(runes.rows[0].className,'Prophet');
 assert.equal(runes.rows[0].level,12);
 assert.equal(runes.rows[0].runeTotal,4055);
 assert.equal(levels.lowestFinalLevel,10);
 assert.equal(levels.lowestRuneTotal,4055);
 assert.equal(levels.rows.length,runes.rows.length);
 assert.deepEqual(levels.rows.map(x=>x.className).sort(),runes.rows.map(x=>x.className).sort());
});

test('extra origins remain opt-in and no bad targets or comparator modes leak values',()=>{
 const target=[40,12,25,35,15,9,9,7];
 assert.equal(compareClassRunePaths(target).rows.length,10);
 const expanded=compareClassRunePaths(target,{allowExtra:true});
 assert.equal(expanded.rows.length,12);
 assert.equal(expanded.rows.filter(x=>x.dlc).length,2);
 for(const bad of [[0,12,25,35,15,9,9,7],[100,12,25,35,15,9,9,7],[40,12,25,35,15,9,9],Array(8).fill(''),Array(8).fill(1.5)])
  assert.throws(()=>compareClassRunePaths(bad));
 assert.throws(()=>compareClassRunePaths(target,{sortBy:'invalid'}),RangeError);
 assert.equal(STATS.length,8);
});

test('four original crawlable examples are computed from the very same comparison',()=>{
 assert.equal(CLASS_RUNE_PRESETS.length,4);
 const summaries=getClassRunePresetSummaries();
 const section=renderClassRuneScenarios();
 assert.equal((section.match(/data-class-preset="/g)||[]).length,4);
 for(const summary of summaries){
  const actual=compareClassRunePaths(summary.stats);
  assert.equal(summary.minimumLevelClass,actual.rows[0].className);
  assert.equal(summary.minimumLevel,actual.rows[0].level);
  assert.equal(summary.minimumRuneClass,actual.lowestRuneOrigin);
  assert.equal(summary.minimumRunes,actual.lowestRuneTotal);
  assert.ok(section.includes('data-class-preset="'+summary.id+'"'));
 }
 assert.match(section,/Faith \/ Arcane starter trade-off/);
 assert.match(section,/rune-per-level calculator/);
 assert.ok(!section.includes('<script>'));
});

test('page keeps one reviewed canonical route and has accessible workflow controls',()=>{
 assert.equal(page.split(CLASS_RUNE_SCENARIOS_MARKER).length-1,1);
 const built=injectClassRuneScenarios(page);
 assert.ok(built.includes('id="class-rune-examples"'));
 assert.ok(!built.includes(CLASS_RUNE_SCENARIOS_MARKER));
 assert.throws(()=>injectClassRuneScenarios(page.replace(CLASS_RUNE_SCENARIOS_MARKER,'')));
 assert.throws(()=>injectClassRuneScenarios(page+CLASS_RUNE_SCENARIOS_MARKER));
 assert.match(page,/<select id="class-sort">/);
 assert.match(page,/id="class-results"/);
 assert.match(page,/aria-label="Class level and rune cost comparison"/);
 assert.match(page,/class-rune-table/);
 assert.match(app,/compareClassRunePaths\(target,/);
 assert.match(app,/if\(row\.dlc\)args\.tarnished='1'/);
 assert.match(app,/CLASSES\.find\(x=>!x\.dlc&&x\.name===target\.dataset\.classTarget\)/);
 assert.match(app,/class-rune-examples/);
 assert.match(build,/injectClassRuneScenarios\(await readFile\(classRuneFile,'utf8'\)\)/);
 assert.match(build,/const RELEASE_INDEX_ROUTES=Object\.freeze\(/);
 assert.ok(!page.includes('href="?stats='));
});
