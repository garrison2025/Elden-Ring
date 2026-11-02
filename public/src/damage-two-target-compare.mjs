import {calculateManualDamage,DAMAGE_TYPES,ENEMY_TYPES} from './damage-reference-model.mjs';

const fail=message=>{throw new RangeError(message)};
const owned=(object,key)=>Object.prototype.hasOwnProperty.call(object,key);
const strictDecimal=(raw,label,min,max,allowNegative=false)=>{
 const syntax=allowNegative?
  /^-?(?:\d+(?:\.\d{1,3})?|\.\d{1,3})$/:
  /^(?:\d+(?:\.\d{1,3})?|\.\d{1,3})$/;
 if((typeof raw!=='string'&&typeof raw!=='number')||
   typeof raw==='string'&&!syntax.test(raw.trim()))
  fail(label+' requires an explicit decimal with at most three places.');
 const n=Number(raw);
 if(!Number.isFinite(n)||n<min||n>max||
    Math.abs(Math.round(n*1000)/1000-n)>1e-9)
  fail(label+' must be between '+min+' and '+max+'.');
 return n;
};

/**
 * Same weapon/attack context against exactly two manually specified target
 * defense+negation profiles. This reuses the current published community
 * formula and does NOT introduce named-enemy facts, invented target stats,
 * game-client parity, animation data or a new DPS calculation model.
 */
export function compareManualDamageTargets(shared,secondEnemy){
 if(!shared||typeof shared!=='object'||Array.isArray(shared)||
    !shared.enemy||typeof shared.enemy!=='object'||Array.isArray(shared.enemy)||
    !secondEnemy||typeof secondEnemy!=='object'||Array.isArray(secondEnemy))
  fail('Two explicit enemy defense and negation profiles are required.');
 for(const [label,enemy] of [['Target A',shared.enemy],['Target B',secondEnemy]]){
  for(const key of ENEMY_TYPES){
   if(!owned(enemy,key)||!enemy[key]||typeof enemy[key]!=='object'||
      Array.isArray(enemy[key])||!owned(enemy[key],'defense')||
      !owned(enemy[key],'negation'))
    fail(label+' requires explicit '+key+' defense and negation.');
   strictDecimal(enemy[key].defense,label+' '+key+' defense',0,100000);
   strictDecimal(enemy[key].negation,label+' '+key+' negation',-100,100,true);
  }
 }
 const a=calculateManualDamage(shared);
 const b=calculateManualDamage({...shared,enemy:secondEnemy});
 if(a.perType.length!==DAMAGE_TYPES.length||b.perType.length!==DAMAGE_TYPES.length)
  fail('Both targets must have five fully evaluated attack channels.');
 const delta=(x,y)=>Math.round((y-x)*1e6)/1e6;
 const perType=DAMAGE_TYPES.map(type=>{
  const ar=a.perType.find(x=>x.type===type);
  const br=b.perType.find(x=>x.type===type);
  if(!ar||!br)fail('Missing calculated damage channel: '+type);
  return {
   type,attackRating:ar.attackRating,defenseType:ar.defenseType,
   targetA:{defense:ar.enemyDefense,negation:ar.enemyNegation,
    afterDefense:ar.afterDefense,afterNegation:ar.afterNegation},
   targetB:{defense:br.enemyDefense,negation:br.enemyNegation,
    afterDefense:br.afterDefense,afterNegation:br.afterNegation},
   deltaBMinusA:delta(ar.afterNegation,br.afterNegation)
  };
 });
 return {
  status:'two-user-entered-targets-community-formula-estimate',
  shared:{physicalType:a.physicalType,motionValue:a.motionValue,
   damageMultiplier:a.damageMultiplier,afterNegationMultiplier:a.afterNegationMultiplier,
   attacksPerSecond:a.attacksPerSecond},
  targetA:{damagePerHit:a.damagePerHit,estimatedDps:a.estimatedDps},
  targetB:{damagePerHit:b.damagePerHit,estimatedDps:b.estimatedDps},
  deltaBMinusA:delta(a.damagePerHit,b.damagePerHit),
  dpsDeltaBMinusA:delta(a.estimatedDps,b.estimatedDps),
  perType,
  gameClientVerified:false,
  targetIdentityVerified:false,
  publicationApproved:false,
  note:'Two manually entered enemy profiles under identical attack stats, grip-independent AR, motion, buffs and declared attack speed. COMMUNITY FORMULA ONLY, not observed Elden Ring enemy damage. Boss Blood Loss thresholds never supply enemy defense or negation. DPS is conditional on the user-entered attacks/second and is not animation-verified. Negative delta means Target B takes less modeled damage.'
 };
}
