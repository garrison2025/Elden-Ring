import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CLASSES,buildLevel} from '../public/src/core.mjs';
import {validateCommunityCatalog} from '../public/src/community-weapons.mjs';
import {REPRODUCIBLE_BUILD_PRESETS,createReproducibleBuildPreset} from '../public/src/build-reproducible-presets.mjs';
import {evaluateBuildLoadout} from '../public/src/build-loadout.mjs';
import {encodeCombinedBuildBundle,decodeCombinedBuildBundle} from '../public/src/build-combined-bundle.mjs';
const catalog=validateCommunityCatalog(JSON.parse(readFileSync(new URL('../public/data/community-weapon-catalog.json',import.meta.url),'utf8')));
test('all six presets validate exact levels and source weapon gates, and round-trip complete drafts',()=>{
 assert.equal(REPRODUCIBLE_BUILD_PRESETS.length,6);
 for(const row of REPRODUCIBLE_BUILD_PRESETS){
  const draft=createReproducibleBuildPreset(row.id,catalog.weapons);
  assert.equal(buildLevel(CLASSES.find(x=>x.name==='Wretch'),draft.character.stats),row.level);
  assert.equal(draft.equipment.weaponSlots.filter(s=>s.id).length,2);
  assert.equal(draft.equipment.armorSlots.length,4);
  assert.equal(draft.equipment.talismans.filter(Boolean).length,4);
  const result=evaluateBuildLoadout(draft.equipment,catalog);
  assert.ok(result.exactTotal>0);assert.equal(result.unknowns.length,0);assert.equal(result.tier,null);
  assert.equal(result.items.filter(x=>x.slot==='Head')[0].provenance,'tarnished-dev-v1.17-direct-ui');
  assert.deepEqual(decodeCombinedBuildBundle(encodeCombinedBuildBundle(draft,catalog.weapons),catalog.weapons),draft);
 }
});
test('altered observed armor weight cannot retain a numeric source claim',()=>{
 const draft=createReproducibleBuildPreset('strength-125',catalog.weapons);
 draft.equipment.armorSlots[0].weight='0';
 assert.equal(evaluateBuildLoadout(draft.equipment,catalog).exactTotal,null);
 assert.throws(()=>createReproducibleBuildPreset('invalid',catalog.weapons),/preset/);
});
