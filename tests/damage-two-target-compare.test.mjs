import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compareManualDamageTargets} from '../public/src/damage-two-target-compare.mjs';
import {calculateManualDamage,DAMAGE_TYPES,ENEMY_TYPES}
 from '../public/src/damage-reference-model.mjs';
const target=(defense='100',negation='0')=>Object.fromEntries(
 ENEMY_TYPES.map(type=>[type,{defense,negation}]));
const source=()=>({
 attack:{physical:'500',magic:'0',fire:'0',lightning:'0',holy:'0'},
 physicalType:'physical',enemy:target(),motionValue:'100',damageMultiplier:'1',
 afterNegationMultiplier:'1',attacksPerSecond:'1'
});
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,
 'Expected '+b+'; received '+a);

test('identical explicit A and B targets yield the same manual model, zero delta across five channels',()=>{
 const shared=source();
 const result=compareManualDamageTargets(shared,target());
 const independently=calculateManualDamage(shared);
 assert.equal(result.status,'two-user-entered-targets-community-formula-estimate');
 near(result.targetA.damagePerHit,independently.damagePerHit);
 near(result.targetB.damagePerHit,independently.damagePerHit);
 assert.equal(result.deltaBMinusA,0);
 assert.equal(result.dpsDeltaBMinusA,0);
 assert.equal(result.perType.length,5);
 assert.deepEqual(result.perType.map(x=>x.type),DAMAGE_TYPES);
 assert.equal(result.gameClientVerified,false);
 assert.equal(result.targetIdentityVerified,false);
 assert.equal(result.publicationApproved,false);
 assert.match(result.note,/Boss Blood Loss thresholds never supply enemy defense/);
});
test('changing only B physical negation affects modeled hit and DPS without altering attack setup',()=>{
 const shared=source(),B=target();
 B.physical.negation='20';
 const result=compareManualDamageTargets(shared,B);
 const separateA=calculateManualDamage(shared);
 const separateB=calculateManualDamage({...shared,enemy:B});
 near(result.targetA.damagePerHit,separateA.damagePerHit);
 near(result.targetB.damagePerHit,separateB.damagePerHit);
 near(result.targetB.damagePerHit,Math.round(separateA.damagePerHit*.8*1e6)/1e6);
 near(result.deltaBMinusA,separateB.damagePerHit-separateA.damagePerHit);
 assert.equal(result.perType[0].targetB.negation,20);
 assert.equal(result.perType[0].targetA.negation,0);
 assert.equal(result.perType[0].attackRating,500);
 assert.equal(shared.enemy.physical.negation,'0','Original A is never modified');
});
test('five split damage types and physical strike/slash/pierce defense selection stay distinct',()=>{
 const shared=source();
 shared.attack={physical:'250',magic:'250',fire:'0',lightning:'0',holy:'0'};
 shared.physicalType='strike';shared.attacksPerSecond='2.5';
 shared.enemy.strike={defense:'0',negation:'0'};
 shared.enemy.magic={defense:'10000',negation:'0'};
 const b=target();
 b.strike={defense:'0',negation:'10'};
 b.magic={defense:'0',negation:'0'};
 const result=compareManualDamageTargets(shared,b);
 assert.equal(result.perType[0].defenseType,'strike');
 assert.equal(result.perType[1].defenseType,'magic');
 assert.ok(result.perType[0].deltaBMinusA<0);
 assert.ok(result.perType[1].deltaBMinusA>0);
 near(result.dpsDeltaBMinusA,result.deltaBMinusA*2.5);
 assert.match(result.note,/not animation-verified/);
});
test('full 8-channel B inputs required even if only physical AR nonzero',()=>{
 const shared=source();
 const incomplete=target();delete incomplete.holy;
 assert.throws(()=>compareManualDamageTargets(shared,incomplete),
  /Target B requires explicit holy defense and negation/);
 const missing=target();delete missing.slash.negation;
 assert.throws(()=>compareManualDamageTargets(shared,missing),
  /Target B requires explicit slash defense and negation/);
 const empty=target();empty.fire.defense='';
 assert.throws(()=>compareManualDamageTargets(shared,empty),RangeError);
 const malformed=target();malformed.magic.negation='130';
 assert.throws(()=>compareManualDamageTargets(shared,malformed),RangeError);
 const invalid=target();invalid.pierce.defense='1e3';
 assert.throws(()=>compareManualDamageTargets(shared,invalid),RangeError);
 assert.throws(()=>compareManualDamageTargets(shared,null),RangeError);
 assert.throws(()=>compareManualDamageTargets(shared,[]),RangeError);
 assert.throws(()=>compareManualDamageTargets({...shared,enemy:[]},target()),RangeError);
});
test('not artificially dependent on named Boss thresholds, special talismans or unofficial damage presets',()=>{
 const a=source(),b=target('0','-20');
 const r=compareManualDamageTargets(a,b);
 const independentB=calculateManualDamage({...a,enemy:b});
 near(r.targetB.damagePerHit,independentB.damagePerHit);
 assert.ok(r.deltaBMinusA>0);
 assert.equal(r.shared.attacksPerSecond,1);
 assert.equal(r.shared.motionValue,100);
});
test('standalone UI uses explicit B inputs, invalidates results, preserves existing page noindex',()=>{
 const html=readFileSync(new URL('../public/damage-calculator/index.html',import.meta.url),'utf8');
 const app=readFileSync(new URL('../public/src/damage-reference-app.mjs',import.meta.url),'utf8');
 const css=readFileSync(new URL('../public/assets/damage-reference.css',import.meta.url),'utf8');
 assert.match(html,/id="damage-two-target-compare"/);
 assert.match(html,/id="damage-target-b-fields"/);
 assert.match(html,/id="damage-target-copy"/);
 assert.match(html,/id="damage-target-run"/);
 assert.match(html,/id="damage-target-results" hidden/);
 assert.match(html,/same attack change against/i);
 assert.match(html,/noindex,follow/);
 assert.match(app,/compareManualDamageTargets\(config\(\),secondEnemy\(\)\)/);
 assert.match(app,/secondEnemyBody\.addEventListener\('input',invalidateTargetComparison\)/);
 assert.match(app,/function render\(\)\{\s*invalidateTargetComparison\(\)/);
 assert.match(app,/make\(i===0\?'th':'td',tr\)/);
 assert.match(app,/cell\.textContent=value/);
 const compareSourceOnly=app.slice(app.indexOf("const secondEnemy=()=>"),app.indexOf("const specialGroup="));
 assert.doesNotMatch(compareSourceOnly,/resolveBossBleedReference|Boss.*defense preset/);
 assert.match(css,/damage-target-compare-grid/);
 assert.match(css,/damage-target-output-wrap/);
 assert.match(css,/@media\(max-width:520px\)/);
});
