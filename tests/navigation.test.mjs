import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {injectToolNavigation} from '../scripts/navigation.mjs';
test('all 12 tool/reference entries are present in source homepage grid',async()=>{
 const html=await readFile(resolve('public/index.html'),'utf8');
 const slugs=['build-planner','class-optimizer','level-rune-calculator','equip-load-calculator',
              'respec-planner','soft-caps','weapon-requirements','armor-optimizer','weapon-upgrade-calculator','weapon-database','weapon-ar-calculator','damage-calculator'];
 for(const slug of slugs)assert.ok(html.includes('class="panel tool-card" href="'+slug+'/'),slug+' missing');
 assert.equal((html.match(/class="panel tool-card"/g)||[]).length,12);
 assert.equal((html.match(/class="respec-feature"/g)||[]).length,0);
});
test('builder uses reviewed-only desktop/mobile nav and one research-hub link',async()=>{
 for(const path of ['public/index.html','public/build-planner/index.html','public/weapon-data-workbench/index.html']){
  const source=await readFile(resolve(path),'utf8');
  const uri=path==='public/index.html'?'':path.split('/')[1];
  const html=injectToolNavigation(source,uri);
  assert.match(html,/class="header-more"/);
  const prefix=uri?'../':'';
  const desktop=html.match(/<details class="header-more">([\s\S]*?)<\/details>/)?.[1];
  const mobile=html.match(/<details class="mobile-menu">([\s\S]*?)<\/details>/)?.[1];
  assert.ok(desktop&&mobile,'Both nav components exist '+uri);
  for(const name of ['respec-planner','soft-caps','weapon-upgrade-calculator']){
   assert.ok(desktop.includes('href="'+prefix+name+'/"'),name+' absent desktop '+uri);
   assert.ok(mobile.includes('href="'+prefix+name+'/"'),name+' absent mobile '+uri);
  }
  assert.ok(desktop.includes('href="'+prefix+'#research-title"'));
  assert.ok(mobile.includes('href="'+prefix+'#research-title"'));
  for(const withheld of ['stat-calculator/','weapon-requirements/','armor-optimizer/',
   'weapon-database/','weapon-ar-calculator/','weapon-compare/',
   'damage-calculator/','updates/']){
   assert.ok(!desktop.includes(withheld),'Unreviewed link in prominent desktop navigation '+withheld);
   assert.ok(!mobile.includes(withheld),'Unreviewed link in prominent mobile navigation '+withheld);
  }
  assert.equal(injectToolNavigation(html,uri),html,'Build transform must be idempotent');
 }
});
test('research tools remain reachable via the explicit home research section',async()=>{
 const home=await readFile(resolve('public/index.html'),'utf8');
 assert.ok(home.includes('id="research-title"'));
 for(const name of ['weapon-requirements','armor-optimizer','weapon-database',
  'weapon-ar-calculator','damage-calculator'])
  assert.ok(home.includes('class="panel tool-card" href="'+name+'/"'),name+' must stay discoverable');
});
