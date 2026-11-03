import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CLASSES} from '../public/src/core.mjs';
import {emptyBuildLoadout} from '../public/src/build-loadout.mjs';
import {validateCommunityCatalog} from '../public/src/community-weapons.mjs';
import {BUILD_PORTABLE_KIND,BUILD_PORTABLE_SCOPE} from '../public/src/build-portable-json.mjs';
import {BUILD_BUNDLE_KIND,BUILD_BUNDLE_SCOPE,BUILD_BUNDLE_VERSION,
 MAX_BUILD_BUNDLE_JSON_BYTES,validateCombinedBuildBundle,
 encodeCombinedBuildBundle,decodeCombinedBuildBundle}
 from '../public/src/build-combined-bundle.mjs';
const source=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const catalog=validateCommunityCatalog(JSON.parse(source('public/data/community-weapon-catalog.json')));
const weapon=name=>catalog.weapons.find(x=>x.name===name);
const wretch=CLASSES.find(c=>c.name==='Wretch');
const samurai=CLASSES.find(c=>c.name==='Samurai');
const char=(v={})=>({
 schemaVersion:1,kind:BUILD_PORTABLE_KIND,scope:BUILD_PORTABLE_SCOPE,
 origin:samurai.name,stats:[...samurai.stats],weaponId:null,
 ownsTarnishedPack:false,ownsSote:false,targetLevel:150,...v
});
const bundle=(v={},gear=emptyBuildLoadout())=>({
 schemaVersion:BUILD_BUNDLE_VERSION,kind:BUILD_BUNDLE_KIND,scope:BUILD_BUNDLE_SCOPE,
 character:char(v),equipment:gear
});
test('full six-weapon/four-armor/four-talisman/ten-spell/two-tear source-safe draft roundtrips as ONE file',()=>{
 const gear=emptyBuildLoadout();
 gear.weaponSlots[0]={id:weapon('Uchigatana').id,manualWeight:'5.5'};
 gear.weaponSlots[3]={id:weapon('Greatsword').id,manualWeight:''};
 gear.armorSlots[0]={name:'My helmet',weight:'3.5',weightSource:'manual'};
 gear.armorSlots[1]={name:'Unverified torso piece',weight:'',weightSource:'manual'};
 gear.talismans[0]='My selected talisman';
 gear.spells[0]='A named spell';
 gear.crystalTears[0]='Player entered tear';
 gear.greatRune='Player entered Rune';
 gear.maxEquipLoad='75';
 const input=bundle({targetLevel:125},gear);
 const json=encodeCombinedBuildBundle(input,catalog.weapons);
 assert.ok(json.endsWith('\n'));
 assert.ok(new TextEncoder().encode(json).byteLength<MAX_BUILD_BUNDLE_JSON_BYTES);
 const restored=decodeCombinedBuildBundle(json,catalog.weapons);
 assert.equal(restored.kind,BUILD_BUNDLE_KIND);
 assert.equal(restored.scope,BUILD_BUNDLE_SCOPE);
 assert.equal(restored.schemaVersion,1);
 assert.equal(restored.character.targetLevel,125);
 assert.equal(restored.character.origin,'Samurai');
 assert.equal(restored.equipment.weaponSlots.length,6);
 assert.equal(restored.equipment.armorSlots.length,4);
 assert.equal(restored.equipment.talismans.length,4);
 assert.equal(restored.equipment.spells.length,10);
 assert.equal(restored.equipment.crystalTears.length,2);
 assert.equal(restored.equipment.weaponSlots[0].id,weapon('Uchigatana').id);
 assert.equal(restored.equipment.weaponSlots[3].id,weapon('Greatsword').id);
 assert.equal(restored.equipment.armorSlots[0].weight,'3.5');
 assert.equal(restored.equipment.talismans[0],'My selected talisman');
 assert.equal(restored.equipment.spells[0],'A named spell');
 assert.equal(restored.equipment.crystalTears[0],'Player entered tear');
 assert.equal(restored.equipment.greatRune,'Player entered Rune');
 assert.equal(restored.equipment.maxEquipLoad,'75');
 const reencoded=encodeCombinedBuildBundle(restored,catalog.weapons);
 assert.deepEqual(decodeCombinedBuildBundle(reencoded,catalog.weapons),restored);
 for(const prop of ['smithingShortlist','pinnedBuild','balance','savedBuild','gameSave',
  'verifiedDamage','activeRune','activePhysick','armorReference','appToken'])
  assert.equal(Object.hasOwn(restored,prop),false);
});
test('source weapon and BOTH DLC switches checked against bundled catalog BEFORE applying either side',()=>{
 const sote=weapon('Milady');
 assert.ok(sote);
 const gear=emptyBuildLoadout();
 gear.weaponSlots[0].id=sote.id;
 assert.throws(()=>encodeCombinedBuildBundle(bundle({},gear),catalog.weapons),/Shadow of the Erdtree/);
 assert.equal(decodeCombinedBuildBundle(encodeCombinedBuildBundle(bundle({
  ownsSote:true
 },gear),catalog.weapons),catalog.weapons).equipment.weaponSlots[0].id,sote.id);
 const pack=weapon('Idus Sword');
 assert.ok(pack);
 const packGear=emptyBuildLoadout();packGear.weaponSlots[0].id=pack.id;
 assert.throws(()=>encodeCombinedBuildBundle(bundle({ownsSote:true},packGear),catalog.weapons),/Tarnished Pack/);
 assert.equal(validateCombinedBuildBundle(bundle({ownsTarnishedPack:true},packGear),catalog.weapons).equipment.weaponSlots[0].id,pack.id);
 const wretchPack=bundle({origin:'Idus Knight',stats:[...CLASSES.find(c=>c.name==='Idus Knight').stats]},gear);
 assert.throws(()=>validateCombinedBuildBundle(wretchPack,catalog.weapons),/Tarnished Pack/);
 const unknown=emptyBuildLoadout();unknown.weaponSlots[0].id='not-a-weapon';
 assert.throws(()=>validateCombinedBuildBundle(bundle({},unknown),catalog.weapons),/Unknown weapon ID/);
 const chosen=bundle({weaponId:'not-a-weapon'},emptyBuildLoadout());
 assert.throws(()=>validateCombinedBuildBundle(chosen,catalog.weapons),/no longer exists/);
 assert.throws(()=>validateCombinedBuildBundle(bundle(),[]),/catalog/);
});
test('unexpected root, character and nested equipment fields, bad sizes and versions fail closed',()=>{
 const alters=[
  x=>x.scope='FULL_REGULATION_VERIFIED_SAVE',
  x=>x.kind='ELDEN_RING_SAVE_GAME',
  x=>x.schemaVersion=2,
  x=>x.secret='must reject',
  x=>delete x.character,
  x=>delete x.equipment,
  x=>x.character.targetLevel='150',
  x=>x.character.gameVerified=true,
  x=>x.character.stats[0]=0,
  x=>x.character.ownsSote='1',
  x=>x.equipment.extra='unexpected',
  x=>x.equipment.weaponSlots[0].extra='value',
  x=>x.equipment.armorSlots[0].extra='value',
  x=>x.equipment.armorSlots[0].weight='-10',
  x=>x.equipment.weaponSlots[0].id='not-an-existing-weapon',
  x=>x.equipment.talismans=['x'],
  x=>x.equipment.schemaVersion=2,
  x=>x.equipment.crystalTears=['x','y','z'],
  x=>x.equipment.maxEquipLoad='NaN',
  x=>x.equipment.armorSlots[0].weightSource='verified-game-client',
 ];
 for(const alter of alters){
  const x=structuredClone(bundle());alter(x);
  assert.throws(()=>validateCombinedBuildBundle(x,catalog.weapons),RangeError,String(alter));
 }
 for(const raw of ['',[],null,'broken','[]','{"schemaVersion":1}',
  '{}',' '.repeat(MAX_BUILD_BUNDLE_JSON_BYTES+1)]){
  assert.throws(()=>decodeCombinedBuildBundle(raw,catalog.weapons),RangeError,String(raw).slice(0,70));
 }
 assert.equal(MAX_BUILD_BUNDLE_JSON_BYTES,20000);
});
test('one existing Build page combines old character-only and equipment-only exports without new APIs',()=>{
 const html=source('public/build-planner/index.html');
 const app=source('public/src/app.mjs');
 const loadoutApp=source('public/src/build-loadout-app.mjs');
 const combined=source('public/src/build-combined-bundle.mjs');
 for(const id of ['build-combined-backup','build-combined-export','build-combined-file',
  'build-combined-apply','build-combined-clear','build-combined-status'])
  assert.equal(html.split('id="'+id+'"').length-1,1,id);
 assert.match(html,/one-file backup/i);
 assert.match(html,/six weapon slots|all 6 weapon slots/i);
 assert.match(html,/Rune\/Physick <em>activation switches<\/em>/);
 for(const old of ['build-export-json','build-import-json','build-loadout-export',
  'build-loadout-import','build-loadout-restore'])
  assert.equal(html.split('id="'+old+'"').length-1,1,'old workflow preserved: '+old);
 assert.match(app,/decodeCombinedBuildBundle/);
 assert.match(app,/encodeCombinedBuildBundle/);
 assert.match(app,/bridge\.preflight\(record\.equipment/);
 assert.match(app,/bridge\.apply\(record\.equipment\)/);
 assert.match(app,/bridge\.apply\(before\.gear\)/);
 assert.match(app,/MAX_BUILD_BUNDLE_JSON_BYTES/);
 assert.match(app,/localStorage.getItem\(savedKey\)/);
 assert.match(loadoutApp,/buildlab:equipment-draft-bridge-request/);
 assert.match(loadoutApp,/evaluateBuildLoadout\(v,catalog/);
 assert.doesNotMatch(combined,/fetch\(|localStorage|sessionStorage|XMLHttpRequest/);
 const i=app.indexOf("$('#build-combined-apply').addEventListener");
 const j=app.indexOf("const savedKey='buildlab:local-build:v1'");
 assert.ok(i>0&&j>i);
 const combinedUI=app.slice(i,j);
 assert.doesNotMatch(combinedUI,/localStorage\.setItem|fetch\(/);
});
