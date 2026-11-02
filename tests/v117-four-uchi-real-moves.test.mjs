import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compareV117FourUchiActionHits,V117_FOUR_ACTIONS_SCENE}
 from '../public/src/v117-four-uchi-real-moves.mjs';
import {defenseMultiplier} from '../public/src/damage-reference-model.mjs';
test('four real katana v1.17 action damage totals matched from real site output (two Chrome sessions)',()=>{
 const proof=compareV117FourUchiActionHits();
 assert.equal(proof.cases.length,4);
 assert.deepEqual(proof.cases.map(x=>x.site),[294,298,389,526]);
 assert.deepEqual(proof.cases.map(x=>x.local),[294,298,389,526]);
 assert.deepEqual(proof.cases.map(x=>x.intermediateAttack),[376,380,470,602]);
 assert.equal(V117_FOUR_ACTIONS_SCENE.sourceWorkflow,41379244818);
 assert.equal(V117_FOUR_ACTIONS_SCENE.distinctBrowserSessions,2);
 assert.equal(proof.sourceDpsMatch,false);
 assert.equal(proof.targetDefenseInputBehaviorUnresolved,true);
});
test('motion-stage integer rounding matters on 101% katana R1-2; no fitted output lookup',()=>{
 const fractional=376*1.01;
 assert.equal(Math.round(fractional*defenseMultiplier(fractional,100)),297);
 assert.equal(Math.round(Math.round(fractional)*defenseMultiplier(Math.round(fractional),100)),298);
});
test('damage UI exposes source vs independently computed four real moves without making DPS parity claim',()=>{
 const html=readFileSync(new URL('../public/damage-calculator/index.html',import.meta.url),'utf8');
 const app=readFileSync(new URL('../public/src/damage-reference-app.mjs',import.meta.url),'utf8');
 assert.match(html,/damage-v117-four-move-real-rows/);
 assert.match(html,/DPS Single \/ Paired values 464 \/ 547 still lack/);
 assert.match(app,/compareV117FourUchiActionHits\(\)/);
});
