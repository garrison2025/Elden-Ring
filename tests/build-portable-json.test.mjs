import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CLASSES,buildLevel} from '../public/src/core.mjs';
import {validateCommunityCatalog} from '../public/src/community-weapons.mjs';
import {BUILD_PORTABLE_KIND,BUILD_PORTABLE_SCOPE,BUILD_PORTABLE_VERSION,
 MAX_BUILD_PORTABLE_JSON_BYTES,makePortableBuildJson,parsePortableBuildJson,
 validatePortableBuildDraft} from '../public/src/build-portable-json.mjs';
const path=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const catalog=validateCommunityCatalog(JSON.parse(path('public/data/community-weapon-catalog.json')));
const hero=CLASSES.find(x=>x.name==='Samurai');
const base=(edit={})=>({
 schemaVersion:1,kind:BUILD_PORTABLE_KIND,scope:BUILD_PORTABLE_SCOPE,
 origin:hero.name,stats:[...hero.stats],weaponId:null,
 ownsTarnishedPack:false,ownsSote:false,targetLevel:150,...edit
});
test('portable character file exact bounded roundtrip and no invented equipment state',()=>{
 const input=base({stats:hero.stats.map((v,i)=>i===0?v+10:v),targetLevel:125});
 const json=makePortableBuildJson(input);
 const restored=parsePortableBuildJson(json);
 assert.equal(BUILD_PORTABLE_VERSION,1);
 assert.equal(BUILD_PORTABLE_SCOPE,'CLASS_STATS_OPTIONAL_WEAPON_TARGET_ONLY');
 assert.ok(json.endsWith('\n'));
 assert.ok(json.length<MAX_BUILD_PORTABLE_JSON_BYTES);
 assert.deepEqual(restored,validatePortableBuildDraft(input));
 assert.equal(restored.origin,'Samurai');
 assert.equal(buildLevel(hero,restored.stats),19);
 assert.equal(restored.targetLevel,125);
 assert.equal(restored.weaponId,null);
 assert.equal(restored.ownsTarnishedPack,false);
 assert.equal(restored.ownsSote,false);
 assert.equal(Object.keys(restored).length,9);
 for(const field of ['equipment','armor','talismans','spells','runeCash',
  'inventory','smelting','smithing','status','gameVerified','damage'])
  assert.equal(Object.hasOwn(restored,field),false,field+' is not exported');
 assert.equal(Object.isFrozen(restored),true);
 assert.equal(Object.isFrozen(restored.stats),true);
});
test('known Uchigatana ID re-imports only with real bundled catalog available',()=>{
 const w=catalog.weapons.find(x=>x.name==='Uchigatana');
 assert.ok(w);
 const input=base({weaponId:w.id});
 const serialized=makePortableBuildJson(input,catalog.weapons);
 assert.equal(parsePortableBuildJson(serialized,catalog.weapons).weaponId,w.id);
 assert.throws(()=>parsePortableBuildJson(serialized),/catalog/i);
 const missing=JSON.parse(serialized);missing.weaponId='nonexistent-weapon-id';
 assert.throws(()=>parsePortableBuildJson(JSON.stringify(missing),catalog.weapons),/no longer exists/);
 const invalid=JSON.parse(serialized);invalid.weaponId='<script>alert(1)</script>';
 assert.throws(()=>parsePortableBuildJson(JSON.stringify(invalid),catalog.weapons),/Invalid weapon ID/);
});
test('SOTE weapon cannot be used without independent SOTE switch; Tarnished Pack origin also gated',()=>{
 const sote=catalog.weapons.find(x=>x.name==='Sword of Night');
 assert.ok(sote);
 const bad=base({weaponId:sote.id,ownsSote:false});
 assert.throws(()=>makePortableBuildJson(bad,catalog.weapons),/Shadow of the Erdtree/);
 const accepted=base({weaponId:sote.id,ownsSote:true});
 assert.equal(parsePortableBuildJson(makePortableBuildJson(accepted,catalog.weapons),catalog.weapons).weaponId,sote.id);
 const extra=CLASSES.find(c=>c.name==='Idus Knight');
 assert.ok(extra);
 assert.throws(()=>makePortableBuildJson(base({
  origin:extra.name,stats:extra.stats,ownsTarnishedPack:false
 })),/Tarnished Pack/);
 const yes=base({origin:extra.name,stats:[...extra.stats],ownsTarnishedPack:true});
 assert.equal(parsePortableBuildJson(makePortableBuildJson(yes)).origin,extra.name);
});
test('unrecognized schema, unexpected fields, malformed JSON and unsafe values fail closed',()=>{
 const mutations=[
  x=>x.kind='GAME_SAVE_VERIFIED',
  x=>x.schemaVersion=2,
  x=>x.scope='FULL_GAME_EQUIPMENT',
  x=>x.origin='Fake Knight',
  x=>x.stats=x.stats.slice(1),
  x=>x.stats[0]=0,
  x=>x.stats[0]=100,
  x=>x.stats[0]='12',
  x=>x.weaponId='',
  x=>x.weaponId=42,
  x=>x.ownsTarnishedPack=1,
  x=>x.ownsSote='true',
  x=>x.targetLevel=714,
  x=>x.targetLevel=0,
  x=>x.targetLevel='150',
  x=>x.targetLevel=1.25,
  x=>x.score='9999999',
  x=>x.equipment={weapon:'fiction'},
  x=>delete x.stats,
  x=>delete x.scope,
  x=>x['__proto__']='ignored-by-js-object'
 ];
 for(const alter of mutations){
  const x=structuredClone(base());
  alter(x);
  if(alter.toString().includes("__proto__"))continue;
  assert.throws(()=>makePortableBuildJson(x),RangeError,String(alter));
 }
 for(const json of ['',null,[],{},'invalid JSON','[]',
  '{"schemaVersion":1}', '{"__proto__":{"polluted":true}}',
  JSON.stringify({...base(),extras:null}),
  JSON.stringify({...base(),targetLevel:Infinity}),
  ' '.repeat(MAX_BUILD_PORTABLE_JSON_BYTES+1)
 ]){
  assert.throws(()=>parsePortableBuildJson(json),RangeError,String(json).slice(0,100));
 }
 const malicious=JSON.parse(makePortableBuildJson(base()));
 Object.defineProperty(malicious,'__proto__',{value:{polluted:true},enumerable:true});
 assert.throws(()=>makePortableBuildJson(malicious),RangeError);
});
test('import UI is explicit, bounded and never requires API/persistence',()=>{
 const html=path('public/build-planner/index.html');
 const app=path('public/src/app.mjs');
 const core=path('public/src/build-portable-json.mjs');
 const css=path('public/assets/style.css');
 for(const id of ['build-portable-json','build-export-json','build-import-json',
  'build-import-apply','build-import-clear','build-portable-feedback'])
  assert.equal(html.split('id="'+id+'"').length-1,1,id);
 assert.match(html,/does not include<\/strong> armor, equipped slots/);
 assert.match(html,/saved local Builds are untouched/);
 assert.match(html,/maximum 8 KiB/);
 assert.match(app,/makePortableBuildJson/);
 assert.match(app,/parsePortableBuildJson\(text,weaponCatalog\?\.weapons\?\?null\)/);
 assert.match(app,/const record=parsePortableBuildJson/);
 assert.match(app,/smithingIds=\[\];/);
 assert.match(app,/pinnedBuild=null;/);
 assert.match(app,/setTimeout\(\(\)=>URL.revokeObjectURL\(objectUrl\),1200\)/);
 assert.match(app,/file\.size>MAX_BUILD_PORTABLE_JSON_BYTES/);
 assert.match(css,/#build-portable-feedback\[data-state=error\]/);
 assert.doesNotMatch(core,/fetch\(|localStorage|sessionStorage/);
 // File imports do not auto-save existing localStorage snapshots.
 const section=app.slice(app.indexOf("$('#build-import-apply').addEventListener"),
  app.indexOf("const savedKey='buildlab:local-build:v1'"));
 assert.doesNotMatch(section,/localStorage\.setItem/);
 assert.doesNotMatch(section,/fetch\(/);
});
