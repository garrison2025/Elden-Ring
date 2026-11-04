import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderKeywordHub} from '../scripts/keyword-hubs.mjs';
import {renderWeaponStatIntents,renderIncantationGuide,renderBuildIntentPaths}
 from '../scripts/seo-user-intent-sections.mjs';
import {PUBLIC_RESEARCH_PAGE_DESCRIPTIONS,injectPublicResearchSeo}
 from '../scripts/seo-public-research.mjs';
const catalog=JSON.parse(readFileSync(new URL('../public/data/community-weapon-catalog.json',import.meta.url),'utf8'));
const armor=readFileSync(new URL('../public/armor-optimizer/index.html',import.meta.url),'utf8');
const css=readFileSync(new URL('../public/assets/keyword-hubs.css',import.meta.url),'utf8');
test('three stat-requirement groups contain 18 actual crawlable source references, never a best ranking',()=>{
 assert.equal(catalog.weapons.length,487);
 const html=renderWeaponStatIntents(catalog);
 assert.equal((html.match(/class="hub-intent-group"/g)||[]).length,3);
 assert.equal((html.match(/<tr>/g)||[]).length,21,'3 table headers plus exactly 18 real source rows');
 assert.equal((html.match(/\.\.\/weapon-database\/\?weapon=/g)||[]).length,18);
 for(const label of ['Strength requirement 20+','Dexterity requirement 20+','Faith requirement 18+'])
  assert.ok(html.includes(label));
 for(const name of ['Beastclaw Greathammer','Antspur Rapier','Black Knife'])
  assert.ok(html.includes(name),'Actual community-source fact '+name);
 assert.ok(html.includes('higher required attribute')||html.includes('higher scaling'));
 assert.ok(html.includes('not a best-weapons tier list'));
 assert.ok(html.includes('conflicted')&&html.includes('excluded'));
 assert.doesNotMatch(html,/status buildup: [0-9]+|top bleed weapons of 2026/i);
 const page=renderKeywordHub('weapons',catalog);
 assert.equal((page.match(/id="weapons-stat-intents"/g)||[]).length,1);
 assert.ok(page.includes('id="weapons-browse"'));
 assert.ok(page.indexOf('id="weapons-stat-intents"')>page.indexOf('id="weapons-browse"'));
});
test('incantation destination answers HOW TO CAST before the sorcery table and cites original tutorial',()=>{
 const html=renderIncantationGuide();
 assert.equal((html.match(/<li>/g)||[]).length,4);
 for(const word of ['Site of Grace','Sacred Seal','FP','Incantations','historical','Requirements'])
  assert.match(html,new RegExp(word,'i'));
 assert.ok(html.includes('https://eldenring.wiki.gg/wiki/About_Sorceries_and_Incantations'));
 assert.ok(html.includes('https://eldenring.wiki.gg/wiki/Sacred_Seals'));
 assert.ok(html.includes('href="#spells-community-browser"'));
 const page=renderKeywordHub('spells',catalog);
 assert.ok(page.indexOf('id="incantations-howto"')<page.indexOf('id="spells-browse"'));
 assert.equal((page.match(/id="incantations-howto"/g)||[]).length,1);
 assert.ok(page.includes('id="spells-community-browser"'));
 assert.ok(page.includes('Load 169 historical spell references'));
});
test('build intent paths reuse existing unique URLs and do not invent meta rankings',()=>{
 const s=renderBuildIntentPaths(),page=renderKeywordHub('builds',catalog);
 assert.equal((s.match(/<h3>/g)||[]).length,4);
 for(const frag of ['../weapons/#weapons-stat-intents','../spells/#incantations-howto',
  '../damage-calculator/','../build-planner/','../class-optimizer/'])
  assert.ok(s.includes('href="'+frag+'"'),'Crawlable existing task link '+frag);
 assert.ok(s.includes('not full gear builds'));
 assert.equal((page.match(/id="build-intent-paths"/g)||[]).length,1);
 assert.equal((page.match(/data-hub-build="/g)||[]).length,7,
  'Original 7 build vectors are still present, without fabricated new builds');
});
test('scope-aware index metadata and 27-route release contract stay unchanged',()=>{
 const allowed=['weapons','spells','builds'];
 const origin='https://eldenringcalculator.com';
 for(const slug of allowed){
  const output=injectPublicResearchSeo(renderKeywordHub(slug,catalog),slug,origin);
  assert.equal((output.match(/<script type="application\/ld\+json">/g)||[]).length,1);
  assert.ok(output.includes('property="og:url" content="'+origin+'/'+slug+'/'));
  assert.ok(output.includes('name="description" content="'+PUBLIC_RESEARCH_PAGE_DESCRIPTIONS[slug]+'"'));
  assert.ok(output.includes('href="../validation-status/"'));
 }
 assert.ok(PUBLIC_RESEARCH_PAGE_DESCRIPTIONS.spells.includes('incantations'));
 assert.ok(PUBLIC_RESEARCH_PAGE_DESCRIPTIONS.weapons.includes('Strength'));
 assert.match(css,/\.hub-intent-group/);
 assert.match(css,/@media\(max-width:690px\)/);
 const build=readFileSync(new URL('../scripts/build.mjs',import.meta.url),'utf8');
 assert.match(build,/const RELEASE_INDEX_ROUTES/);
 assert.match(build,/renderKeywordHub\(slug,catalog\)/);
 assert.match(build,/NONINDEX_RESEARCH_ROUTES/);
});
test('armor optimizer addresses misclassified PvE stance-break intent without a bogus hit estimator',()=>{
 assert.equal(armor.split('id="armor-poise-vs-enemy-stance"').length-1,1);
 assert.match(armor,/Player armor Poise/);
 assert.match(armor,/Enemy stance \(enemy Poise\)/);
 assert.match(armor,/does <strong>not<\/strong> have independently verified values/);
 assert.ok(armor.includes('href="https://eldenring.wiki.gg/wiki/Stance"'));
 assert.ok(armor.includes('href="../equip-load-calculator/"'));
 assert.ok(!armor.includes('id="boss-stance-break-result"'));
});
