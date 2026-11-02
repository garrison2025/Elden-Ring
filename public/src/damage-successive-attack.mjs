/**
 * Community-documented consecutive-attack buffs. User explicitly supplies
 * CURRENT TIER, not counted animation inputs: actual point gain and decay
 * depend on weapon, move, spell, hitbox and elapsed time.
 * Source wiki.gg: https://eldenring.wiki.gg/wiki/Winged_Sword_Insignia
 * https://eldenring.wiki.gg/wiki/Rotten_Winged_Sword_Insignia
 * https://eldenring.wiki.gg/wiki/Millicent%27s_Prosthesis
 * https://eldenring.wiki.gg/wiki/Thorny_Cracked_Tear
 */
export const CONSECUTIVE_ATTACK_TIERS=Object.freeze([
 Object.freeze({id:'winged',name:'Winged Sword Insignia',
  factors:Object.freeze([1,1.03,1.05,1.10]),
  source:'https://eldenring.wiki.gg/wiki/Winged_Sword_Insignia'}),
 Object.freeze({id:'rotten-winged',name:'Rotten Winged Sword Insignia',
  factors:Object.freeze([1,1.06,1.08,1.13]),
  source:'https://eldenring.wiki.gg/wiki/Rotten_Winged_Sword_Insignia'}),
 Object.freeze({id:'millicent',name:"Millicent's Prosthesis",
  factors:Object.freeze([1,1.04,1.06,1.11]),
  source:'https://eldenring.wiki.gg/wiki/Millicent%27s_Prosthesis'}),
 Object.freeze({id:'thorny',name:'Thorny Cracked Tear',
  factors:Object.freeze([1,1.09,1.13,1.20]),
  source:'https://eldenring.wiki.gg/wiki/Thorny_Cracked_Tear'})
]);
export const CONSECUTIVE_TIER_LABELS=Object.freeze([
 'Tier 0 · no confirmed consecutive-hit buff',
 'Tier 1 · first confirmed active tier',
 'Tier 2 · second confirmed active tier',
 'Tier 3 · maximum confirmed active tier'
]);
const INDEX=Object.freeze(Object.fromEntries(CONSECUTIVE_ATTACK_TIERS.map(x=>[x.id,x])));
export function evaluateConsecutiveAttackBonus({
 talismans=[],tier=0,thornyActive=false,
 arIncludesMillicentDexBonus=false
}={}){
 if(!Array.isArray(talismans)||talismans.some(x=>typeof x!=='string')||
  talismans.some(x=>!['winged','rotten-winged','millicent'].includes(x)))
  throw new RangeError('Unsupported consecutive-hit talisman.');
 if(!Number.isInteger(tier)||tier<0||tier>3)
  throw new RangeError('Choose an explicit consecutive-hit tier from 0 to 3.');
 if(typeof thornyActive!=='boolean'||typeof arIncludesMillicentDexBonus!=='boolean')
  throw new TypeError('Consecutive-hit effect activations must be boolean.');
 if(talismans.includes('winged')&&talismans.includes('rotten-winged'))
  throw new RangeError('Winged and Rotten Winged Sword Insignias cannot be equipped together.');
 const active=[],inactive=[],unverified=[];
 const selected=[...talismans,...(thornyActive?['thorny']:[])];
 let multiplier=1;
 for(const id of selected){
  const item=INDEX[id],observed={
   id:item.id,name:item.name,source:item.source,
   rule:'Manual confirmed buff tier; not derived from count of attacks',
   multiplier:item.factors[tier],tier
  };
  if(id==='millicent'&&!arIncludesMillicentDexBonus){
   unverified.push({...observed,reason:
    'Millicent’s Prosthesis always grants +5 Dexterity. Enter a weapon AR already calculated with that bonus, then confirm the checkbox; otherwise an adjusted hit would omit a real AR change.'});
   continue;
  }
  if(tier===0)inactive.push({...observed,
   reason:'Not yet confirmed active; equipment or Flask alone does not grant the successive-hit bonus.'});
  else{multiplier*=observed.multiplier;active.push(observed);}
 }
 return{
  tier,thornyActive,arIncludesMillicentDexBonus,
  multiplier:Math.round(multiplier*1e8)/1e8,
  active,inactive,unverified,
  note:'Tier is supplied by the player. Weapon/move-specific points, stack decay and tear activation time are not modeled, so current tier cannot be inferred from number of attack inputs. Thorny tear only considered when player confirms Flask is active (180-second effect window).'
 };
}
