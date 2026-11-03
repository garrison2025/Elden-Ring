import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {effectiveTwoHandStrength,minStrengthToTwoHand} from '../public/src/requirements.mjs';
import {SEO_PAGE_INTENT} from '../scripts/seo-reviewed-metadata.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const page=read('public/weapon-requirements/index.html');
test('crawlable standard two-handed Strength examples match the original pure engine',()=>{
 assert.match(page,/<h1>Elden Ring Weapon Requirements Calculator<\/h1>/);
 assert.match(page,/id="two-handing-strength-examples"/);
 assert.match(page,/href="\.\.\/assets\/weapon-requirements\.css"/);
 assert.ok(!page.includes('href="../assets/research-tools.css"'));
 assert.ok(SEO_PAGE_INTENT['weapon-requirements'].description.includes('two-handed'));
 for(const [required,raw,effective] of [[24,16,24],[30,20,30],[40,27,40],[50,34,51]]){
  assert.equal(minStrengthToTwoHand(required),raw);
  assert.equal(effectiveTwoHandStrength(raw),effective);
  assert.ok(page.includes('<tr><th scope="row">'+required+'</th><td>'+required+'</td><td>'+raw+'</td><td>'+effective+'</td></tr>'));
 }
 assert.ok(page.includes('bandainamcoent.com/news/elden-ring-introduction-part-2-advanced-stats'));
});
test('independent player-input calculator imports no external weapon-AR datasets',()=>{
 const script=read('public/src/requirements-app.mjs');
 assert.match(script,/compareWeaponRequirements/);
 assert.ok(!script.includes('ar-app.mjs'));
 assert.ok(!script.includes('community-weapon-catalog.json'));
 assert.ok(!script.includes('localStorage'));
});
