import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CLASSES,compareRespec,buildLevel} from '../public/src/core.mjs';
import {getRespecExamples,findRespecExample} from '../public/src/respec-seo-examples.mjs';
import {injectRespecSeoContent,renderRespecSeoContent,RESPEC_CONTENT_MARKER} from '../scripts/respec-seo-content.mjs';
import {SEO_PAGE_INTENT} from '../scripts/seo-reviewed-metadata.mjs';
const page=readFileSync(new URL('../public/respec-planner/index.html',import.meta.url),'utf8');
const app=readFileSync(new URL('../public/src/respec-app.mjs',import.meta.url),'utf8');
const build=readFileSync(new URL('../scripts/build.mjs',import.meta.url),'utf8');
const prd=readFileSync(new URL('../docs/BUILD_SPEC_V2.md',import.meta.url),'utf8');
const report=readFileSync(new URL('../docs/SEO_KEYWORD_COVERAGE_130_20261102.md',import.meta.url),'utf8');

test('three respec examples recompute distinct legitimate/over-budget levels',()=>{
 const examples=getRespecExamples();
 assert.deepEqual(examples.map(x=>[x.id,x.currentLevel,x.plannedLevel,x.remainingPoints]),[
  ['wretch-switch',11,11,0],['samurai-trade',50,50,0],['samurai-over',50,51,-1]
 ]);
 for(const x of examples){
  const cls=CLASSES.find(c=>c.name===x.origin);
  assert.ok(cls&&!cls.dlc);
  assert.equal(buildLevel(cls,x.before),x.currentLevel);
  assert.equal(buildLevel(cls,x.after),x.plannedLevel);
  assert.equal(compareRespec(cls,x.before,x.after).remainingPoints,x.remainingPoints);
  assert.equal(findRespecExample(x.id).name,x.name);
 }
 assert.equal(findRespecExample('__proto__'),null);
 assert.equal(findRespecExample(null),null);
});
test('respec on-page content is static, three full eight-stat cases, meaningful independent intent',()=>{
 assert.equal(page.split(RESPEC_CONTENT_MARKER).length-1,1);
 const html=injectRespecSeoContent(page);
 assert.equal(html.includes(RESPEC_CONTENT_MARKER),false);
 assert.equal((html.match(/data-respec-example="/g)||[]).length,3);
 assert.equal((html.match(/<th scope="row">(VIG|MND|END|STR|DEX|INT|FAI|ARC)<\/th>/g)||[]).length,24);
 assert.ok(html.includes('id="respec-guide"'));
 assert.ok(html.includes('id="respec-examples"'));
 assert.ok(html.includes('your existing level constant'));
 assert.ok(html.includes('not recommended PvP or PvE builds'));
 assert.ok(html.includes('href="../build-planner/"'));
 assert.match(page,/<title>Elden Ring Respec Calculator – Reallocate Stats \| Elden Ring Calculator<\/title>/);
 assert.match(page,/<h1>Elden Ring Respec Calculator &amp; Stat Planner<\/h1>/);
 assert.ok(page.includes('id="respec-allow-extra"'));
 assert.ok(!page.includes('id="respec-allow-extra" checked'));
 assert.equal(SEO_PAGE_INTENT['respec-planner'].kind,'tool');
 assert.equal(Object.keys(SEO_PAGE_INTENT).length,10);
 assert.ok(build.includes('injectRespecSeoContent(await readFile(respecFile'));
 assert.throws(()=>injectRespecSeoContent(page.replace(RESPEC_CONTENT_MARKER,'')));
 assert.throws(()=>injectRespecSeoContent(page+RESPEC_CONTENT_MARKER));
 assert.match(renderRespecSeoContent(),/same level/);
});
test('respec extra content requires opt-in; URL cannot silently enable or index a duplicate state',()=>{
 assert.match(app,/CLASSES\.filter\(c=>!c\.dlc\|\|extra\.checked\)/);
 assert.match(app,/params\.get\('extra'\)==='1'/);
 assert.match(app,/if\(sharedClass\.dlc\)\{extra\.checked=true/);
 assert.match(app,/findRespecExample\(button\.dataset\.respecExample\)/);
 assert.match(app,/selected=cls;refreshClassOptions\(\)/);
 assert.match(app,/No locally saved build or weapon value was changed/);
 assert.ok(!renderRespecSeoContent().includes('href="?'));
});
test('all 130 keywords are preserved with their original source market boundaries',()=>{
 const section=prd.slice(prd.indexOf('## 10. 完整可用关键词与原始数据'),prd.indexOf('## 11. 实施路线'));
 const [coreBlock,auxBlock]=section.split('### 10.8 关联辅助关键词');
 const core=coreBlock.split('\n').filter(x=>x.startsWith('| elden')||x.startsWith('| build')||x.startsWith('| rune')||x.startsWith('| level')||x.startsWith('| ar ')||x.startsWith('| damage')||x.startsWith('| equip ')||x.startsWith('| weapon')||x.startsWith('| character'));
 const aux=auxBlock.split('\n').filter(x=>x.startsWith('|')&&!x.startsWith('|---')&&!x.startsWith('| Keyword'));
 assert.equal(core.length,67,'The source has 67 core exact keyword rows');
 assert.equal(aux.length,63,'The source has 63 auxiliary exact keyword rows');
 const reportCore=report.split('### 用户提供的 67 个核心精准词——逐条对照')[1].split('### 历史辅助 63 个候选关键词——逐条对照')[0];
 const reportAux=report.split('### 历史辅助 63 个候选关键词——逐条对照')[1].split('## B.')[0];
 const numRows=s=>(s.match(/^\| \d+ \|/gm)||[]).length;
 assert.equal(numRows(reportCore),67);
 assert.equal(numRows(reportAux),63);
 assert.match(report,/市场未注明/);
 assert.match(report,/不可按 0 处理/);
 assert.match(report,/26/);
});
