import {V117_SIMPLE_SORCERIES,calculatePinnedV117SimpleSorceryMagic} from './v117-spell-scaling-engine.mjs';
export function compareSimpleSorceryEfficiency(root,inputs,fpBudget){
 if(!Number.isInteger(fpBudget)||fpBudget<0||fpBudget>10000)throw new RangeError('FP budget must be a whole number 0–10000.');
 const rows=[],excluded=[];
 for(const [spell,param] of Object.entries(V117_SIMPLE_SORCERIES)){
  for(const charged of Number.isFinite(param.chargedMagic)?[false,true]:[false]){
   try{
    const r=calculatePinnedV117SimpleSorceryMagic(root,{...inputs,spell,charged});
    if(r.damage===null){excluded.push({spell,charged,reason:r.warning});continue;}
    const casts=Math.floor(fpBudget/param.fp);
    rows.push({spell,charged,damage:r.damage,fp:param.fp,damagePerFp:r.damage/param.fp,
     casts,totalDamage:casts*r.damage,unusedFp:fpBudget-casts*param.fp,referenceMatch:r.referenceCompared?.exactMatch===true});
   }catch(e){excluded.push({spell,charged,reason:String(e.message).slice(0,200)});}
  }
 }
 rows.sort((a,b)=>b.damagePerFp-a.damagePerFp||b.damage-a.damage||a.spell.localeCompare(b.spell));
 return {rows,excluded,fpBudget,gameClientVerified:false,note:'Same catalyst, attributes and target. Damage per FP and whole-cast budget are mathematical previews, not DPS: cast time, extra projectiles, school bonuses, FP reductions, regeneration and actual enemy behavior are excluded.'};
}
