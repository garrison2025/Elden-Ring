import {CLASSES,STAT_KEYS} from './core.mjs';
import {calculateAr,validateArProfile,POWER_STATS} from './weapon-ar.mjs';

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
