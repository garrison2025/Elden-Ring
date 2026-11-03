import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const rune=read('public/src/rune-app.mjs');
const shared=read('public/src/tool-ui-common.mjs');
const core=read('public/src/core.mjs');
const oldApp=read('public/src/app.mjs');
const page=read('public/level-rune-calculator/index.html');

test('Rune Calculator loads a dedicated minimal module graph, not Build Planner and weapon dependencies',()=>{
 assert.equal((page.match(/<script type="module" src=/g)||[]).length,1);
 assert.match(page,/<script type="module" src="\.\.\/src\/rune-app\.mjs"><\/script>/);
 assert.ok(!page.includes('../src/app.mjs'));
 const dependencies=[...rune.matchAll(/^import\s+[\s\S]*?\s+from\s+['"]([^'"]+)['"]/gm)].map(x=>x[1]);
 assert.deepEqual(dependencies,['./core.mjs','./tool-ui-common.mjs','./ui-motion.mjs']);
 assert.ok(!core.includes('\nimport '),'Pure game math must not drag page or weapon assets');
 assert.ok(!shared.includes('\nimport '),'DOM helper must be independent');
 assert.ok(!read('public/src/ui-motion.mjs').includes('\nimport '));
 assert.ok(rune.length<4000,'Rune UI should stay small');
 const standaloneBytes=rune.length+shared.length+core.length+read('public/src/ui-motion.mjs').length;
 assert.ok(standaloneBytes<12500,
  'Total uncompressed Rune JS source graph is bounded; got '+standaloneBytes);
 assert.ok(oldApp.length>40000,'The large Build entrypoint must not be fetched by Rune');
});

test('one canonical rune formula and interactive code path survives extraction',()=>{
 for(const fn of ['runeRange','runeCostForLevel','targetFromRunes','farmingRunsNeeded'])
  assert.ok(rune.includes(fn),'Dedicated Rune page delegates to shared core '+fn);
 assert.match(rune,/milestoneTable\.addEventListener\('click',event=>/);
 assert.match(rune,/const target=Number\(action\.dataset\.runeTarget\)/);
 assert.match(rune,/target<2\|\|target>713/);
 assert.ok(rune.includes("$('#from').value='1';"));
 assert.ok(rune.includes('installResultMicrofeedback();'));
 assert.ok(!oldApp.includes('function initRune()'),'Remove duplicate rune event handler');
 assert.ok(!oldApp.includes('optionalNonNegative'));
 assert.ok(oldApp.includes("if(page==='build')initBuild()"));
 assert.ok(oldApp.includes("else if(page==='class')initClass()"));
 assert.ok(oldApp.includes("else if(page==='equip')initEquip()"));
 assert.ok(shared.includes("el.className=bad?'feedback bad':'feedback'"),
  'Shared error state remains identical');
 assert.ok(shared.includes('Number.isFinite(v)'),
  'Shared input validation remains active');
 assert.ok(!shared.includes('runeCostForLevel'),
  'DOM helpers contain no duplicated game math');
});

test('search pages and noindex policies are independent of the script split',()=>{
 const build=read('scripts/build.mjs');
 assert.ok(build.includes("'level-rune-calculator'"));
 assert.ok(build.includes("const indexable=releaseEnabled&&RELEASE_INDEX_ROUTES.includes(uri)&&!intentionallyNoindex"));
 const other=read('public/build-planner/index.html');
 assert.ok(other.includes('<script type="module" src="../src/app.mjs">'));
 assert.ok(page.includes('<h1>Elden Ring Level & Rune Calculator</h1>'));
 assert.ok(page.includes('<!-- BUILD_VERIFIED_RUNE_COST_CHART -->'));
});
