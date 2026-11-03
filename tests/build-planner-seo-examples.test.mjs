import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CLASSES,buildLevel,runeRange} from '../public/src/core.mjs';
import {BUILD_QUICK_EXAMPLE_ROWS,getReviewedBuildExamples,getBuildExampleById}
 from '../public/src/build-seo-examples.mjs';
import {BUILD_SEO_EXAMPLE_MARKER,injectBuildSeoExamples,renderBuildSeoExamples}
 from '../scripts/build-seo-examples.mjs';
import {SEO_PAGE_INTENT} from '../scripts/seo-reviewed-metadata.mjs';
const source=readFileSync(new URL('../public/build-planner/index.html',import.meta.url),'utf8');
const runtime=readFileSync(new URL('../public/src/app.mjs',import.meta.url),'utf8');
const build=readFileSync(new URL('../scripts/build.mjs',import.meta.url),'utf8');

test('three original base-game examples are recalculated from actual starting-class vectors',()=>{
 const models=getReviewedBuildExamples();
 assert.equal(models.length,3);
 assert.deepEqual(models.map(x=>[x.origin,x.level]),[
  ['Wretch',11],['Samurai',50],['Vagabond',150]
 ]);
 for(const example of models){
  const cls=CLASSES.find(c=>c.name===example.origin);
  assert.ok(cls&&!cls.dlc,'examples cannot silently require Tarnished Pack');
  assert.equal(buildLevel(cls,example.stats),example.level);
  assert.equal(example.runesFromOrigin,runeRange(cls.level,example.level));
  assert.equal(example.levelsGained,example.level-cls.level);
  assert.equal(example.gameClientCombatVerified,false);
  assert.equal(example.isBestBuildRecommendation,false);
  assert.equal(example.stats.length,8);
  assert.ok(example.stats.every((v,i)=>v>=cls.stats[i]&&v<=99));
  assert.equal(getBuildExampleById(example.id).level,example.level);
 }
 assert.equal(getBuildExampleById('fake-build'),null);
 assert.equal(getBuildExampleById('__proto__'),null);
 assert.equal(getBuildExampleById(null),null);
 assert.equal(BUILD_QUICK_EXAMPLE_ROWS.length,3);
});
test('static HTML contains complete original 3-build examples without crawler-only differences',()=>{
 assert.equal(source.split(BUILD_SEO_EXAMPLE_MARKER).length-1,1);
 const html=injectBuildSeoExamples(source);
 assert.equal(html.includes(BUILD_SEO_EXAMPLE_MARKER),false);
 assert.equal((html.match(/class="build-seo-sample"/g)||[]).length,3);
 assert.equal((html.match(/data-build-example="/g)||[]).length,3);
 assert.equal((html.match(/class="build-seo-statline"/g)||[]).length,3);
 assert.equal((html.match(/<dt>(VIG|MND|END|STR|DEX|INT|FAI|ARC)<\/dt>/g)||[]).length,24);
 assert.match(html,/id="build-quick-examples"/);
 assert.match(html,/Not sure how a character builder works/);
 assert.match(html,/not promised best weapons or PvP\/meta builds/);
 assert.match(html,/aria-live="polite"/);
 assert.match(html,/runes from/i);
 assert.ok(!html.includes('href="?origin='),'No thin query-state SEO URL should be exposed');
 assert.ok(!html.includes('href="build-planner/?origin='));
 assert.ok(html.includes('href="../level-rune-calculator/#rune-level-chart"'));
 assert.throws(()=>injectBuildSeoExamples(source.replace(BUILD_SEO_EXAMPLE_MARKER,'')));
 assert.throws(()=>injectBuildSeoExamples(source+BUILD_SEO_EXAMPLE_MARKER));
 assert.match(build,/injectBuildSeoExamples\(await readFile\(buildSeoFile,'utf8'\)\)/);
 assert.ok(renderBuildSeoExamples().includes('level 150'));
});
test('quick sample actions are explicit, not a stored or assumed weapon/combat result',()=>{
 assert.match(runtime,/getBuildExampleById\(button\.dataset\.buildExample\)/);
 assert.match(runtime,/validateStats\(\[\.\.\.sample\.stats\],cls\)/);
 assert.match(runtime,/buildLevel\(cls,safe\)!==sample\.level/);
 assert.match(runtime,/selectedWeaponId=null;requestedWeapon=null/);
 assert.match(runtime,/statInputs\(grid,safe\)/);
 assert.match(runtime,/refreshWeaponChoices\(\)/);
 assert.match(runtime,/pinned A\/B comparisons/i);
 assert.match(runtime,/does not|without/i);
 assert.ok(!renderBuildSeoExamples().includes('aggregateRating'));
});
test('21 user-source Build Planner keywords remain mapped to one existing URL and metadata matches',()=>{
 assert.match(source,/<title>Elden Ring Build Calculator &amp; Planner \| Elden Ring Calculator<\/title>/);
 assert.match(source,/<h1>Elden Ring Build Calculator &amp; Character Planner<\/h1>/);
 assert.match(SEO_PAGE_INTENT['build-planner'].name,/Elden Ring Build Calculator/);
 assert.equal(Object.keys(SEO_PAGE_INTENT).length,10,'Individually reviewed Respec and Soft Caps routes added');
 assert.match(source,/href="#build-quick-examples"/);
 assert.match(source,/href="#build-ab-title"/);
 assert.match(source,/href="#build-planner-workflow"/);
});
