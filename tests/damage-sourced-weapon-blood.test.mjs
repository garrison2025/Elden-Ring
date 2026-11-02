import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SOURCED_WEAPON_BASE_BLOOD,resolveSourcedWeaponBaseBlood as resolve,
 suggestSourcedWeaponBaseBlood as suggest} from '../public/src/damage-sourced-weapon-blood.mjs';
import {estimateBossFirstBloodHits} from '../public/src/damage-boss-first-hit-quick.mjs';

test('eleven individually cited innate weapon Blood Loss base references only',()=>{
 assert.deepEqual(SOURCED_WEAPON_BASE_BLOOD.map(x=>[x.name,x.baseBloodBuildup]),[
  ['Uchigatana',45],['Morning Star',50],['Flamberge',55],
  ['Nagakiba',45],["Scavenger's Curved Sword",45],['Great Knife',38],
  ['Spiked Spear',50],['Great Stars',55],['Spiked Caestus',45],
  ["Bloodhound's Fang",55],['Hand of Malenia',50]
 ]);
 const seen=new Set();
 for(const w of SOURCED_WEAPON_BASE_BLOOD){
  assert.ok(!seen.has(w.id));seen.add(w.id);
  const ref=resolve(w.id);
  assert.equal(ref.name,w.name);
  assert.equal(ref.baseBloodBuildup,w.baseBloodBuildup);
  assert.equal(ref.source,'https://eldenring.wiki.gg/wiki/'+encodeURIComponent(w.name.replaceAll(' ','_')).replaceAll("'",'%27'));
  assert.equal(ref.gameClientVerified,false);
  assert.equal(ref.effectiveBuildupVerified,false);
  assert.equal(ref.eligibleForAutomaticEffectiveHitImport,false);
  assert.match(ref.note,/NOT certified as the effective Blood Loss per landed hit/);
 }
});
test('untrusted AR handoff offers suggestion only, never inferred buildup',()=>{
 assert.equal(suggest('Uchigatana'),'uchigatana-base-blood');
 assert.equal(suggest('Morning Star'),'morning-star-base-blood');
 assert.equal(suggest('Flamberge'),'flamberge-base-blood');
 assert.equal(suggest("Scavenger's Curved Sword"),'scavengers-curved-sword-base-blood');
 assert.equal(suggest("Bloodhound's Fang"),'bloodhounds-fang-base-blood');
 assert.equal(suggest('Spiked Spear'),'spiked-spear-base-blood');
 for(const value of ['Reduvia','Rivers of Blood','uchigatana','Uchigatana · Blood',
  '',null,{},'x'.repeat(140)]){
  assert.equal(suggest(value),null,String(value));
 }
 for(const id of [null,'','__proto__','reduvia-base-blood','Uchigatana'])
  assert.throws(()=>resolve(id),RangeError);
});
test('base value is data only; hypothetical hit estimates require separate player intent',()=>{
 const weapon=resolve('uchigatana-base-blood');
 const boss=estimateBossFirstBloodHits({
  bossId:'godrick-stormveil-ng',effectiveBuildup:weapon.baseBloodBuildup
 });
 assert.equal(boss.firstProcWithin100Hits,8);
 assert.equal(boss.threshold,318);
 assert.equal(weapon.gameClientVerified,false);
 assert.equal(boss.gameClientVerified,false);
});
test('weapon base reference selector never automatically writes effective status or triggers estimate',()=>{
 const html=readFileSync(new URL('../public/damage-calculator/index.html',import.meta.url),'utf8');
 const js=readFileSync(new URL('../public/src/damage-reference-app.mjs',import.meta.url),'utf8');
 for(const name of ['damage-weapon-blood-source-select','damage-weapon-blood-source-preview',
  'damage-weapon-blood-source-name','damage-weapon-blood-source-value',
  'damage-weapon-blood-source-link','damage-weapon-blood-source-confirm',
  'damage-weapon-blood-source-copy','damage-weapon-blood-source-status']){
  assert.equal(html.split('id="'+name+'"').length-1,1,name);
 }
 assert.match(html,/not verified effective per-hit buildup/);
 assert.match(html,/actual landed hit/);
 assert.match(html,/type="checkbox" id="damage-weapon-blood-source-confirm"/);
 assert.match(html,/id="damage-weapon-blood-source-copy" disabled/);
 assert.match(js,/suggestSourcedWeaponBaseBlood\(linkedArContext\?\.weapon\)/);
 assert.match(js,/bloodWeaponCopy\.disabled=true/);
 assert.match(js,/bloodWeaponConfirmation\.checked=false/);
 const copyStart=js.indexOf("bloodWeaponCopy.addEventListener('click',()=>{");
 const copyEnd=js.indexOf('const suggestedBloodRef=',copyStart);
 const copy=js.slice(copyStart,copyEnd);
 assert.match(copy,/if\(!bloodWeaponConfirmation\.checked\|\|bloodWeaponCopy\.disabled\)/);
 assert.match(copy,/field\.dispatchEvent\(new Event\('input'/);
 assert.doesNotMatch(copy,/damage-boss-hit-calculate/);
 assert.doesNotMatch(copy,/damage-timeline-calculate/);
 assert.doesNotMatch(copy,/damage-def-/);
 assert.doesNotMatch(copy,/damage-attack-/);
 assert.match(html,/noindex,follow/);
});
