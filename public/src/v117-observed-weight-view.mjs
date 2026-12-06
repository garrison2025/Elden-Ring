import {getTarnishedV117DirectWeight} from './tarnished-v117-public-weights.mjs';
const weightFlags=new Set(['v117-community-weight-conflict','tarnished-pack-weight-secondary-conflict','stone-sheathed-weight-source-conflict']);
// Explicit session-only reference view; do not alter the original catalog,
// historical flags, or claim that site weight observations certify the game.
export function applyV117ObservedWeightView(catalog){
 if(!catalog||!Array.isArray(catalog.weapons)||catalog.weapons.length!==487||catalog.weapons.some(w=>w.v117Comparator!==true))throw new RangeError('Complete pinned v1.17 reference catalog required.');
 const seen=new Set();let recovered=0,changed=0;
 const weapons=catalog.weapons.map(w=>{
  const e=getTarnishedV117DirectWeight(w.name);
  if(!e||!e.observedTwice||!e.verifiedSingleItem||e.comparatorVersion!=='1.17'||!Number.isFinite(e.weight)||e.weight<0||seen.has(w.name))throw new RangeError('Missing or ambiguous observed weight: '+w.name);
  seen.add(w.name);
  if(w.weight===null)recovered++;else if(w.weight!==e.weight)changed++;
  return {...w,weight:e.weight,flags:(w.flags??[]).filter(x=>!weightFlags.has(x)),v117ObservedWeight:true,v117OriginalWeight:w.weight,v117WeightEvidenceRun:e.evidenceRun};
 });
 return {catalog:{...catalog,weapons},summary:{observed:weapons.length,recovered,changed,gameClientVerified:false}};
}
