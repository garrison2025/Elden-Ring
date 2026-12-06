import {CLASSES,STAT_KEYS} from './core.mjs';
import {calculateAr,validateArProfile,POWER_STATS,effectiveStrength} from './weapon-ar.mjs';

/** Exact two-attribute respec search, with all six other attributes unchanged.
 * The selected origin's minimums are enforced; no game-client parity claim.
 * Each integer split is checked with the existing AR engine, not a heuristic.
 */
export function optimizeFixedBudgetPair(profile,stats,{origin,first,second,upgrade=0,twoHanded=false}={}){
 const cls=CLASSES.find(c=>c.name===origin);
 if(!cls)throw new RangeError('Choose your actual starting class.');
 if(!POWER_STATS.includes(first)||!POWER_STATS.includes(second)||first===second)
  throw new RangeError('Choose two different combat attributes.');
 if(typeof twoHanded!=='boolean'||!Number.isInteger(upgrade)||upgrade<0||upgrade>25)
  throw new RangeError('Choose a legal upgrade and grip.');
 if(!stats||typeof stats!=='object'||Array.isArray(stats))
  throw new RangeError('Enter five combat attributes.');
 const mins=Object.fromEntries(STAT_KEYS.map((key,i)=>[key,cls.stats[i]]));
 for(const key of POWER_STATS)
  if(!Number.isInteger(stats[key])||stats[key]<mins[key]||stats[key]>99)
   throw new RangeError(key.toUpperCase()+' must be '+mins[key]+'–99 for '+origin+'.');
 const p=validateArProfile(profile), affinities=Object.keys(p.affinities);
 if(affinities.length!==1)throw new RangeError('Choose an exact single-affinity weapon.');
 const affinity=affinities[0], opts={affinity,upgrade,twoHanded};
 const baseline=calculateAr(p,stats,opts);
 const budget=stats[first]+stats[second], candidates=[];
 for(let a=Math.max(mins[first],budget-99);a<=Math.min(99,budget-mins[second]);a++){
  const b=budget-a, next={...stats,[first]:a,[second]:b};
  const result=calculateAr(p,next,opts);
  candidates.push({stats:next,total:result.total,gain:result.total-baseline.total,
   missingRequirements:[...result.missingRequirements],moved:Math.abs(a-stats[first])});
 }
 const legal=candidates.filter(c=>!c.missingRequirements.length)
  .sort((a,b)=>b.total-a.total||a.moved-b.moved||a.stats[first]-b.stats[first]);
 return {origin,first,second,budget,baselineTotal:baseline.total,
  baselineMissing:[...baseline.missingRequirements],evaluated:candidates.length,
  eligible:legal.length,rows:legal.slice(0,5),gameClientVerified:false,
  note:'Exact only within the chosen two-stat split, with the other six attributes fixed. Nominal source AR; not a global build or enemy damage optimization.'};
}

export const EXACT_FIVE_LIMIT=1800;
/** Keep total five combat stats unchanged. Wieldability is enforced before searching.
 * Small legal domains are exhaustively enumerated; larger ones use deterministic
 * multi-start coordinate-pair search. Never label a bounded result globally optimal.
 */
