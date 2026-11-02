import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('four engines use exactly Tarnished.dev public v1.17, NOT current game goldens, as numeric comparator',()=>{
 const closure=JSON.parse(readFileSync(new URL('../public/v117-verification-closure.json',import.meta.url),'utf8'));
 const rule=closure.comparatorAcceptancePolicy;
 assert.equal(rule.benchmark,'Tarnished.dev');
 assert.equal(rule.version,'public v1.17');
 assert.equal(rule.soleNumericalPassAuthority,true);
 assert.equal(rule.requireCurrentGameClientGoldens,false);
 assert.deepEqual(rule.statuses,['MATCH','MISMATCH','UNOBSERVABLE','LOCAL_ONLY','OUT_OF_SCOPE']);
 assert.equal(rule.fullFourEngineParityCertified,false);
 assert.equal(closure.finalFourEngineDecision.acceptedModules,0);
 assert.equal(closure.finalFourEngineDecision.limitedScopeModules,4);
 assert.equal(closure.finalFourEngineDecision.currentGameProof.approvedGameClientGoldens,0);
 const doc=readFileSync(new URL('../docs/FOUR_ENGINE_ONE_SHOT_FINAL_DISPOSITION_20261102.md',import.meta.url),'utf8');
 assert.match(doc,/唯一比较对象为 Tarnished.dev/);
 assert.match(doc,/UNOBSERVABLE/);
 const html=readFileSync(new URL('../public/validation-status/index.html',import.meta.url),'utf8');
 assert.match(html,/id="v117-only-benchmark-policy"/);
 assert.match(html,/current game-client 1.17.3 evidence is not an additional numerical gate/);
});
