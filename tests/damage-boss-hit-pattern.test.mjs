import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseEffectiveHitPattern,estimateBossVariableBloodHits as simulate,
 proposeRepeatingThrustPattern} from '../public/src/damage-boss-hit-pattern.mjs';
test('manual per-hit pattern preserves exact values, including explicit 0 hit buildup',()=>{
 assert.deepEqual(parseEffectiveHitPattern('45, 22.5,0,45'),[45,22.5,0,45]);
 assert.deepEqual(parseEffectiveHitPattern('0.001, 0.002'),[.001,.002]);
});
test('first Blood Loss can cross at a specific hit in a later repeated attack',()=>{
 const g=simulate({bossId:'godrick-stormveil-ng',hitPattern:'45,22.5,22.5,45',attackUses:10});
 assert.equal(g.threshold,318);
 assert.deepEqual(g.pattern,[45,22.5,22.5,45]);
 assert.equal(g.firstProcHit,10);
 assert.equal(g.firstProcAttack,3);
 assert.equal(g.firstProcHitWithinAttack,2);
 assert.equal(g.rows[9].totalBeforeProc,337.5);
 assert.equal(g.rows[9].triggered,true);
 assert.equal(g.gameClientVerified,false);
 assert.match(g.limitation,/NOT modeled/);
 const m=simulate({bossId:'malenia-phase1-ng',hitPattern:'45,22.5,22.5,45',attackUses:10});
 assert.equal(m.threshold,421);
 assert.equal(m.firstProcHit,13);
 assert.equal(m.firstProcAttack,4);
 assert.equal(m.firstProcHitWithinAttack,1);
});
test('subthreshold finite pattern is distinguished from an actual proc, no artificial animation time',()=>{
 const x=simulate({bossId:'malenia-phase1-ng',hitPattern:'0,1',attackUses:1});
 assert.equal(x.firstProcHit,null);
 assert.equal(x.firstProcAttack,null);
 assert.equal(x.rows.length,2);
 assert.equal(x.maxLandedHits,2);
 assert.ok(!Object.hasOwn(x,'frames'));
 assert.ok(!Object.hasOwn(x,'dps'));
 assert.ok(!Object.hasOwn(x,'subsequentProc'));
});
test('community Repeating Thrust status factors are proposal only after actual skill confirmation',()=>{
 assert.throws(()=>proposeRepeatingThrustPattern({confirmedSkill:false,manualEffectiveBaseBuildup:'45'}),RangeError);
 const r=proposeRepeatingThrustPattern({confirmedSkill:true,manualEffectiveBaseBuildup:'45'});
 assert.deepEqual(r.factors,[1,.5,.5,1]);
 assert.deepEqual(r.hitBuildups,[45,22.5,22.5,45]);
 assert.equal(r.hitPattern,'45,22.5,22.5,45');
 assert.equal(r.gameClientVerified,false);
 assert.match(r.warning,/not.*identification/i);
 for(const x of ['','44.1','0','10001','-1','0123','not real'])
  assert.throws(()=>proposeRepeatingThrustPattern({
   confirmedSkill:true,manualEffectiveBaseBuildup:x
  }),RangeError,String(x));
});
test('reject empty, too many, malformed or zero-only hit patterns, unsupported Boss and attack count',()=>{
 for(const x of ['', '45','45,','0,0','0,0,0','-1,45','abc,45','1e3,45',
  '45,22.1111','45,,45','0.001,NaN','10001,1','1,2,3,4,5,6,7,8,9']){
  assert.throws(()=>parseEffectiveHitPattern(x),RangeError,x);
 }
 for(const x of [0,11,1.5,'3',null])
  assert.throws(()=>simulate({bossId:'godrick-stormveil-ng',hitPattern:'45,45',attackUses:x}),RangeError);
 assert.throws(()=>simulate({bossId:'missing',hitPattern:'45,45',attackUses:1}),RangeError);
});
test('HTML wiring keeps sourced weapon reference non-authoritative and all status snapshots manual',()=>{
 const html=readFileSync(new URL('../public/damage-calculator/index.html',import.meta.url),'utf8');
 const js=readFileSync(new URL('../public/src/damage-reference-app.mjs',import.meta.url),'utf8');
 for(const id of ['damage-boss-pattern','damage-boss-pattern-input','damage-boss-pattern-uses',
  'damage-boss-pattern-skill-confirm','damage-boss-pattern-skill',
  'damage-boss-pattern-calculate','damage-boss-pattern-result',
  'damage-boss-pattern-first','damage-boss-pattern-rows','damage-boss-pattern-feedback']){
  assert.equal(html.split('id="'+id+'"').length-1,1,id);
 }
 assert.match(html,/eleven values/);
 assert.match(html,/Some community descriptions disagree on total buildup/);
 assert.match(js,/estimateBossVariableBloodHits/);
 assert.match(js,/proposeRepeatingThrustPattern/);
 assert.match(js,/patternSkillConfirm\.checked/);
 assert.match(js,/patternResult\.hidden=true/);
 assert.match(js,/patternInput\.addEventListener\('input'/);
 assert.match(html,/noindex,follow/);
});
