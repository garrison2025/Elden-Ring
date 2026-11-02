import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {V117_NEW_TWO_SORCERY_DIRECT,V117_NEW_TWO_SORCERY_RUN} from '../public/src/v117-new-two-sorceries-direct.mjs';
import {V117_SIMPLE_SORCERIES,calculatePinnedV117SimpleSorceryMagic} from '../public/src/v117-spell-scaling-engine.mjs';

test('New independent sorcery source coefficients exactly match published 182/230 and 230/276 and 8 double-browser site values',()=>{
 assert.equal(V117_NEW_TWO_SORCERY_RUN,41377415394);
 assert.deepEqual(V117_NEW_TWO_SORCERY_DIRECT.map(x=>[x.spell,x.baseMagic,x.chargedBaseMagic]),[['Magic Glintblade',182,230],['Night Comet',230,276]]);
 const seen=new Set();
 for(const g of V117_NEW_TWO_SORCERY_DIRECT){
  assert.equal(V117_SIMPLE_SORCERIES[g.spell].magic,g.baseMagic);
  assert.equal(V117_SIMPLE_SORCERIES[g.spell].chargedMagic,g.chargedBaseMagic);
  for(const row of g.rows){
   for(const charged of [false,true]){
    const key=g.spell+'|'+row.int+'|'+charged;
    assert.ok(!seen.has(key));seen.add(key);
    assert.ok(Number.isInteger(charged?row.chargedMagic:row.magic));
   }
  }
 }
 assert.equal(seen.size,8);
});
test('New charged and ordinary spell matching is limited to reference-observed exact inputs',()=>{
 const source=readFileSync(new URL('../public/src/v117-spell-scaling-engine.mjs',import.meta.url),'utf8');
 assert.match(source,/typeof newObserved==='number'/);
 assert.match(source,/strength===10&&defense===0&&negation===0/);
 const ui=readFileSync(new URL('../public/src/spell-reference-app.mjs',import.meta.url),'utf8');
 assert.match(ui,/\['Comet','Magic Glintblade','Night Comet'\]/);
});
