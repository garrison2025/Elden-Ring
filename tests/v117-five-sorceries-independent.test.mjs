import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {V117_OTHER_SIMPLE_SORCERY_DIRECT,V117_SIMPLE_SORCERIES,calculatePinnedV117SimpleSorceryMagic}
 from '../public/src/v117-spell-scaling-engine.mjs';
const src=JSON.parse(readFileSync(new URL('../scripts/v117-three-other-sorceries-double-browser-evidence.json',import.meta.url),'utf8'));
test('three other distinct source spells have exactly 8 twice-observed ordinary rows',()=>{
 assert.equal(src.entries.length,3);
 assert.equal(src.run,41373017465);
 assert.equal(src.entries.reduce((n,x)=>n+x.rows.length,0),8);
 for(const item of src.entries){
  assert.ok(src.sourceCoefficientUrls[item.spell]);
  assert.equal(V117_SIMPLE_SORCERIES[item.spell].magic,item.coefficient);
  assert.deepEqual(V117_OTHER_SIMPLE_SORCERY_DIRECT[item.spell].map(x=>[x.int,x.magic]),
   item.rows.map(([int,one,two])=>{assert.equal(one,two);return[int,one];}));
 }
});
test('charged Comet is separately observed 2x2, uses distinct independently sourced 365% coefficient',()=>{
 assert.equal(src.chargedCometPending,false);
 assert.equal(src.chargedComet.run,41373171565);
 assert.equal(src.chargedComet.coefficient,365);
 assert.equal(V117_SIMPLE_SORCERIES.Comet.chargedMagic,365);
 assert.deepEqual(V117_OTHER_SIMPLE_SORCERY_DIRECT['Comet:charged'].map(x=>[x.int,x.magic]),
  [[60,986],[80,1117]]);
 assert.deepEqual(src.chargedComet.rows,[[60,986,986],[80,1117,1117]]);
});
test('refuse charged unsupported spells and missing INT requirement before source evaluation',()=>{
 const empty={weapons:[],reinforceTypes:{},calcCorrectGraphs:{},attackElementCorrects:{}};
 assert.throws(()=>calculatePinnedV117SimpleSorceryMagic(empty,{spell:'Glintstone Arc',charged:true,intelligence:40}),/Charged damage/);
 assert.throws(()=>calculatePinnedV117SimpleSorceryMagic(empty,{spell:'Comet',charged:'true',intelligence:60}),/explicit boolean/);
 assert.equal(calculatePinnedV117SimpleSorceryMagic(empty,{spell:'Comet',intelligence:40}).status,'UNSUPPORTED_SPELL_REQUIREMENTS');
});
test('user-visible selector exposes charged case without presenting AoE splash as one-hit parity',()=>{
 const html=readFileSync(new URL('../public/spell-calculator/index.html',import.meta.url),'utf8');
 const app=readFileSync(new URL('../public/src/spell-reference-app.mjs',import.meta.url),'utf8');
 assert.match(html,/id="spell-math-charged"/);
 assert.match(html,/not additional AoE splash/);
 assert.match(app,/charged:\$\('spell-math-charged'\)\.checked/);
 assert.match(app,/ensureChargeChoice/);
});
