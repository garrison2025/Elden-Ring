import test from 'node:test';
import assert from 'node:assert/strict';
import {COMPACT_SYNTHETIC_REGULATION} from '../public/data/ar-compact-synthetic.mjs';
import {convertCompactRegulation} from '../public/src/regulation-import.mjs';
import {calculateAr,POWER_STATS} from '../public/src/weapon-ar.mjs';
import {optimizeFixedBudgetFive} from '../public/src/ar-fixed-budget.mjs';
const profile=convertCompactRegulation(COMPACT_SYNTHETIC_REGULATION,{weaponName:'Fictional Bronze Sword — QA ONLY',gameVersion:'SYNTHETIC',sourceReference:'invented fixture'});
const opts={origin:'Wretch',upgrade:0,twoHanded:false};
test('small five-stat exact search equals independent brute-force oracle',()=>{
 const stats={str:12,dex:12,int:10,fai:10,arc:10};
 const result=optimizeFixedBudgetFive(profile,stats,opts),totals=[];
 for(let a=0;a<=4;a++)for(let b=0;b<=4-a;b++)for(let c=0;c<=4-a-b;c++)for(let d=0;d<=4-a-b-c;d++){
  const s={str:10+a,dex:10+b,int:10+c,fai:10+d,arc:14-a-b-c-d};
  totals.push(calculateAr(profile,s,{upgrade:0}).total);
 }
 assert.equal(result.mode,'exact');assert.equal(result.evaluated,70);
 assert.equal(result.rows[0].total,Math.max(...totals));
});
test('bounded mode preserves total, requirements and baseline without claiming exhaustive search',()=>{
 const stats={str:40,dex:40,int:10,fai:10,arc:10};
 const result=optimizeFixedBudgetFive(profile,stats,opts);
 assert.equal(result.mode,'bounded');assert.equal(result.gameClientVerified,false);
 assert.ok(result.rows[0].total>=result.baselineTotal);
 assert.ok(result.evaluated<4000);
 assert.ok(result.rows.every(r=>POWER_STATS.reduce((s,k)=>s+r.stats[k],0)===110&&POWER_STATS.every(k=>r.stats[k]>=10&&r.stats[k]<=99)&&!r.missingRequirements.length));
});
test('impossible requirements are reported without invented recommendations',()=>{
 const p=convertCompactRegulation(COMPACT_SYNTHETIC_REGULATION,{weaponName:'Fictional Heavy Sword — QA ONLY',gameVersion:'SYNTHETIC',sourceReference:'invented fixture'});
 const result=optimizeFixedBudgetFive(p,{str:10,dex:10,int:10,fai:10,arc:10},opts);
 assert.equal(result.mode,'infeasible');assert.deepEqual(result.rows,[]);
});
