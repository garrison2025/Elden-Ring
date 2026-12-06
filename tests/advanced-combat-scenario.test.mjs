import test from 'node:test';import assert from 'node:assert/strict';
import {simulateTimedStatus,parseTimedStatusHits} from '../public/src/timed-status-scenario.mjs';
import {DIRECT_SKILL_PATTERNS,previewDirectSkill} from '../public/src/direct-skill-preview.mjs';
import {calculateManualDamage,ENEMY_TYPES} from '../public/src/damage-reference-model.mjs';
const base={attack:{physical:300,magic:50,fire:0,lightning:0,holy:0},physicalType:'slash',enemy:Object.fromEntries(ENEMY_TYPES.map(k=>[k,{defense:k==='pierce'?150:100,negation:0}]))};
test('seven real source skill variants, input and missed hit, independent channel defense',()=>{
 assert.equal(DIRECT_SKILL_PATTERNS.length,7);
 const r=previewDirectSkill(base,{id:'sword-dance-great',inputs:2,landed:[true,false,true],baseBuildup:80,confirmed:true,elapsedSeconds:2});
 assert.equal(r.rows.length,3);assert.equal(r.fp,12);assert.equal(r.buildup,140);assert.equal(r.rows[1].damage,0);
 assert.ok(Math.abs(r.damage-calculateManualDamage({...base,motionValue:130}).damagePerHit-calculateManualDamage({...base,motionValue:150}).damagePerHit)<.00001);
 assert.equal(r.dps,r.damage/2);assert.equal(r.gameClientVerified,false);
 const q=previewDirectSkill(base,{id:'impaling-thrust',landed:[true],confirmed:true});assert.equal(q.physicalType,'pierce');assert.equal(q.buildup,null);assert.equal(q.dps,null);assert.equal(q.fp,9);
 assert.throws(()=>previewDirectSkill(base,{id:'impaling-thrust',landed:[true]}),/Confirm/);
 assert.throws(()=>previewDirectSkill(base,{id:'sword-dance-light',inputs:2,landed:[true],confirmed:true}),/Mark every hit/);
});
test('explicit timed decay, threshold progression and no overflow or invented repeat',()=>{
 const hits=parseTimedStatusHits('0, 80\n1, 80\n2, 80\n3, 100\n4, 100\n5, 100');
 const r=simulateTimedStatus({hits,thresholds:[200,250],decayPerSecond:10});
 assert.equal(r.procs,2);assert.equal(r.firstProcTime,2);assert.equal(r.rows[2].after,220);assert.equal(r.rows[3].before,0);assert.equal(r.rows[5].after,280);assert.equal(r.completed,true);assert.equal(r.gameClientVerified,false);
 const delayed=simulateTimedStatus({hits,thresholds:[200],decayPerSecond:100,decayDelay:1});assert.equal(delayed.firstProcTime,2);assert.equal(delayed.rows[3].threshold,null);
 assert.equal(simulateTimedStatus({hits,thresholds:[200],immune:true}).procs,0);
 assert.throws(()=>simulateTimedStatus({hits,thresholds:[200,250],status:'frost'}),/Only Blood Loss/);
 assert.throws(()=>simulateTimedStatus({hits:[{time:2,buildup:80},{time:1,buildup:80}],thresholds:[200]}),/nondecreasing/);
 assert.throws(()=>parseTimedStatusHits('1,NaN'),/time,buildup/);
});
