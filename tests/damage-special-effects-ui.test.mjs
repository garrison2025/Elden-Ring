import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SPECIAL_TALISMAN_EFFECTS,SPECIAL_CHEST_EFFECTS}
 from '../public/src/damage-special-effects.mjs';
const load=p=>readFileSync(new URL('../public/'+p,import.meta.url),'utf8');
test('special mode exists, has all condition controls and no automatic effects',()=>{
 const html=load('damage-calculator/index.html'),js=load('src/damage-reference-app.mjs');
 for(const id of ['damage-special-kind','damage-special-pvp','damage-special-spell',
  'damage-special-chest','damage-special-twohand','damage-special-paired',
  'damage-special-charged','damage-special-fullhp','damage-special-talisman-options',
  'damage-special-factor','damage-special-hit','damage-special-dps','damage-special-status'])
  assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(js,/previewSpecialDamage\(base,effects\)/);
 assert.match(js,/specialGroup\.addEventListener\('change',render\)/);
 assert.equal(SPECIAL_TALISMAN_EFFECTS.length,12);
 assert.equal(SPECIAL_CHEST_EFFECTS.length,2);
 assert.match(html,/not a Tarnished\.dev-tested final game damage result/);
});
test('Damage sharing round-trips opted-in special equipment only and preserves core AR',()=>{
 const js=load('src/damage-reference-app.mjs');
 assert.match(js,/url\.searchParams\.set\('special',sp\.talismans\.join\(','\)\)/);
 assert.match(js,/url\.searchParams\.set\('sarmor',sp\.chestArmor\)/);
 assert.match(js,/specialTalCheckboxes\.get\(id\)\.checked=true/);
 assert.match(js,/calculateManualDamage\(config\(\)\)/);
});
test('Build handoff to Damage contains only selected source-known equipment',()=>{
 const js=load('src/build-loadout-app.mjs');
 assert.match(js,/SPECIAL_TALISMAN_EFFECTS,SPECIAL_CHEST_EFFECTS/);
 assert.match(js,/new URL\('\.\.\/damage-calculator\/',location\.href\)/);
 assert.match(js,/id:'build-special-combat-handoff'/);
 assert.match(js,/if\(!unwearable&&\(knownTal\.length\|\|chest\|\|head\)\)/);
 assert.ok(js.includes('Selecting a bleed/poison talisman or head armor NEVER assumes a status proc has occurred'));
});
