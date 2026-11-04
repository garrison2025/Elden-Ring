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
 for(const key of ['qar-benchmark-run','qar-benchmark-status','qar-benchmark-rows'])
  assert.equal((html.match(new RegExp('id="'+key+'"','g'))||[]).length,1);
 assert.match(html,/Compare 14 cases to my loaded v1.17 source/);
 assert.match(html,/Sum of floored damage types/);
 assert.match(html,/sum of unrounded damage elements/);
});
test('four historical v1.17 website damage rows refuse universal DPS claims',()=>{
 const html=renderDamageEvidence();
 assert.equal((html.match(/<tr>/g)||[]).length,10,'Two source scenarios of four rows each plus headers');
 for(const v of ['294','298','389','526'])assert.ok(html.includes(v));
 for(const v of ['-31','-40','-47'])assert.ok(html.includes(v));
 assert.match(html,/Slash Defense 150/);
 assert.match(html,/source-website behavior \/ local-model disagreement/);
 assert.match(html,/remain unresolved/);
 assert.match(html,/not proof of any actual-game damage value/i);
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
