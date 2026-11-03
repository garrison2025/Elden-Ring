import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {planUpgradeMaterials} from '../public/src/upgrade-materials.mjs';
import {planWeaponUpgradeBasket} from '../public/src/upgrade-multi-weapon.mjs';
import {singleMissingStonesText,combinedMissingStonesText} from '../public/src/smithing-missing-checklist.mjs';

test('single Regular +0 to +6 lists shortages only, after owned stock',()=>{
 const plan=planUpgradeMaterials('regular',0,6,{'regular-1':5,'regular-2':12});
 const text=singleMissingStonesText(plan);
 assert.equal(plan.totalStones,24);
 assert.equal(plan.totalMissing,7);
 assert.match(text,/Regular \(\+25\).*\+0 → \+6/);
 assert.match(text,/Smithing Stone \[1\]: 7 missing \(12 required − 5 owned\)/);
 assert.ok(!text.includes('Smithing Stone [2]:'));
 assert.match(text,/Total missing: 7 stone/);
 assert.match(text,/Rune fees/);
});
test('Somber final step, and full inventory makes an accurate empty checklist',()=>{
 const plan=planUpgradeMaterials('somber',9,10);
 const text=singleMissingStonesText(plan);
 assert.match(text,/Somber Ancient Dragon Smithing Stone: 1 missing/);
 assert.ok(!text.includes('Somber Smithing Stone [9]:'));
 const owned=planUpgradeMaterials('somber',9,10,{'somber-ancient':1});
 assert.match(singleMissingStonesText(owned),/All required stones are covered/);
 assert.match(singleMissingStonesText(owned),/Total missing: 0 stone/);
 const done=planUpgradeMaterials('regular',25,25);
 assert.match(singleMissingStonesText(done),/Total missing: 0 stone/);
});
test('combined list names weapons but subtracts owned inventory once',()=>{
 const basket=planWeaponUpgradeBasket([
  {name:'Uchigatana',track:'regular',from:0,to:3},
  {name:'Greatsword',track:'regular',from:0,to:6},
  {name:'Sword of Night',track:'somber',from:9,to:10}
 ],{'regular-1':15,'regular-2':1,'somber-ancient':1});
 const text=combinedMissingStonesText(basket);
 assert.equal(basket.totalMissing,20);
 assert.match(text,/Planned weapons: 3/);
 assert.match(text,/Uchigatana · Regular \(\+25\) · \+0 → \+3/);
 assert.match(text,/Sword of Night · Somber \(\+10\)/);
 assert.match(text,/Shared inventory subtracted once/);
 assert.match(text,/Smithing Stone \[1\]: 9 missing \(24 required − 15 owned\)/);
 assert.match(text,/Smithing Stone \[2\]: 11 missing \(12 required − 1 owned\)/);
 assert.ok(!text.includes('Somber Ancient Dragon Smithing Stone:'));
 assert.match(text,/Total missing: 20 stone/);
});
test('reject malformed or inconsistent source results instead of copying misleading text',()=>{
 assert.throws(()=>singleMissingStonesText({}),RangeError);
 assert.throws(()=>combinedMissingStonesText({}),RangeError);
 const source=planUpgradeMaterials('regular',0,1);
 assert.throws(()=>singleMissingStonesText({...source,totalMissing:99}),/disagree/);
 assert.throws(()=>singleMissingStonesText({...source,allMaterials:[
  {...source.allMaterials[0],missing:99},...source.allMaterials.slice(1)
 ]}),/quantities/);
 const mixed=planWeaponUpgradeBasket([{name:'Test',track:'somber',from:9,to:10}]);
 assert.throws(()=>combinedMissingStonesText({...mixed,weaponCount:0}),/Invalid combined/);
});
test('both checklist controls are on original reviewed page and linked to the app',()=>{
 const html=readFileSync(new URL('../public/weapon-upgrade-calculator/index.html',import.meta.url),'utf8');
 const js=readFileSync(new URL('../public/src/upgrade-materials-app.mjs',import.meta.url),'utf8');
 const css=readFileSync(new URL('../public/assets/style.css',import.meta.url),'utf8');
 const seo=readFileSync(new URL('../scripts/seo-reviewed-metadata.mjs',import.meta.url),'utf8');
 for(const id of ['upgrade-copy-missing','multi-copy-missing','upgrade-missing-preview',
 'multi-missing-preview','upgrade-copy-feedback','multi-copy-feedback',
 'upgrade-missing-details','multi-missing-details']){
  assert.equal(html.split('id="'+id+'"').length-1,1,id);
  assert.ok(js.includes("'"+id+"'"),id+' script wiring');
 }
 assert.ok(css.includes('.smithing-missing-copy'));
 assert.ok(seo.includes('copy missing-only stone checklists'));
 assert.ok(html.includes('id="smithing-missing-guide"'));
 assert.ok(js.includes('navigator.clipboard.writeText'));
});
