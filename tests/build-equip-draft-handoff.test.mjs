import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateCommunityCatalog} from '../public/src/community-weapons.mjs';
import {emptyBuildLoadout,evaluateBuildLoadout} from '../public/src/build-loadout.mjs';
import {EQUIP_DRAFT_HANDOFF_SOURCE,createBuildEquipDraftUrl,parseBuildEquipDraft}
 from '../public/src/build-equip-draft-handoff.mjs';
const source=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const cat=validateCommunityCatalog(JSON.parse(source('public/data/community-weapon-catalog.json')));
const w=name=>cat.weapons.find(x=>x.name===name);
test('known equipped weight and manually supplied max transfer only numbers and draft provenance',()=>{
 const configured=emptyBuildLoadout();
 configured.weaponSlots[0].id=w('Uchigatana').id;
 configured.weaponSlots[0].manualWeight='5.5';
 configured.armorSlots[0]={name:'Entered helmet',weight:'3.5',weightSource:'manual'};
 configured.maxEquipLoad='70';
 const result=evaluateBuildLoadout(configured,cat);
 assert.equal(result.exactTotal,9);
 assert.equal(result.unknowns.length,0);
 const u=new URL(createBuildEquipDraftUrl('https://elden-ring-5i9.pages.dev/build-planner/',result.exactTotal,configured.maxEquipLoad));
 assert.equal(u.pathname,'/equip-load-calculator/');
 assert.equal(u.searchParams.get('source'),EQUIP_DRAFT_HANDOFF_SOURCE);
 assert.equal(u.searchParams.get('draftWeight'),'9.000');
 assert.equal(u.searchParams.get('draftMax'),'70.000');
 assert.equal(u.hash,'#draft-build-equipment');
 assert.equal(u.searchParams.has('stats'),false);
 assert.equal(u.searchParams.has('weapon'),false);
 const received=parseBuildEquipDraft(u.search);
 assert.deepEqual(received,{
  source:EQUIP_DRAFT_HANDOFF_SOURCE,
  weight:9,max:70,gameClientVerified:false,playerConfirmed:false,
  note:'Values are a locally calculated Build equipment draft, not independently verified actual in-game equipped weight. Check every source input and the maximum shown in your game before claiming a current roll tier.'
 });
 assert.equal(Object.isFrozen(received),true);
});
test('missing maximum load permits Endurance planning but not automatic roll checker',()=>{
 const original=createBuildEquipDraftUrl('https://example.com/build-planner/',9.455);
 const u=new URL(original);
 assert.equal(u.searchParams.has('draftMax'),false);
 assert.equal(parseBuildEquipDraft(u.search).max,null);
 assert.equal(parseBuildEquipDraft('').gameClientVerified,undefined);
});
test('source-tagged draft handoff cannot be confused with actual displayed game data',()=>{
 const allowed=[
  '?source=build-equipment-draft&draftWeight=0.000',
  '?source=build-equipment-draft&draftWeight=999.000&draftMax=999.000',
  '?source=build-equipment-draft&draftWeight=9.125&draftMax=48.500'
 ];
 for(const q of allowed)assert.equal(parseBuildEquipDraft(q).gameClientVerified,false);
 const invalid=[
  '?draftWeight=9&draftMax=60',
  '?source=evil&draftWeight=9',
  '?source=build-equipment-draft',
  '?source=build-equipment-draft&draftWeight=9&source=build-equipment-draft',
  '?source=build-equipment-draft&draftWeight=9&draftWeight=10',
  '?source=build-equipment-draft&draftWeight=9&draftMax=70&auth=yes',
  '?source=build-equipment-draft&draftWeight=NaN',
  '?source=build-equipment-draft&draftWeight=1e2',
  '?source=build-equipment-draft&draftWeight=-1',
  '?source=build-equipment-draft&draftWeight=1000',
  '?source=build-equipment-draft&draftWeight=1.0000',
  '?source=build-equipment-draft&draftWeight=9&draftMax=0',
  '?source=build-equipment-draft&draftWeight=9&draftMax=bad',
  '?source=build-equipment-draft&draftWeight=9&draftMax=1.0000'
 ];
 for(const q of invalid)assert.throws(()=>parseBuildEquipDraft(q),RangeError,q);
 for(const x of [-1,1000,'NaN',Infinity,1e8,[],null])
  assert.throws(()=>createBuildEquipDraftUrl('https://example.com/build-planner/',x),RangeError);
 assert.throws(()=>parseBuildEquipDraft('?source=build-equipment-draft&draftWeight=9&nonce='+'x'.repeat(200)),RangeError);
});
test('unknown items or unwearable equipment cannot emit an exact-weight transfer',()=>{
 const partially=emptyBuildLoadout();
 partially.armorSlots[0]={name:'Unknown armor',weight:'',weightSource:'manual'};
 const unknown=evaluateBuildLoadout(partially,cat);
 assert.equal(unknown.exactTotal,null);
 assert.ok(unknown.unknowns.length>0);
 const empty=evaluateBuildLoadout(emptyBuildLoadout(),cat);
 assert.equal(empty.exactTotal,0);
 assert.equal(empty.items.length,0);
 const app=source('public/src/build-loadout-app.mjs');
 assert.match(app,/evaluated\.exactTotal!==null&&!unwearable&&evaluated\.items\.length>0/);
 assert.match(app,/Equip Load transfer unavailable:/);
 assert.match(app,/evaluated\.state\.maxEquipLoad/);
 assert.match(app,/createBuildEquipDraftUrl/);
 assert.match(app,/not certified current-game equipment/);
});
test('destination shows read-only draft first and demands an explicit click before using either calculator',()=>{
 const html=source('public/equip-load-calculator/index.html');
 const app=source('public/src/equip-draft-handoff-app.mjs');
 const core=source('public/src/app.mjs');
 const css=source('public/assets/style.css');
 for(const key of ['draft-build-equipment','equip-draft-weight','equip-draft-max',
  'equip-draft-use-roll','equip-draft-use-endurance','equip-draft-feedback'])
  assert.equal(html.split('id="'+key+'"').length-1,1,key);
 assert.match(html,/NOT<\/strong> automatically filled/);
 assert.match(html,/src="\.\.\/src\/equip-draft-handoff-app\.mjs"/);
 assert.match(app,/parseBuildEquipDraft\(location\.search\)/);
 assert.match(app,/if\(!draft\|\|draft\.max===null\)return/);
 assert.match(app,/Math\.ceil\(draft\.weight\*100-1e-8\)\/100/);
 assert.match(app,/game status values/);
 assert.match(core,/dataset\.source==='build-draft'/);
 assert.match(css,/#draft-build-equipment\[hidden\]/);
 assert.doesNotMatch(app,/fetch\(|localStorage|sessionStorage|XMLHttpRequest/);
 assert.match(html,/id="gear-weight"/);
 assert.match(html,/id="endurance-target-weight"/);
 assert.match(html,/index,follow|<meta name="description"/);
});