export function optimizeFixedBudgetFive(profile,stats,{origin,upgrade=0,twoHanded=false}={}){
 const cls=CLASSES.find(c=>c.name===origin);
 if(!cls)throw new RangeError('Choose your actual starting class.');
 if(typeof twoHanded!=='boolean'||!Number.isInteger(upgrade)||upgrade<0||upgrade>25)
  throw new RangeError('Choose a legal upgrade and grip.');
 const p=validateArProfile(profile), affinities=Object.keys(p.affinities);
 if(affinities.length!==1)throw new RangeError('Choose an exact single-affinity weapon.');
 const originMin=POWER_STATS.map(k=>cls.stats[STAT_KEYS.indexOf(k)]);
 const original=POWER_STATS.map(k=>stats?.[k]);
 if(original.some((v,i)=>!Number.isInteger(v)||v<originMin[i]||v>99))
  throw new RangeError('All five attributes must be legal for '+origin+'.');
 const opts={affinity:affinities[0],upgrade,twoHanded};
 const baseline=calculateAr(p,stats,opts);
 const boosted=p.gripMode==='forced-two-hand'||(twoHanded&&(p.gripMode??'standard')==='standard');
 const lower=POWER_STATS.map((k,i)=>{
  let n=originMin[i];
  while(n<99&&(k==='str'?effectiveStrength(n,boosted):n)<p.requirements[k])n++;
  return n;
 });
 const sum=a=>a.reduce((s,n)=>s+n,0);
 const total=sum(original), base=sum(lower), extra=total-base;
 const asStats=a=>Object.fromEntries(POWER_STATS.map((k,i)=>[k,a[i]]));
 const out=(mode,evaluated,rows)=>({origin,first:null,second:null,budget:total,baselineTotal:baseline.total,
 baselineMissing:[...baseline.missingRequirements],evaluated,eligible:evaluated,rows,mode,gameClientVerified:false});
 if(extra<0)return out('infeasible',0,[]);
 const capacity=lower.map(v=>99-v);
 // Count bounded integer compositions with saturation, not a huge enumeration.
 let counts=Array(extra+1).fill(0);counts[0]=1;
 for(const cap of capacity){
  const next=Array(extra+1).fill(0);
  for(let n=0;n<=extra;n++)for(let k=0;k<=Math.min(n,cap);k++)
   next[n]=Math.min(EXACT_FIVE_LIMIT+1,next[n]+counts[n-k]);
  counts=next;
 }
 const visited=new Map(), top=[];
 const order=(a,b)=>b.total-a.total||a.moved-b.moved||a.key.localeCompare(b.key);
 function evaluate(values){
  const key=values.join(',');
  if(visited.has(key))return visited.get(key);
  const result=calculateAr(p,asStats(values),opts);
  if(result.missingRequirements.length)throw new Error('Internal requirement bound mismatch.');
  const row={key,stats:asStats(values),total:result.total,gain:result.total-baseline.total,
   missingRequirements:[],moved:values.reduce((s,v,i)=>s+Math.abs(v-original[i]),0)/2};
  visited.set(key,row);top.push(row);top.sort(order);if(top.length>5)top.pop();
  return row;
 }
 if(counts[extra]<=EXACT_FIVE_LIMIT){
  function walk(i,left,arr){
   if(i===4){if(left<=capacity[i])evaluate([...arr,lower[i]+left]);return;}
   const remaining=capacity.slice(i+1).reduce((s,n)=>s+n,0);
   for(let k=Math.max(0,left-remaining);k<=Math.min(left,capacity[i]);k++)walk(i+1,left-k,[...arr,lower[i]+k]);
  }
  walk(0,extra,[]);
  return out('exact',visited.size,top);
 }
 // Two deterministic starting allocations: as close as possible to current
 // attributes, and a requirement-only allocation filled in reverse order.
 function seed(preferOriginal){
  const a=[...lower];let left=extra;
  const fill=(i,want)=>{const n=Math.min(left,99-a[i],Math.max(0,want));a[i]+=n;left-=n;};
  if(preferOriginal)for(let i=0;i<5;i++)fill(i,original[i]-a[i]);
  for(let i=4;i>=0;i--)fill(i,left);
  return a;
 }
 for(const initial of [seed(true),seed(false)]){
  let current=initial;let best=evaluate(current);
  for(let sweep=0;sweep<2;sweep++){
   let changed=false;
   for(let i=0;i<5;i++)for(let j=i+1;j<5;j++){
    const pair=current[i]+current[j];let next=best;
    for(let a=Math.max(lower[i],pair-99);a<=Math.min(99,pair-lower[j]);a++){
     const candidate=[...current];candidate[i]=a;candidate[j]=pair-a;
     const row=evaluate(candidate);
     if(order(row,next)<0)next=row;
    }
    if(next.key!==best.key){best=next;current=POWER_STATS.map(k=>best.stats[k]);changed=true;}
   }
   if(!changed)break;
  }
 }
 return out('bounded',visited.size,top);
}
