/**
 * Small sourced COMMUNITY REFERENCE parameter slice, not independently
 * measured regulation 1.17.3 game-client data and not an enemy database.
 * No default enemy status resistance, animation frames or weapon buildup.
 *
 * https://eldenring.wiki.gg/wiki/Repeating_Thrust
 * https://eldenring.wiki.gg/wiki/Resistance_Correction
 */
export const STATUS_REFERENCE_SOURCES=Object.freeze({
 repeatingThrust:'https://eldenring.wiki.gg/wiki/Repeating_Thrust',
 resistanceCorrection:'https://eldenring.wiki.gg/wiki/Resistance_Correction'
});
const REPEATING_THRUST=Object.freeze({
 id:'repeating-thrust',name:'Repeating Thrust',hitCount:4,damageType:'pierce',
 standardMvs:Object.freeze([99,57,57,115]),
 daggerMvs:Object.freeze([80,57,57,80]),
 statusFactors:Object.freeze([1,.5,.5,1]),
 referenceStatus:'COMMUNITY_REFERENCE_UNVERIFIED_FOR_CURRENT_GAME',
 source:STATUS_REFERENCE_SOURCES.repeatingThrust
});
export const SOURCED_SKILL_PRESETS=Object.freeze([REPEATING_THRUST]);
const BLOOD_CORRECTIONS=Object.freeze({
 '3000':Object.freeze([21,49,91,189,479]),
 '3001':Object.freeze([28,70,168,458,915]),
 '3002':Object.freeze([42,140,430,887,887]),
 '3003':Object.freeze([98,388,845,845,845]),
 '3004':Object.freeze([290,747,747,747,747]),
 '3005':Object.freeze([457,457,457,457,457]),
 '3010':Object.freeze([64,92,134,232,522])
});
export const BLOOD_RESISTANCE_CORRECTIONS=BLOOD_CORRECTIONS;
const fail=s=>{throw new RangeError(s)};
export function getBloodCorrection(id){
 if(typeof id!=='string'||!Object.hasOwn(BLOOD_CORRECTIONS,id))
  fail('Unknown blood resistance correction ID: use a documented target-specific ID');
 return BLOOD_CORRECTIONS[id];
}
/**
 * Source-backed motion/status MULTIPLIERS only. Base status buildup is still a
 * MANUAL input. In-game base status, weapon eligibility and attack frames are
 * NOT validated here; no silent numeric fallback for them.
 */
export function buildRepeatingThrustMove({weaponGroup='standard',baseStatusBuildup}={}){
 if(!['standard','dagger'].includes(weaponGroup))
  fail('Only standard or dagger Repeating Thrust variants are documented');
 if(!Number.isInteger(baseStatusBuildup)||
  baseStatusBuildup<0||baseStatusBuildup>10000)
  fail('Enter a real, nonnegative integer base status buildup (0–10000)');
 const p=REPEATING_THRUST;
 const mvs=weaponGroup==='dagger'?p.daggerMvs:p.standardMvs;
 return{
  label:p.name+(weaponGroup==='dagger'?' · dagger':' · normal'),
  hits:p.hitCount,hitMotionValues:[...mvs],
  hitBuildups:p.statusFactors.map(x=>baseStatusBuildup*x),
  physicalType:p.damageType,
  frames:null,
  source:p.source,sourceStatus:p.referenceStatus,
  caveat:'Community-source per-hit motion/status multipliers only. Base buildup is manually supplied. Frames are intentionally blank. No current-regulation game sample is certified.'
 };
}
