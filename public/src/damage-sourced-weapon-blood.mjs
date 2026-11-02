/**
 * Tiny, explicitly source-attributed weapon innate Blood Loss reference slice.
 *
 * NOT an upgraded/current-regulation weapon parameter data set.
 * These are the wiki's per-weapon published passive-effect BASE values only,
 * not automatically the effective buildup of a user's actual attack.
 * Weapon AR and +0 attack values are unrelated to Blood Loss buildup.
 */
export const SOURCED_WEAPON_BASE_BLOOD=Object.freeze([
 Object.freeze({
  id:'uchigatana-base-blood',name:'Uchigatana',category:'Katana',
  baseBloodBuildup:45,source:'https://eldenring.wiki.gg/wiki/Uchigatana',
  evidence:'INDIVIDUAL_COMMUNITY_WEAPON_PAGE__PASSIVE_BLOOD_BASE'
 }),
 Object.freeze({
  id:'morning-star-base-blood',name:'Morning Star',category:'Hammer',
  baseBloodBuildup:50,source:'https://eldenring.wiki.gg/wiki/Morning_Star',
  evidence:'INDIVIDUAL_COMMUNITY_WEAPON_PAGE__PASSIVE_BLOOD_BASE'
 }),
 Object.freeze({
  id:'flamberge-base-blood',name:'Flamberge',category:'Greatsword',
  baseBloodBuildup:55,source:'https://eldenring.wiki.gg/wiki/Flamberge',
  evidence:'INDIVIDUAL_COMMUNITY_WEAPON_PAGE__PASSIVE_BLOOD_BASE'
 })
]);
const byId=new Map(SOURCED_WEAPON_BASE_BLOOD.map(x=>[x.id,x]));
const byName=new Map(SOURCED_WEAPON_BASE_BLOOD.map(x=>[x.name,x]));
const fail=m=>{throw new RangeError(m);};
export function resolveSourcedWeaponBaseBlood(id){
 if(typeof id!=='string'||!byId.has(id))
  fail('Unsupported sourced weapon Blood Loss reference.');
 const r=byId.get(id);
 return Object.freeze({
  ...r,baseBloodBuildup:r.baseBloodBuildup,gameClientVerified:false,
  effectiveBuildupVerified:false,
  eligibleForAutomaticEffectiveHitImport:false,
  note:'This individual community weapon page reports an innate base Blood Loss passive. It is NOT certified as the effective Blood Loss per landed hit for an upgraded, infused, Arcane-scaled or skill-specific build. Confirm the exact effective amount for the actual attack before using a hit count estimate.'
 });
}
/** Non-authoritative hint from UNTRUSTED AR link context. Returns an ID only.
 * Never auto-fills user-hit values or certifies source/game-version parity. */
export function suggestSourcedWeaponBaseBlood(weaponName){
 if(typeof weaponName!=='string'||weaponName.length>120)return null;
 return byName.get(weaponName)?.id??null;
}
