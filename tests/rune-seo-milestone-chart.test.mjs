import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {RUNE_MILESTONES,RUNE_CHART_ANCHOR,getRuneMilestoneRows,
 renderRuneMilestoneChart,injectRuneMilestoneChart} from '../scripts/rune-level-chart.mjs';
import {runeCostForLevel,runeRange,commas} from '../public/src/core.mjs';
import {SEO_PAGE_INTENT} from '../scripts/seo-reviewed-metadata.mjs';
const page=readFileSync(new URL('../public/level-rune-calculator/index.html',import.meta.url),'utf8');
const home=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const buildScript=readFileSync(new URL('../scripts/build.mjs',import.meta.url),'utf8');
const app=readFileSync(new URL('../public/src/rune-app.mjs',import.meta.url),'utf8');

test('crawlers can read original rune reference data in static build HTML before JavaScript',()=>{
 assert.equal(page.split(RUNE_CHART_ANCHOR).length-1,1);
 const html=injectRuneMilestoneChart(page);
 assert.ok(!html.includes(RUNE_CHART_ANCHOR));
 assert.equal((html.match(/<tr><th scope="row">Level /g)||[]).length,RUNE_MILESTONES.length);
 assert.equal((html.match(/class="btn alt rune-chart-use"/g)||[]).length,RUNE_MILESTONES.length-1);
 assert.ok(html.includes('id="rune-level-chart"'));
 assert.ok(html.includes('id="rune-chart-title"'));
 assert.ok(html.includes('role="region" aria-label="Elden Ring rune level-up costs"'));
 assert.ok(html.includes('<caption>Selected level milestones'));
 assert.ok(html.includes('cost to buy the <strong>next level</strong>'));
 assert.ok(html.includes('starting at <strong>level 1</strong>'));
 assert.ok(!html.includes('href="?from='),'Milestone actions must not create many crawlable query URLs');
 assert.ok(!html.includes('href="../level-rune-calculator/?from='));
 assert.ok(buildScript.includes("injectRuneMilestoneChart(await readFile(runeFile,'utf8'))"));
 assert.ok(buildScript.indexOf('injectRuneMilestoneChart(')<buildScript.indexOf('const htmlPages=await pages(dist)'));
});
test('single source rune levels and totals match published boundary references',()=>{
 const rows=getRuneMilestoneRows();
 assert.deepEqual(rows.map(x=>x.level),RUNE_MILESTONES);
 assert.ok(rows.every((x,i)=>i===0||x.level>rows[i-1].level));
 assert.equal(rows.length,25);
 for(const {level,nextCost,fromOne} of rows){
  assert.equal(fromOne,runeRange(1,level));
  assert.equal(nextCost,level===713?null:runeCostForLevel(level));
 }
 const lookup=Object.fromEntries(rows.map(x=>[x.level,x]));
 assert.equal(lookup[1].nextCost,673);
 assert.equal(lookup[1].fromOne,0);
 assert.equal(lookup[10].nextCost,829);
 assert.equal(lookup[150].nextCost,153680);
 assert.equal(lookup[125].fromOne,3984881);
 assert.equal(lookup[150].fromOne,7112459);
 assert.equal(lookup[713].nextCost,null);
 assert.equal(lookup[713].fromOne,1692566842);
 const html=renderRuneMilestoneChart();
 for(const level of [1,10,100,125,150,200,713]){
  const row=lookup[level];
  assert.ok(html.includes('data-cumulative-rune-level="'+level+'">'+commas(row.fromOne)+'</td>'));
 }
 assert.ok(html.includes('data-next-rune-level="713">MAX</td>'));
});
test('homepage, title, H1, metadata and tool links focus one rune intent, not new keyword doorway pages',()=>{
 assert.ok(page.includes('<title>Elden Ring Level &amp; Rune Calculator – Costs by Level</title>'));
 assert.ok(page.includes('<h1>Elden Ring Level & Rune Calculator</h1>'));
 assert.ok(page.includes('<a href="#rune-level-chart">runes-per-level chart</a>'));
 assert.match(home,/<h1>Elden Ring calculators\. <em>Make every level count\.<\/em><\/h1>/);
 assert.ok(home.includes('href="level-rune-calculator/#rune-level-chart"'));
 assert.equal(SEO_PAGE_INTENT['level-rune-calculator'].name,'Elden Ring Level & Rune Calculator – Costs by Level');
 assert.equal(Object.keys(SEO_PAGE_INTENT).length,11,'Individually reviewed Respec and Soft Caps routes added');
 assert.match(app,/milestoneTable\.addEventListener\('click',event=>/);
 assert.match(app,/data-rune-target/);
 assert.match(app,/\$\('#from'\)\.value='1'/);
 assert.match(app,/update\(\)/);
});
test('placeholder missing or duplicated fails at build rather than silent no-table deploy',()=>{
 assert.throws(()=>injectRuneMilestoneChart(page.replace(RUNE_CHART_ANCHOR,'')));
 assert.throws(()=>injectRuneMilestoneChart(page+RUNE_CHART_ANCHOR));
 assert.throws(()=>injectRuneMilestoneChart('not a page'));
});
