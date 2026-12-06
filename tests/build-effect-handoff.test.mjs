import test from 'node:test';import assert from 'node:assert/strict';
import {buildKnownEffectLinks,parseKnownEffectAttributes} from '../public/src/build-effect-handoff.mjs';
const e={status:'partial-known-effects',scenario:[15,15,15,20,15,25,15,15],bonuses:[5,5,5,10,5,15,5,5]};
test('scenario transfers only initial combat attributes as fragment, not source or active effects',()=>{
 const x=buildKnownEffectLinks(e,['Uchigatana','Uchigatana','Greatsword']);
 assert.equal(x.weapons.length,2);assert.deepEqual(x.attrs,[20,15,25,15,15]);
 for(const url of [x.spellUrl,...x.weapons.map(x=>x.href)]){
  const u=new URL(url,'https://example.invalid/build-planner/');
  assert.deepEqual(parseKnownEffectAttributes(u.hash),x.attrs);
  assert.equal(u.searchParams.has('player'),false);assert.equal(u.searchParams.has('effects'),false);
 }
 assert.match(x.note,/Unknown effects/);
});
test('no handoff for invalid caps or incompatible gear, no fake bonus',()=>{
 for(const x of [null,{...e,scenario:null},{...e,status:'incompatible'},{...e,status:'cap-unresolved'},{...e,scenario:[15,15,15,100,15,25,15,15]},{...e,bonuses:Array(8).fill(0)}])assert.equal(buildKnownEffectLinks(x),null);
 for(const hash of ['', '#known-effect-attributes=1,2,3,4,100','#known-effect-attributes=1,2,3,4,5&x=1','#known-effect-attributes=01,2,3,4,5'])assert.equal(parseKnownEffectAttributes(hash),null);
});
