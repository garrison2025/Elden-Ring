import {defenseMultiplier} from './damage-reference-model.mjs';
// Individual source facts only; no claim of current-patch game-client parity.
// Separate channel scaling inputs avoid assuming all catalysts use identical
// scaling for physical and magical spell damage.
export const PROJECTILE_SORCERIES=Object.freeze([
 {name:'Carian Slicer',int:14,fp:4,channel:'magic',projectiles:1,normal:180,source:'Carian_Slicer'},
 {name:'Carian Greatsword',int:24,fp:12,channel:'magic',projectiles:1,normal:268,source:'Carian_Greatsword'},
 {name:'Rock Sling',int:18,fp:18,channel:'physical',projectiles:3,normal:102,source:'Rock_Sling'},
 {name:"Loretta's Greatbow",int:26,fp:24,channel:'magic',projectiles:1,normal:270,charged:330,source:"Loretta%27s_Greatbow"},
 {name:"Loretta's Mastery",int:46,fp:39,channel:'magic',projectiles:4,normal:108,charged:127,source:"Loretta%27s_Mastery"}
].map(Object.freeze));
const fail=s=>{throw new RangeError(s)};
const whole=(n,lo,hi,label)=>{if(!Number.isInteger(n)||n<lo||n>hi)fail(label+' must be an integer '+lo+'–'+hi);return n;};
const decimal=(n,lo,hi,label)=>{if(typeof n!=='number'||!Number.isFinite(n)||n<lo||n>hi||Math.abs(n*1000-Math.round(n*1000))>1e-7)fail('Invalid '+label);return n;};
const round=x=>Math.round(x*1000000)/1000000;
export function compareProjectileSorceries({intelligence,magicScaling,physicalScaling,magicDefense,magicNegation,physicalDefense,physicalNegation,rockHits,masteryHits,fpBudget}={}){
 whole(intelligence,1,99,'Intelligence');whole(fpBudget,0,10000,'FP budget');
 const inputs={magic:{scaling:decimal(magicScaling,0,10000,'magic scaling'),defense:decimal(magicDefense,0,100000,'magic defense'),negation:decimal(magicNegation,-100,100,'magic negation')},physical:{scaling:decimal(physicalScaling,0,10000,'physical scaling'),defense:decimal(physicalDefense,0,100000,'physical defense'),negation:decimal(physicalNegation,-100,100,'physical negation')}};
 whole(rockHits,0,3,'Rock Sling landed rocks');whole(masteryHits,0,4,'Mastery landed arrows');
 const rows=[],excluded=[];
 for(const s of PROJECTILE_SORCERIES){
  if(intelligence<s.int){excluded.push(s.name+' (INT '+s.int+')');continue;}
  const v=inputs[s.channel];if(v.scaling<=0){excluded.push(s.name+' (no '+s.channel+' scaling entered)');continue;}
  const hits=s.name==='Rock Sling'?rockHits:s.name==="Loretta's Mastery"?masteryHits:1;
  for(const charged of Number.isFinite(s.charged)?[false,true]:[false]){
   const coefficient=charged?s.charged:s.normal;
   const raw=v.scaling*coefficient/100;
   const perHit=round(raw*defenseMultiplier(raw,v.defense)*(1-v.negation/100));
   const damage=round(perHit*hits),casts=Math.floor(fpBudget/s.fp);
   rows.push({name:s.name,charged,channel:s.channel,hits,projectiles:s.projectiles,coefficient,perHit,damage,fp:s.fp,damagePerFp:round(damage/s.fp),casts,totalDamage:round(damage*casts),unusedFp:fpBudget-casts*s.fp,source:'https://eldenring.wiki.gg/wiki/'+s.source});
  }
 }
 return {rows,excluded,fpBudget,gameClientVerified:false,note:'Explicit effective scaling per channel, PvE ground-cast coefficient and separate defense per landed hit. Base FP costs only. No catalyst passives, buffs, AoE, cast time, status, spell availability or game rounding inferred.'};
}
// Exact finite FP-only integer optimization for selected, already-modeled modes.
// The objective excludes time, memorization, cooldowns and actual target behavior.
export function optimizeProjectileFp(rows,budget){
 whole(budget,0,10000,'FP budget');
 if(!Array.isArray(rows)||rows.length>7||rows.some(r=>!Number.isInteger(r.fp)||r.fp<=0||r.fp>10000||typeof r.damage!=='number'||!Number.isFinite(r.damage)||r.damage<0||r.damage>Math.floor(Number.MAX_SAFE_INTEGER/1e6/Math.max(1,budget))))fail('Invalid modeled modes.');
 const best=new Float64Array(budget+1),used=new Uint32Array(budget+1),prev=new Int32Array(budget+1).fill(-1);
 for(let n=1;n<=budget;n++){
  best[n]=best[n-1];used[n]=used[n-1];
  for(let i=0;i<rows.length;i++){
   const r=rows[i];if(r.fp>n||r.damage===0)continue;
   const score=best[n-r.fp]+Math.round(r.damage*1e6),cost=used[n-r.fp]+r.fp;
   if(score>best[n]||(score===best[n]&&cost<used[n])){best[n]=score;used[n]=cost;prev[n]=i;}
  }
 }
 const counts=Array(rows.length).fill(0);
 for(let n=budget;n>0;){const i=prev[n];if(i<0)n--;else{counts[i]++;n-=rows[i].fp;}}
 return {damage:best[budget]/1e6,usedFp:used[budget],unusedFp:budget-used[budget],counts:rows.map((r,i)=>({name:r.name,charged:r.charged,casts:counts[i]})).filter(r=>r.casts),gameClientVerified:false};
}
