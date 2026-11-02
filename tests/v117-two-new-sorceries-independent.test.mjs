import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {V117_TWO_NEW_SORCERIES_DOUBLE_SITE as scenes}
 from '../public/src/v117-two-new-sorceries-direct.mjs';
import {V117_SIMPLE_SORCERIES,V117_OTHER_SIMPLE_SORCERY_DIRECT}
 from '../public/src/v117-spell-scaling-engine.mjs';
test('NEW double independent Chromium 8 sorcery rows are frozen and exact site matches, not arbitrary new spell types',()=>{
 assert.equal(scenes.length,2);
 assert.equal(scenes.reduce((s,x)=>s+x.rows.length*2,0),8);
 for(const s of scenes){
  assert.equal(V117_SIMPLE_SORCERIES[s.spell].magic,s.coefficient);
  assert.equal(V117_SIMPLE_SORCERIES[s.spell].chargedMagic,s.chargedCoefficient);
  for(const r of s.rows){
   assert.equal(V117_OTHER_SIMPLE_SORCERY_DIRECT[s.spell].find(x=>x.int===r.int)?.magic,r.magic);
   assert.equal(V117_OTHER_SIMPLE_SORCERY_DIRECT[s.spell+':charged'].find(x=>x.int===r.int)?.magic,r.chargedMagic);
  }
 }
});
test('NEW 7-sorcery selector supports three charged spells but not arbitrary unsupported charge',()=>{
 const html=readFileSync(new URL('../public/spell-calculator/index.html',import.meta.url),'utf8');
 const app=readFileSync(new URL('../public/src/spell-reference-app.mjs',import.meta.url),'utf8');
 assert.match(html,/<option value="Magic Glintblade">/);
 assert.match(html,/<option value="Night Comet">/);
 assert.match(app,/\['Comet','Magic Glintblade','Night Comet'\]/);
});
