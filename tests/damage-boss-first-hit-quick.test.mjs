import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {estimateBossFirstBloodHits as quick}
 from '../public/src/damage-boss-first-hit-quick.mjs';

test('Godrick and Malenia reuse exact NG solo threshold records, no-decay count only',()=>{
 const g=quick({bossId:'godrick-stormveil-ng',effectiveBuildup:'100'});
 const m=quick({bossId:'malenia-phase1-ng',effectiveBuildup:'100'});
 assert.equal(g.threshold,318);
 assert.equal(g.firstProcWithin100Hits,4);
 assert.equal(g.theoreticalNoDecayHits,4);
 assert.equal(m.threshold,421);
 assert.equal(m.firstProcWithin100Hits,5);
 assert.equal(m.theoreticalNoDecayHits,5);
 assert.equal(g.effectiveBuildup,100);
 assert.equal(g.gameClientVerified,false);
 assert.equal(g.firstProcHitModelVerified,false);
 assert.match(g.source,/wiki.gg\/wiki\/Godrick_the_Grafted/);
 assert.match(m.source,/wiki.gg\/wiki\/Malenia/);
 for(const x of [g,m]){
  assert.match(x.mode,/NO_DECAY_CONSTANT_EFFECTIVE_HITS/);
  assert.match(x.caveat,/per-hit skill status multipliers/);
  assert.match(x.caveat,/not automatically known/);
  assert.ok(!Object.hasOwn(x,'enemyDefense'));
  assert.ok(!Object.hasOwn(x,'animationFrames'));
  assert.ok(!Object.hasOwn(x,'damagePerHit'));
  assert.ok(!Object.hasOwn(x,'dps'));
 }
});
test('bounded 100-hit horizon is not confused with mathematical minimum',()=>{
 const g=quick({bossId:'godrick-stormveil-ng',effectiveBuildup:'0.001'});
 assert.equal(g.firstProcWithin100Hits,null);
 assert.equal(g.theoreticalNoDecayHits,318000);
 assert.equal(g.hitLimit,100);
 const another=quick({bossId:'godrick-stormveil-ng',effectiveBuildup:318});
 assert.equal(another.firstProcWithin100Hits,1);
 assert.equal(another.theoreticalNoDecayHits,1);
});
test('invalid values, unsupported boss, and untrusted strings fail without fabricated default buildup',()=>{
 for(const effectiveBuildup of ['', '0','-1','abc','10.1234','Infinity','NaN',null,0,10001]){
  assert.throws(()=>quick({bossId:'godrick-stormveil-ng',effectiveBuildup}),RangeError,
   String(effectiveBuildup));
 }
 for(const bossId of [undefined,null,'other-boss','malenia-phase2-ng','__proto__'])
  assert.throws(()=>quick({bossId,effectiveBuildup:'80'}),RangeError);
});
test('UI source quick estimate is separate from frame/DPS timeline and is opt-in',()=>{
 const html=readFileSync(new URL('../public/damage-calculator/index.html',import.meta.url),'utf8');
 const js=readFileSync(new URL('../public/src/damage-reference-app.mjs',import.meta.url),'utf8');
 const enemy=html.indexOf('id="damage-enemy-settings"');
 const quickStart=html.indexOf('id="damage-boss-hit-buildup"');
 const timeline=html.indexOf('id="damage-first-proc-timeline"');
 assert.ok(enemy>=0&&quickStart>enemy&&timeline>quickStart);
 for(const id of ['damage-boss-hit-buildup','damage-boss-hit-calculate',
  'damage-boss-hit-result','damage-boss-hit-count','damage-boss-hit-limits',
  'damage-boss-hit-feedback','damage-boss-hit-send']){
  assert.equal(html.split('id="'+id+'"').length-1,1,id);
 }
 assert.match(html,/needs <strong>no animation frames<\/strong>/);
 assert.match(html,/effective Blood Loss buildup per actual landed hit/);
 assert.match(html,/noindex,follow/);
 assert.match(js,/estimateBossFirstBloodHits/);
 assert.match(js,/currentBossHitQuick/);
 assert.match(js,/resetBossHitQuick/);
 assert.match(js,/status-type/); // only existing first-proc estimator updated
 assert.match(js,/renderFirstStatus\(\)/);
 assert.match(js,/separate multi-hit damage timeline/);
});
