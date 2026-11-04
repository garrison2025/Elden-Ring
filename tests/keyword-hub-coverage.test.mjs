import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {HUB_ROUTES,renderKeywordHub} from '../scripts/keyword-hubs.mjs';
import {PUBLIC_RESEARCH_PAGE_DESCRIPTIONS} from '../scripts/seo-public-research.mjs';
import {V117_TALISMAN_SINGLE_SELECTION} from '../public/src/v117-talisman-isolated-matrix.mjs';
import {V117_SIMPLE_SORCERIES} from '../public/src/v117-spell-scaling-engine.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const catalog=JSON.parse(read('public/data/community-weapon-catalog.json'));
const slugs=['weapons','armor','talismans','spells','great-runes','builds','spell-scaling-calculator'];
test('seven distinct source-backed keyword pages are crawlable and have independent real user tasks',()=>{
 assert.deepEqual([...HUB_ROUTES],slugs);
 assert.equal(catalog.weapons.length,487);
 assert.equal(Object.keys(V117_TALISMAN_SINGLE_SELECTION).length,14);
 assert.equal(Object.keys(V117_SIMPLE_SORCERIES).length,7);
 const titles=new Set();
 for(const slug of slugs){
  const html=renderKeywordHub(slug,catalog);
  const title=html.match(/<title>([^<]+)<\/title>/)?.[1];
  assert.ok(title?.length>25&&title.length<90&&!titles.has(title),slug);
  titles.add(title);
  assert.equal((html.match(/<h1\b/g)||[]).length,1,slug);
  assert.ok(html.length>3500,'No thin placeholder: '+slug);
  assert.ok(html.includes('keyword-hubs.css')&&html.includes('keyword-hubs-client.mjs'));
  assert.match(html,/not current-Regulation 1\.17\.3 game-client certification/);
  assert.ok(Object.hasOwn(PUBLIC_RESEARCH_PAGE_DESCRIPTIONS,slug));
 }
 assert.throws(()=>renderKeywordHub('weapons',{weapons:catalog.weapons.slice(0,480)}),/487/);
 assert.throws(()=>renderKeywordHub('missing',catalog),/Unregistered/);
});
test('real built-in data and manual calculators do not pretend to have full current game coverage',()=>{
 const weapons=renderKeywordHub('weapons',catalog);
 assert.ok(weapons.includes('Uchigatana')&&weapons.includes('487 bundled records'));
 for(const id of ['hub-weapon-max-weight','hub-weapon-sort','hub-weapon-usable',
  'hub-weapon-str','hub-weapon-dex','hub-weapon-int','hub-weapon-fai','hub-weapon-arc'])
  assert.ok(weapons.includes('id="'+id+'"'),'Missing real character constraint control '+id);
 const armor=renderKeywordHub('armor',catalog);
 assert.ok(armor.includes('Load pinned community armor reference')&&armor.includes('568-piece')&&armor.includes('41376492510'));
 const tal=renderKeywordHub('talismans',catalog);
 assert.equal((tal.match(/data-hub-talisman=/g)||[]).length,14);
 assert.ok(tal.includes('id="hub-talisman-roster-load"')&&tal.includes('id="hub-talisman-roster-query"'));
 const spells=renderKeywordHub('spells',catalog);
 assert.ok(spells.includes('Night Comet')&&spells.includes('full incantation item database'));
 assert.ok(spells.includes('id="hub-spell-roster-load"')&&spells.includes('71 sorceries and 98 incantations'));
 const runes=renderKeywordHub('great-runes',catalog);
 assert.equal((runes.match(/data-rune-stat=/g)||[]).length,8);
 const builds=renderKeywordHub('builds',catalog);
 assert.equal((builds.match(/data-hub-build=/g)||[]).length,7);
 const seal=renderKeywordHub('spell-scaling-calculator',catalog);
 assert.ok(seal.includes('id="hub-seal-a"')&&seal.includes('id="hub-seal-b"'));
 assert.match(seal,/does not.*establish 20% more damage/i);
 const client=read('public/src/keyword-hubs-client.mjs');
 assert.ok(client.includes("await import('./armor-source-optin.mjs')"));
 assert.ok(!client.includes("import {loadPinnedArmorSource}"));
 assert.ok(client.includes("await import('./optional-community-rosters.mjs')"));
});
const drop=s=>s.replaceAll(String.fromCharCode(96),'');
function parseOld(s,kind){
 const rows=[];
 for(const line of s.split('\n')){
  const c=line.split('|').slice(1,-1).map(x=>drop(x.trim()));
  if(kind==='core'&&c.length===12&&/^\d+$/.test(c[0]))rows.push([c[1],c[4],c[5]]);
  if(kind==='aux'&&c.length===8&&/^\d+$/.test(c[0]))rows.push([c[1],c[3],c[4]]);
 }
 return rows;
}
function parseCurrent(s,kind){
 const start=kind==='core'?'## 一、美国市场 67 个核心词':'## 二、市场未知的 63 个辅助词';
 const segment=s.split(start)[1]?.split('## ')[0];
 assert.ok(segment,'Missing new matrix section '+kind);
 const rows=[];
 for(const line of segment.split('\n')){
  const c=line.split('|').slice(1,-1).map(x=>drop(x.trim()));
  if(/^\d+$/.test(c[0]))rows.push({old:[c[1],c[2],c[3]],url:c[kind==='core'?4:5]});
 }
 return rows;
}
test('all 130 user-provided metrics survive exactly; mapped target URLs are in 32-page release',()=>{
 const historic=read('docs/SEO_KEYWORD_COVERAGE_130_20261102.md');
 const current=read('docs/SEO_KEYWORD_COVERAGE_130_20261103.md');
 const target=new Set(['','about','armor-optimizer','armor','build-planner','builds','class-optimizer','damage-calculator','equip-load-calculator','game-evidence-queue','great-runes','level-rune-calculator','privacy','respec-planner','soft-caps','spell-calculator','spell-scaling-calculator','spells','stat-calculator','talismans','updates','validation-status','weapon-ar-calculator','weapon-ar-lab','weapon-ar-validation','weapon-compare','weapon-data-workbench','weapon-database','weapon-requirements','weapon-source-review','weapon-upgrade-calculator','weapons'].map(x=>x?'/'+x+'/':'/'));
 for(const [kind,count] of [['core',67],['aux',63]]){
  const old=parseOld(historic,kind),now=parseCurrent(current,kind);
  assert.equal(old.length,count);assert.equal(now.length,count);
  now.forEach((r,i)=>{assert.deepEqual(r.old,old[i],kind+' row '+(i+1));assert.ok(target.has(r.url),'Absent route for '+r.old[0])});
 }
 assert.match(current,/不能声称 130\/130 全部完成/);
 assert.match(current,/不支持自动升级曲线/);
});
