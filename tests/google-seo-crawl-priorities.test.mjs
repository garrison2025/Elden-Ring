import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {injectToolNavigation,REVIEWED_MORE_NAV} from '../scripts/navigation.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const approved=['respec-planner/','soft-caps/','weapon-upgrade-calculator/','weapon-requirements/'];
const experimental=['stat-calculator/','armor-optimizer/',
 'weapon-database/','weapon-ar-calculator/','weapon-compare/','damage-calculator/'];

test('global Google-facing nav only promotes reviewed tools and home research hub',()=>{
 assert.deepEqual(REVIEWED_MORE_NAV.map(([href])=>href),approved);
 for(const slug of ['','build-planner','class-optimizer','soft-caps','privacy']){
  const source=read('public/'+(slug?slug+'/':'')+'index.html');
  const html=injectToolNavigation(source,slug);
  const more=html.match(/<details class="header-more">([\s\S]*?)<\/details>/)?.[1];
  const mobile=html.match(/<details class="mobile-menu">([\s\S]*?)<\/details>/)?.[1];
  assert.ok(more&&mobile);
  const prefix=slug?'../':'';
  const links=[...more.matchAll(/<a href="([^"]+)">/g)].map(m=>m[1]);
  assert.deepEqual(links,[...approved.map(k=>prefix+k),prefix+'#research-title']);
  assert.ok(mobile.includes('href="'+prefix+'#research-title"'));
  for(const unsafe of experimental){
   assert.ok(!more.includes(unsafe),'Research tool promoted in desktop nav: '+unsafe);
   assert.ok(!mobile.includes(unsafe),'Research tool promoted in mobile nav: '+unsafe);
  }
 }
 const home=read('public/index.html');
 assert.ok(home.includes('id="research-title"'));
 for(const unsafe of experimental.filter(x=>x!=='stat-calculator/'&&x!=='weapon-compare/')){
  assert.ok(home.includes('href="'+unsafe+'"'),'Research tool remains in separate homepage card '+unsafe);
 }
});

test('Build Planner stat calculator intent is answered without a duplicate URL or false damage claim',()=>{
 const build=read('public/build-planner/index.html');
 const home=read('public/index.html');
 assert.ok(build.includes('id="build-stat-calculator-guide"'));
 assert.match(build,/What can this Elden Ring stat calculator calculate\?/);
 for(const stat of ['Vigor','Mind','Endurance','Strength','Dexterity','Intelligence','Faith','Arcane'])
  assert.ok(build.includes(stat),'Named attribute missing '+stat);
 assert.ok(build.includes('character level'));
 assert.ok(build.includes('runes needed to level up'));
 assert.ok(build.includes('not</strong> a weapon attack-rating'));
 for(const url of ['../soft-caps/','../respec-planner/','../equip-load-calculator/'])
  assert.ok(build.includes('href="'+url+'"'));
 assert.ok(home.includes('as an eight-stat calculator'));
 assert.ok(!home.includes('href="stat-calculator/"')||home.includes('id="research-title"'),
  'Standalone limited stat calculator is not a new approved search landing page');
 const gate=read('scripts/build.mjs');
 const match=gate.match(/const RELEASE_INDEX_ROUTES=Object\.freeze\(\[([\s\S]+?)\]\)/);
 assert.ok(match&&match[1].includes("'stat-calculator'"),
  'Owner-approved 25 URL sitemap contains the existing stat tool');
});

test('Cloudflare custom 404 exists so nonexistent routes do not get a root index SPA fallback',()=>{
 const html=read('public/404.html');
 assert.match(html,/<meta name="robots" content="noindex,nofollow">/);
 assert.match(html,/<title>Page not found \(404\)/);
 assert.match(html,/href="\/build-planner\/"/);
 assert.match(html,/content="#0D1015"/);
 assert.ok(!html.includes('rel="canonical"'));
});
