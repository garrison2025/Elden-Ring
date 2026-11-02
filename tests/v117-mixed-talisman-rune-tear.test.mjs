import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyBuildLoadout} from '../public/src/build-loadout.mjs';
import {V117_MIXED_THREE_CATEGORY_STATES as SCENES,exactV117MixedTalismanRuneTear as calc}
 from '../public/src/v117-mixed-talisman-rune-tear.mjs';
const load=()=>{const x=emptyBuildLoadout();x.greatRune="Godrick's Great Rune";
 x.crystalTears[0]='Intelligence-knot Crystal Tear';x.talismans[0]='Starscourge Heirloom';return x;};
test('4 actual same-input mixed v1.17 Build states reproduce 32 independent character stat values',()=>{
 assert.equal(SCENES.length,4);
 for(const x of SCENES){
  const result=calc(Array(8).fill(10),load(),{runeActive:x.rune,physickActive:x.physick});
  assert.equal(result.status,'EXACT_V117_MIXED_THREE_CATEGORY_STATS_MATCH');
  assert.equal(result.independentFinalStats,8);
  assert.deepEqual(result.final,x.stats);
  assert.equal(result.source.independentSourceReads,2);
  assert.equal(result.source.equippedWeight,.8);
 }
 assert.deepEqual(SCENES.map(x=>[x.stats[3],x.stats[5]]),[[15,10],[15,20],[20,15],[20,25]]);
});
test('mixed results cannot claim validity for other gear, class, stats or nonboolean toggles',()=>{
 const x=load();
 assert.equal(calc(Array(8).fill(10),x,{origin:'Astrologer'}).status,'MIXED_BUILD_CONTEXT_UNOBSERVED');
 assert.equal(calc([11,...Array(7).fill(10)],x).status,'MIXED_BUILD_CONTEXT_UNOBSERVED');
 x.talismans[1]='Other';assert.equal(calc(Array(8).fill(10),x).status,'MIXED_BUILD_CONTEXT_UNOBSERVED');
 assert.throws(()=>calc(Array(8).fill(10),load(),{runeActive:'true'}));
});
