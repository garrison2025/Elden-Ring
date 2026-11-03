/**
 * Combined offline, user-controlled Build character + equipment DRAFT backup.
 * Both parts are already independently implemented; this module only binds
 * their explicit schemas and checks combined source-content gates.
 *
 * No game save, subscription, third-party calls, certified equipment effects,
 * active Rune/Physick state, Smithing shortlist, A/B or character's real runes.
 */
import {validatePortableBuildDraft} from './build-portable-json.mjs';
import {validateBuildLoadout,evaluateBuildLoadout} from './build-loadout.mjs';
export const BUILD_BUNDLE_KIND='BUILD_LAB_CHARACTER_AND_EQUIPMENT_DRAFT';
export const BUILD_BUNDLE_SCOPE='CHARACTER_STATS_AND_EXPLICIT_EQUIPMENT_SLOTS_ONLY';
export const BUILD_BUNDLE_VERSION=1;
export const MAX_BUILD_BUNDLE_JSON_BYTES=20000;
const fail=message=>{throw new RangeError(message)};
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&
 (Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null);
function exactKeys(x,keys,label){
 if(!plain(x)||Object.keys(x).length!==keys.length||
  Object.keys(x).some(key=>!keys.includes(key)))
  fail(label+' has missing or unexpected fields.');
}
const rootKeys=['schemaVersion','kind','scope','character','equipment'];
const equipmentKeys=['schemaVersion','weaponSlots','armorSlots','talismans',
 'spells','crystalTears','greatRune','maxEquipLoad'];
const weaponSlotKeys=['id','manualWeight'];
const armorSlotKeys=['name','weight','weightSource'];
export function validateCombinedBuildBundle(bundle,weapons){
 exactKeys(bundle,rootKeys,'Combined Build');
 if(bundle.schemaVersion!==BUILD_BUNDLE_VERSION||
  bundle.kind!==BUILD_BUNDLE_KIND||bundle.scope!==BUILD_BUNDLE_SCOPE)
  fail('Unsupported combined Build backup version or scope.');
 if(!Array.isArray(weapons)||!weapons.length)
  fail('The locally bundled weapon catalog must be ready before importing a combined Build.');
 // Character's exact schema, origin, all eight stats, DLC gates and selected
 // weapon ID are checked by the existing independent portable draft validator.
 const character=validatePortableBuildDraft(bundle.character,weapons);
 const raw=bundle.equipment;
 exactKeys(raw,equipmentKeys,'Combined equipment');
 if(!Array.isArray(raw.weaponSlots)||!Array.isArray(raw.armorSlots))
  fail('Combined equipment slot lists are required.');
 for(const slot of raw.weaponSlots)exactKeys(slot,weaponSlotKeys,'Weapon slot');
 for(const slot of raw.armorSlots)exactKeys(slot,armorSlotKeys,'Armor slot');
 const equipment=validateBuildLoadout(raw);
 // Unlike a shape-only JSON import, ALL equipped weapon IDs must exist and
 // their expansion gates must match the character. Missing or user-entered
 // weights remain PARTIAL rather than becoming made-up verified game values.
 const evaluated=evaluateBuildLoadout(equipment,{weapons},{
  allowSote:character.ownsSote,
  allowTarnishedPack:character.ownsTarnishedPack,
  armorReference:null
 });
 return Object.freeze({
  schemaVersion:BUILD_BUNDLE_VERSION,
  kind:BUILD_BUNDLE_KIND,
  scope:BUILD_BUNDLE_SCOPE,
  character,
  equipment:structuredClone(evaluated.state)
 });
}
export function encodeCombinedBuildBundle(bundle,weapons){
 const validated=validateCombinedBuildBundle(bundle,weapons);
 const json=JSON.stringify(validated,null,2)+'\n';
 if(new TextEncoder().encode(json).byteLength>MAX_BUILD_BUNDLE_JSON_BYTES)
  fail('Combined Build backup exceeds the maximum 20 KiB file size.');
 return json;
}
export function decodeCombinedBuildBundle(json,weapons){
 if(typeof json!=='string'||json.length>MAX_BUILD_BUNDLE_JSON_BYTES||
  new TextEncoder().encode(json).byteLength>MAX_BUILD_BUNDLE_JSON_BYTES)
  fail('Combined Build backup must be JSON no larger than 20 KiB.');
 let data;
 try{data=JSON.parse(json)}catch{fail('Selected combined Build file is not valid JSON.');}
 return validateCombinedBuildBundle(data,weapons);
}
