import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {COMPACT_SYNTHETIC_REGULATION} from '../public/data/ar-compact-synthetic.mjs';
import {calculateAr,DAMAGE_TYPES} from '../public/src/weapon-ar.mjs';
import {describeLocalWeapon} from '../public/src/ar-workbench-core.mjs';
import {compareSourceWeaponLoadouts,inspectCompareVariant,COMPARE_MIN_WEAPONS,COMPARE_MAX_WEAPONS} from '../public/src/weapon-compare-sourced.mjs';
const root=structuredClone(COMPACT_SYNTHETIC_REGULATION);
const names=root.weapons.map(x=>x.name);
const stats={str:40,dex:20,int:10,fai:10,arc:10};
const options={twoHanded:false,gameVersion:'FICTIONAL-ONLY',sourceReference:'Invented local QA source'};
const pick=(index,upgrade=0)=>({name:names[index],upgrade});
test('two to four *different selections* each use the exact original source AR engine',()=>{
 const selections=[pick(0,0),pick(1,1),pick(2,0),pick(3,1)];
 for(const count of [2,3,4]){
  const result=compareSourceWeaponLoadouts(root,selections.slice(0,count),stats,options);
  assert.equal(result.rows.length,count);
  assert.equal(result.deltaFromFirst[0],0);
  assert.equal(result.certification,'SOURCE_PARAMETER_RESEARCH_ONLY');
  assert.match(result.note,/NOT establish higher actual hit damage/);
  for(let i=0;i<count;i++){
   const {profile}=describeLocalWeapon(root,selections[i].name,'FICTIONAL-ONLY',options.sourceReference);
   const direct=calculateAr(profile,stats,{affinity:'SOURCE AFFINITY',
    upgrade:selections[i].upgrade,twoHanded:false});
   assert.equal(result.rows[i].total,direct.total);
   assert.deepEqual(result.rows[i].components,
    Object.fromEntries(DAMAGE_TYPES.map(d=>[d,direct.perElement.find(p=>p.element===d)?.displayed??0])));
   assert.equal(result.deltaFromFirst[i],result.rows[i].total-result.rows[0].total);
  }
 }
 assert.equal(COMPARE_MIN_WEAPONS,2);assert.equal(COMPARE_MAX_WEAPONS,4);
});
test('same weapon with different upgrades is a valid independent comparison',()=>{
 const r=compareSourceWeaponLoadouts(root,[pick(0,0),pick(0,1)],stats,options);
 assert.ok(r.rows[1].total>r.rows[0].total);
 assert.equal(r.rows[0].name,r.rows[1].name);
 assert.equal(r.rows[0].upgrade,0);assert.equal(r.rows[1].upgrade,1);
 assert.throws(()=>compareSourceWeaponLoadouts(root,[pick(0,0),pick(0,0)],stats,options),
  /selected twice/);
});
test('two-hand grip is recomputed by weapon-aware source rules, not generic global bonus',()=>{
 const one=compareSourceWeaponLoadouts(root,[pick(0),pick(2)],stats,options);
 const two=compareSourceWeaponLoadouts(root,[pick(0),pick(2)],stats,{...options,twoHanded:true});
 assert.ok(two.rows[0].total>one.rows[0].total);
 assert.equal(two.rows[1].total,one.rows[1].total,'paired grip has no standard extra STR multiplier');
 assert.equal(two.rows[1].gripMode,'paired');
 assert.equal(two.rows[0].effectiveStrength,60);
});
test('requirements and split physical/magic components remain separate, no actual damage claim',()=>{
 const s={...stats,int:10};
 const r=compareSourceWeaponLoadouts(root,[pick(0),pick(3)],s,options);
 assert.equal(r.rows[0].requirementsMet,true);
 assert.equal(r.rows[1].requirementsMet,false);
 assert.deepEqual(r.rows[1].unmet,['int']);
 assert.ok(r.rows[1].components.magic>0);
 assert.ok(r.rows[1].components.physical>0);
 assert.ok(r.highestNominalEligible!==null);
 assert.match(r.note,/enemy defenses/);
});
test('source upgrade and exact-name validation fail closed instead of inventing missing values',()=>{
 const choices=[pick(0),pick(1)];
 for(const bad of [
  [pick(0)],[pick(0),pick(1),pick(2),pick(3),pick(0,1)],
  [{name:'Uchigatana',upgrade:0},pick(1)],
  [pick(0,25),pick(1)],[{name:names[0],upgrade:-1},pick(1)],
  [{name:names[0],upgrade:0.5},pick(1)]
 ])assert.throws(()=>compareSourceWeaponLoadouts(root,bad,stats,options),RangeError);
 for(const bad of [
  {...stats,str:0},{...stats,arc:100},{...stats,arc:1.5},{...stats,int:undefined}
 ])assert.throws(()=>compareSourceWeaponLoadouts(root,choices,bad,options),RangeError);
 assert.throws(()=>compareSourceWeaponLoadouts(root,choices,stats,{...options,twoHanded:'yes'}),RangeError);
 assert.throws(()=>compareSourceWeaponLoadouts(null,choices,stats,options),RangeError);
 const info=inspectCompareVariant(root,names[0],options.gameVersion,options.sourceReference);
 assert.deepEqual(info.upgrades,[0,1]);
 assert.equal(info.reinforcement,'smithing');
 assert.throws(()=>inspectCompareVariant(root,'Invented Fake',options.gameVersion,options.sourceReference),RangeError);
});
test('missing source mechanics never turn into absent weapon zeros',()=>{
 const broken=structuredClone(root);
 broken.weapons[1].requirements=null;
 assert.throws(()=>compareSourceWeaponLoadouts(broken,[pick(0),pick(1)],stats,options),
  /requirements|record/i);
});
test('dedicated route has standalone intent, noindex source gate and zero remote auto-fetch',()=>{
 const source=new URL('../',import.meta.url);
 const read=f=>readFileSync(new URL(f,source),'utf8');
 const html=read('public/weapon-compare/index.html');
 const app=read('public/src/weapon-compare-app.mjs');
 const worker=read('public/src/ar-workbench-worker.mjs');
 const build=read('scripts/build.mjs');
 assert.match(html,/<title>Elden Ring Weapon Comparison Table/);
 assert.match(html,/<h1>Elden Ring Weapon Comparison Table<\/h1>/);
 assert.match(html,/<meta name="robots" content="noindex,nofollow">/);
 assert.ok(html.includes('id="wc-source-status"')&&html.includes('id="wc-output"'));
 assert.ok(html.includes('id="wc-twohand"')&&html.includes('id="wc-add"'));
 assert.match(app,/sourceButton\?\.addEventListener\('click',async/);
 assert.match(app,/downloadV117Source\(fetch\)/);
 assert.match(app,/textContent=String\(value\)/);
 assert.match(worker,/case 'comparison-multiple'/);
 assert.match(worker,/compareSourceWeaponLoadouts\(source,m.selections,m.stats/);
 const allowlist=build.match(/const RELEASE_INDEX_ROUTES=Object\.freeze\(\[([\s\S]*?)\]\);/)?.[1]??'';
 assert.ok(allowlist.includes("'weapon-compare'"),
  'Owner-approved public indexing includes this existing source-limited page');
 assert.match(build,/const permanentlyWithheld=Object\.freeze\(\[[\s\S]*?'weapon-compare'/);
 assert.match(build,/const strictResearch=Object\.freeze\(\[[\s\S]*?'weapon-compare'/);
});
