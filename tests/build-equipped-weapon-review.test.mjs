import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateCommunityCatalog,weaponWieldShortfall} from '../public/src/community-weapons.mjs';
import {emptyBuildLoadout} from '../public/src/build-loadout.mjs';
import {reviewEquippedWeapons} from '../public/src/build-equipped-weapon-review.mjs';
import {parseWeaponCompareCandidates} from '../public/src/weapon-compare-candidate-handoff.mjs';
const catalog=validateCommunityCatalog(JSON.parse(readFileSync(new URL('../public/data/community-weapon-catalog.json',import.meta.url),'utf8')));
const pick=name=>catalog.weapons.find(x=>x.name===name);
const base=[40,20,25,40,20,10,10,10];
test('six slots stay distinct, duplicate names deduplicate only for comparison; no inferred effect stats',()=>{
 const s=emptyBuildLoadout();for(const [i,n] of [[0,'Uchigatana'],[1,'Greatsword'],[3,'Uchigatana']])s.weaponSlots[i].id=pick(n).id;
 s.talismans[0]="Radagon's Soreseal";s.weaponSlots[3].manualWeight='1';
 const r=reviewEquippedWeapons(s,catalog,base,{origin:'Wretch'});
 assert.equal(r.rows.length,3);assert.equal(r.uniqueNames.length,2);
 assert.deepEqual(r.stats,base.slice(3));assert.equal(r.rows[2].weight,1);assert.equal(r.rows[2].weightProvenance,'user-entered');
 for(const row of r.rows)assert.equal(row.oneHandPoints,weaponWieldShortfall(pick(row.name),base.slice(3)).oneHandPoints);
 assert.deepEqual(parseWeaponCompareCandidates(r.comparisonUrl.slice(r.comparisonUrl.indexOf('?'))).names,['Uchigatana','Greatsword']);
 assert.equal(r.gameClientVerified,false);
});
test('more than four unique names require selection rather than silent truncation',()=>{
 const s=emptyBuildLoadout();const names=['Uchigatana','Greatsword','Buckler','Kite Shield','Longsword','Jellyfish Shield'];
 names.forEach((name,i)=>s.weaponSlots[i].id=pick(name).id);
 const r=reviewEquippedWeapons(s,catalog,base,{origin:'Wretch'});
 assert.equal(r.rows.length,6);assert.equal(r.compareSelectionRequired,true);assert.equal(r.comparisonUrl,null);
});
test('class floors, DLC locks and disputed requirements fail closed',()=>{
 const s=emptyBuildLoadout();s.weaponSlots[0].id=pick('Milady').id;
 assert.throws(()=>reviewEquippedWeapons(s,catalog,base,{origin:'Wretch'}),/Enable Shadow/);
 assert.throws(()=>reviewEquippedWeapons(s,catalog,[1,...base.slice(1)],{origin:'Wretch',allowSote:true}),/Vigor/);
 const disputed=catalog.weapons.find(w=>w.expansion!=='Shadow of the Erdtree'&&w.expansion!=='Tarnished Pack'&&weaponWieldShortfall(w,base.slice(3)).sourceDisputed);
 if(disputed){
  s.weaponSlots[0].id=disputed.id;
  const r=reviewEquippedWeapons(s,catalog,base,{origin:'Wretch'});
  assert.equal(r.rows[0].known,false);assert.equal(r.rows[0].oneHandPoints,null);
 }
});
