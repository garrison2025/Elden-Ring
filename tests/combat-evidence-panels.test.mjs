import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderWeaponArEvidence,renderDamageEvidence,injectCombatEvidence}
 from '../scripts/combat-evidence-panels.mjs';
const read=slug=>readFileSync(new URL('../public/'+slug+'/index.html',import.meta.url),'utf8');
test('the 14 externally published 1.17.3 AR facts are inspectable, source-linked and not game-certified',()=>{
 const html=renderWeaponArEvidence();
 assert.equal((html.match(/<tr>/g)||[]).length,16);
 assert.equal((html.match(/<tbody id="qar-benchmark-rows"><\/tbody>/g)||[]).length,1);
 assert.match(html,/Royal Greatsword/);assert.match(html,/Rellana.s Twin Blades/);
 assert.match(html,/25827938/);assert.match(html,/Regulation 1.17.3/);
 assert.match(html,/verified in-game Regulation 1.17.3 screenshot goldens: <strong>0<\/strong>/);
 assert.match(html,/almanauts.com\/eldenring\/weapons/);
});
test('four historical v1.17 website damage rows refuse universal DPS claims',()=>{
 const html=renderDamageEvidence();
 assert.equal((html.match(/<tr>/g)||[]).length,5);
 for(const v of ['294','298','389','526'])assert.ok(html.includes(v));
 assert.match(html,/remain unresolved/);assert.match(html,/not.*current game accuracy/i);
});
test('injection includes one scoped stylesheet and refuses repeated metadata',()=>{
 for(const slug of ['weapon-ar-calculator','damage-calculator']){
  const html=injectCombatEvidence(read(slug),slug);
  assert.equal((html.match(/assets\/combat-evidence\.css/g)||[]).length,1);
  assert.equal((html.match(/id="combat-reference-coverage"/g)||[]).length,1);
  assert.throws(()=>injectCombatEvidence(html,slug),/previous injection/);
 }
 assert.throws(()=>injectCombatEvidence(read('damage-calculator'),'other'),/Unapproved/);
});
