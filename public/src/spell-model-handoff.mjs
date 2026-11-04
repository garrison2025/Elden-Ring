/**
 * User-selected sorcery name only; never a website-defined damage, FP,
 * catalyst, enemy, or source-version claim. This allowlist must match the seven
 * actual source-scoped v1.17 coefficient names, tested in CI.
 */
export const SPELL_MODEL_NAMES=Object.freeze([
 'Glintstone Pebble','Great Glintstone Shard','Swift Glintstone Shard',
 'Glintstone Arc','Comet','Magic Glintblade','Night Comet'
]);
const valid=name=>typeof name==='string'&&SPELL_MODEL_NAMES.includes(name);
export function makeSpellModelUrl(name){
 if(!valid(name))throw new RangeError('The spell damage calculator supports only seven exact sorceries.');
 return '../spell-calculator/?spell='+encodeURIComponent(name);
}
export function parseSpellModelHandoff(search){
 const q=new URLSearchParams(search);
 if(!q.has('spell'))return {status:'none',spell:null};
 const values=q.getAll('spell');
 if(values.length!==1||!valid(values[0])||q.toString().length>240)
  return {status:'invalid',spell:null};
 return {status:'supported',spell:values[0]};
}
