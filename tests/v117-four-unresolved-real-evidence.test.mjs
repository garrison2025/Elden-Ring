import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyBuildLoadout} from '../public/src/build-loadout.mjs';
import {exactV117ActivationState,V117_FOUR_ACTIVATION_SITE_STATES}
 from '../public/src/v117-build-activation-reference.mjs';
import {V117_POISE_SITE_TOP10} from '../public/src/v117-armor-poise-top-ten-real.mjs';
import {compareV117UchiR1One} from '../public/src/v117-damage-uchi-first-r1.mjs';
import {readFileSync} from 'node:fs';

const chosen=()=>{const x=emptyBuildLoadout();x.greatRune="Godrick's Great Rune";x.crystalTears[0]='Intelligence-knot Crystal Tear';return x;};
test('real source v1.17 four exact Wretch Rune/Physick ON/OFF states, including baseline and four derived fields',()=>{
 assert.equal(V117_FOUR_ACTIVATION_SITE_STATES.length,4);
 const actual=V117_FOUR_ACTIVATION_SITE_STATES.map(site=>{
  const r=exactV117ActivationState(Array(8).fill(10),chosen(),{runeActive:site.rune,physickActive:site.physick});
  assert.equal(r.status,'EXACT_V117_ACTIVATION_STATE_MATCH');
  assert.deepEqual(r.final,site.stats);
  assert.equal(r.scene.hp,site.hp);assert.equal(r.scene.fp,site.fp);
  assert.equal(r.scene.stamina,site.stamina);assert.equal(r.scene.maxLoad,site.maxLoad);
  assert.equal(r.scene.observedChromeSessions,2);
  return r.final;
 });
 assert.deepEqual(actual,[Array(8).fill(10),[10,10,10,10,10,20,10,10],
  Array(8).fill(15),[15,15,15,15,15,25,15,15]]);
});
test('same-input evidence fails shut for unknown effects, equipped items, other origins and changed stats',()=>{
 const state=chosen();
 assert.equal(exactV117ActivationState([11,...Array(7).fill(10)],state).status,'ACTIVATION_SCENE_NOT_IDENTICAL');
 assert.equal(exactV117ActivationState(Array(8).fill(10),state,{origin:'Prisoner'}).status,'ACTIVATION_SCENE_NOT_IDENTICAL');
 state.talismans[0]='Radagon’s Soreseal';
 assert.equal(exactV117ActivationState(Array(8).fill(10),state).status,'ACTIVATION_SCENE_NOT_IDENTICAL');
 assert.throws(()=>exactV117ActivationState(Array(8).fill(10),chosen(),{runeActive:1}));
});
test('two actual v1.17 Poise-only Chrome reference tables have ten stable rows and non-weight tie ordering',()=>{
 assert.equal(V117_POISE_SITE_TOP10.length,10);
 assert.deepEqual(V117_POISE_SITE_TOP10.map(x=>x.poise),[70,70,70,70,70,70,70,70,69,69]);
 assert.deepEqual(V117_POISE_SITE_TOP10.map(x=>x.weight),[33.7,33.3,33.7,33.7,33.7,33.3,33.3,33.7,33.3,33]);
 assert.equal(V117_POISE_SITE_TOP10[0].arms,"Preceptor's Gloves");
 assert.equal(V117_POISE_SITE_TOP10[5].arms,'Godskin Noble Bracelets');
 assert.equal(V117_POISE_SITE_TOP10[5].weight,33.3);
});
test('real weapon action R1 1 matches independent slash-defense computation; no reference FPS invented',()=>{
 const r=compareV117UchiR1One();
 assert.equal(r.status,'EXACT_V117_ONE_ATTACK_DAMAGE_MATCH');
 assert.equal(r.siteDamage,294);assert.equal(r.displayRounded,294);
 assert.equal(r.siteDpsMatched,false);assert.equal(r.frameDataVerified,false);
});
test('Build controls default OFF and reference activation UI uses exact switch states',()=>{
 const src=readFileSync(new URL('../public/src/build-loadout-app.mjs',import.meta.url),'utf8');
 assert.match(src,/id:'build-v117-rune-active'/);
 assert.match(src,/id:'build-v117-physick-active'/);
 assert.match(src,/exactV117ActivationState/);
 assert.doesNotMatch(src,/Independently composed and twice-observed selected-item stats/);
});
