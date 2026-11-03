/**
 * Portable, entirely local Build Planner draft (not a full game save).
 * One known, bounded v1 JSON schema; reject unknown fields, invalid weapons,
 * impossible class stats, or silent DLC origin switching.
 *
 * Only: original/optional origin, eight attributes, selected community weapon,
 * explicit reference content switches, and an informational target RL.
 * No equipment slots, Smithing shortlist, inventory, A/B baseline, rune cash,
 * AR/damage, account, screenshot, name, or player-save data.
 */
import {CLASSES,buildLevel,requireLevel,validateStats} from './core.mjs';
import {inspectBuildWeapon,parseBuildWeaponId} from './build-weapon-reference.mjs';
export const BUILD_PORTABLE_KIND='BUILD_LAB_CHARACTER_DRAFT';
export const BUILD_PORTABLE_SCOPE='CLASS_STATS_OPTIONAL_WEAPON_TARGET_ONLY';
export const BUILD_PORTABLE_VERSION=1;
export const MAX_BUILD_PORTABLE_JSON_BYTES=8192;
const fail=s=>{throw new RangeError(s)};
const keys=['schemaVersion','kind','scope','origin','stats','weaponId',
 'ownsTarnishedPack','ownsSote','targetLevel'].sort();
function isPlain(value){
 return value!==null&&typeof value==='object'&&!Array.isArray(value)&&
  (Object.getPrototypeOf(value)===Object.prototype||Object.getPrototypeOf(value)===null);
}
const exactKeys=value=>isPlain(value)&&Object.keys(value).length===keys.length&&
 Object.keys(value).every(k=>keys.includes(k));
export function validatePortableBuildDraft(input,weapons=null){
 if(!exactKeys(input))fail('Portable Build has missing or unrecognized fields.');
 if(input.schemaVersion!==BUILD_PORTABLE_VERSION||
  input.kind!==BUILD_PORTABLE_KIND||
  input.scope!==BUILD_PORTABLE_SCOPE)
  fail('Unsupported portable Build version or feature scope.');
 const origin=CLASSES.find(c=>c.name===input.origin);
 if(!origin)fail('Unknown starting class; no substitutions are permitted.');
 if(typeof input.ownsTarnishedPack!=='boolean'||
  typeof input.ownsSote!=='boolean')
  fail('Both independent extra-content settings must be explicit booleans.');
 if(origin.dlc&&!input.ownsTarnishedPack)
  fail('This origin requires explicit Tarnished Pack opt-in.');
 if(!Array.isArray(input.stats)||input.stats.length!==8||
  input.stats.some(x=>!Number.isInteger(x)||x<1||x>99))
  fail('Exactly eight numeric, whole attributes are required.');
 const stats=validateStats(input.stats,origin);
 const target=requireLevel(input.targetLevel);
 if(!Number.isInteger(input.targetLevel))
  fail('The exported target RL must be an integer, not a string.');
 const current=buildLevel(origin,stats);
 if(current>713)fail('A character above level 713 cannot be exported.');
 if(input.weaponId!==null&&typeof input.weaponId!=='string')
  fail('Selected weapon ID must be null or a bounded source ID.');
 if(input.weaponId==='')fail('Empty weapon ID is ambiguous; use null.');
 const weaponId=parseBuildWeaponId(input.weaponId);
 if(weaponId!==null){
  if(!Array.isArray(weapons))
   fail('Local weapon catalog must load before checking this imported weapon.');
  inspectBuildWeapon(weapons,weaponId,stats,{allowSote:input.ownsSote});
 }
 return Object.freeze({
  schemaVersion:BUILD_PORTABLE_VERSION,
  kind:BUILD_PORTABLE_KIND,
  scope:BUILD_PORTABLE_SCOPE,
  origin:origin.name,
  stats:Object.freeze([...stats]),
  weaponId,
  ownsTarnishedPack:input.ownsTarnishedPack,
  ownsSote:input.ownsSote,
  targetLevel:target
 });
}
export function makePortableBuildJson(input,weapons=null){
 const normalized=validatePortableBuildDraft(input,weapons);
 const json=JSON.stringify(normalized,null,2)+'\n';
 if(new TextEncoder().encode(json).byteLength>MAX_BUILD_PORTABLE_JSON_BYTES)
  fail('Portable Build exceeds the safe export file size.');
 return json;
}
export function parsePortableBuildJson(json,weapons=null){
 if(typeof json!=='string'||json.length>MAX_BUILD_PORTABLE_JSON_BYTES||
  new TextEncoder().encode(json).byteLength>MAX_BUILD_PORTABLE_JSON_BYTES)
  fail('Portable Build JSON must be a string of no more than 8 KiB.');
 let candidate;
 try{candidate=JSON.parse(json)}catch{fail('Portable Build is not valid JSON.');}
 return validatePortableBuildDraft(candidate,weapons);
}
