import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyBuildLoadout} from '../public/src/build-loadout.mjs';
import {summarizeBuildEffects} from '../public/src/build-effect-summary.mjs';
const base=Array(8).fill(10),opts={origin:'Wretch'};
const configured=()=>{const s=emptyBuildLoadout();s.greatRune="Godrick's Great Rune";s.crystalTears[0]='Intelligence-knot Crystal Tear';s.talismans[0]='Starscourge Heirloom';return s;};
test('four exact activation scenes reuse observed deltas without modifying allocated attributes',()=>{
 for(const runeActive of [false,true])for(const physickActive of [false,true]){
  const r=summarizeBuildEffects(base,configured(),{...opts,runeActive,physickActive});
  assert.equal(r.status,'exact-reference');assert.equal(r.exactReference,true);
  assert.deepEqual(r.scenario,base.map((n,i)=>n+(i===3?5:0)+(runeActive?5:0)+(physickActive&&i===5?10:0)));
  assert.equal(r.inactive.length,Number(!runeActive)+Number(!physickActive));
  assert.deepEqual(base,Array(8).fill(10));
 }
});
test('partial known effects are not full effective attributes; unknown items remain explicit',()=>{
 const s=configured();s.weaponSlots[0].id='unknown-passive';s.armorSlots[1].name='Other armor';s.talismans[1]='Unsupported talisman';
 const r=summarizeBuildEffects(base,s,{...opts,runeActive:true,physickActive:true});
 assert.equal(r.status,'partial-known-effects');assert.equal(r.unknown.length,3);
 assert.equal(r.scenario[3],20);assert.equal(r.scenario[5],25);assert.equal(r.exactReference,false);
});
test('stat caps and incompatible variants withhold scenario values',()=>{
 const s=configured(),high=[...base];high[3]=98;
 assert.equal(summarizeBuildEffects(high,s,opts).scenario,null);
 s.talismans[0]="Radagon's Scarseal";s.talismans[1]="Radagon's Soreseal";
 const r=summarizeBuildEffects(base,s,opts);
 assert.equal(r.status,'incompatible');assert.equal(r.scenario,null);
 assert.throws(()=>summarizeBuildEffects([1,...base.slice(1)],s,opts),/Vigor/);
});
test('unselected activation and duplicate tears are unresolved, no guessed bonus',()=>{
 const s=emptyBuildLoadout();
 assert.equal(summarizeBuildEffects(base,s,{...opts,runeActive:true}).unknown.length,1);
 s.crystalTears=['Intelligence-knot Crystal Tear','Intelligence-knot Crystal Tear'];
 const r=summarizeBuildEffects(base,s,{...opts,physickActive:true});
 assert.equal(r.status,'partial-known-effects');assert.deepEqual(r.scenario,base);
});
