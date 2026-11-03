import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calculateObservedStats,compareObservedStats,parseEightStats,statStepPreview} from '../public/src/stat-observed-calculator.mjs';
import {V117_WRETCH_NO_GEAR_CURVES} from '../public/src/v117-base-vitals-direct.mjs';
const all10=Array(8).fill(10);
const vig=value=>all10.map((x,i)=>i===0?value:x);
const mnd=value=>all10.map((x,i)=>i===1?value:x);
const end=value=>all10.map((x,i)=>i===2?value:x);
test('stat calculator uses only real frozen 10..99 source arrays without fitted values',()=>{
 for(const data of Object.values(V117_WRETCH_NO_GEAR_CURVES))assert.equal(data.length,90);
 for(let value=10;value<=99;value++){
  assert.equal(calculateObservedStats(vig(value)).vitals.hp,V117_WRETCH_NO_GEAR_CURVES.hp[value-10]);
  assert.equal(calculateObservedStats(mnd(value)).vitals.fp,V117_WRETCH_NO_GEAR_CURVES.fp[value-10]);
  assert.equal(calculateObservedStats(end(value)).vitals.stamina,V117_WRETCH_NO_GEAR_CURVES.stamina[value-10]);
  assert.equal(calculateObservedStats(end(value)).vitals.maxEquipLoadDisplay,V117_WRETCH_NO_GEAR_CURVES.maxEquipLoad[value-10]);
 }
 assert.equal(calculateObservedStats(vig(40)).vitals.hp,1450);
 assert.equal(calculateObservedStats(vig(60)).vitals.hp,1900);
 assert.equal(calculateObservedStats(vig(99)).vitals.hp,2100);
 assert.equal(calculateObservedStats(all10).vitals.hp,414);
 assert.equal(calculateObservedStats(all10).level,1);
 assert.equal(calculateObservedStats(vig(99)).level,90);
});
test('non-source values and missing fields fail closed',()=>{
 for(const stats of [[],all10.slice(1),[...all10.slice(0,1),9,...all10.slice(2)],all10.map((n,i)=>i===0?'':n),all10.map((n,i)=>i===0?100:n),all10.map((n,i)=>i===0?10.5:n)])assert.throws(()=>parseEightStats(stats),RangeError);
 assert.throws(()=>statStepPreview(all10,8,1),RangeError);
 assert.throws(()=>statStepPreview(all10,0,3),RangeError);
 assert.throws(()=>statStepPreview(all10,0,1.5),RangeError);
});
test('difference and 99 limit are reproducible; mixed build has lower evidence status',()=>{
 const x=compareObservedStats(all10,vig(40));
 assert.equal(x.changes.hp,1036);
 assert.equal(x.changes.fp,0);
 assert.equal(x.levelDelta,30);
 assert.equal(x.status,'SAMPLED_ONE_AXIS');
 const mixed=compareObservedStats(vig(40),vig(40).map((n,i)=>i===1?50:n));
 assert.equal(mixed.status,'COMPOSED_PER_AXIS_UNVERIFIED');
 assert.equal(mixed.after.evidence,'COMPOSED_PER_AXIS_UNVERIFIED');
 assert.equal(statStepPreview(vig(99),0,10).changes.hp,0);
 assert.equal(statStepPreview(vig(40),0,10).changes.hp,254);
 assert.equal(statStepPreview(all10,3,5).changes.hp,0);
});
test('stat calculator remains source-limited while now allowed for production search indexing',()=>{
 const source=new URL('../',import.meta.url);
 const build=readFileSync(new URL('scripts/build.mjs',source),'utf8');
 const html=readFileSync(new URL('public/stat-calculator/index.html',source),'utf8');
 const app=readFileSync(new URL('public/src/stat-observed-app.mjs',source),'utf8');
 assert.match(html,/<meta name="robots" content="noindex,follow">/);
 assert.match(html,/<h1>Elden Ring Stat Calculator: HP, FP, Stamina &amp; Equip Load<\/h1>/);
 assert.match(html,/id="stat-source"/);
 assert.match(html,/Not current-game-client certified/);
 assert.ok(build.includes("'stat-calculator'"));
 assert.ok(build.includes('PUBLIC_RESEARCH_PAGE_DESCRIPTIONS'));
 assert.ok(readFileSync(new URL('scripts/seo-public-research.mjs',source),'utf8').includes('combined-build and current-patch accuracy are limited'));
 assert.ok(!build.includes('"stat-calculator"'));
 assert.match(app,/compareObservedStats/);
 assert.match(app,/statStepPreview/);
});
