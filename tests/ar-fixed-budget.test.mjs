import test from 'node:test';
import assert from 'node:assert/strict';
import {COMPACT_SYNTHETIC_REGULATION} from '../public/data/ar-compact-synthetic.mjs';
import {convertCompactRegulation} from '../public/src/regulation-import.mjs';
import {calculateAr} from '../public/src/weapon-ar.mjs';
import {optimizeFixedBudgetPair} from '../public/src/ar-fixed-budget.mjs';
const profile=convertCompactRegulation(COMPACT_SYNTHETIC_REGULATION,{weaponName:'Fictional Bronze Sword — QA ONLY',gameVersion:'SYNTHETIC',sourceReference:'invented fixture'});
const stats={str:40,dex:40,int:10,fai:10,arc:10};
const opts={origin:'Wretch',first:'str',second:'dex',upgrade:1,twoHanded:false};
test('exact pair optimizer preserves level budget and matches an independent exhaustive oracle',()=>{
 const result=optimizeFixedBudgetPair(profile,stats,opts);
 const oracle=[];
 for(let str=10;str<=70;str++){
  const next={...stats,str,dex:80-str};
  const ar=calculateAr(profile,next,{upgrade:1,twoHanded:false});
  if(!ar.missingRequirements.length)oracle.push(ar.total);
 }
 assert.equal(result.evaluated,61);
 assert.equal(result.rows[0].total,Math.max(...oracle));
 assert.equal(result.eligible,oracle.length);
 assert.ok(result.rows.every(r=>r.stats.str+r.stats.dex===80&&r.stats.int===10&&r.stats.fai===10&&r.stats.arc===10));
 assert.equal(result.gameClientVerified,false);
 assert.equal(stats.str,40);
});
test('origin floors, cap and invalid selections are enforced',()=>{
 for(const bad of [{origin:'Unknown'},{first:'dex'},{first:'vig'},{upgrade:25},{twoHanded:'true'}])
  assert.throws(()=>optimizeFixedBudgetPair(profile,stats,{...opts,...bad}));
 assert.throws(()=>optimizeFixedBudgetPair(profile,{...stats,dex:9},opts),/10–99/);
 const cap=optimizeFixedBudgetPair(profile,{...stats,str:99,dex:99},opts);
 assert.equal(cap.evaluated,1);
 assert.equal(cap.rows[0].moved,0);
});
test('unmet requirements never produce an eligible recommendation',()=>{
 const heavy=convertCompactRegulation(COMPACT_SYNTHETIC_REGULATION,{weaponName:'Fictional Heavy Sword — QA ONLY',gameVersion:'SYNTHETIC',sourceReference:'invented fixture'});
 const result=optimizeFixedBudgetPair(heavy,{str:10,dex:10,int:10,fai:10,arc:10},{...opts,upgrade:0});
 assert.equal(result.eligible,0);assert.deepEqual(result.rows,[]);
});
