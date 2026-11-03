/** Real v1.17 four-action source hit damage; independent ratio + MVs.
 * Two *different Chrome* sessions: workflow 41379244818.
 * BOTH physical defense UI 100 and 150 yielded unchanged source rows.
 * Do not assume generic Physical is the effective attack-type defense:
 * independent R1 source shows generic Physical 150, Slash defense 100.
 * This remains a plausible explanation for the unchanged four-action hits,
 * not proof of source website causality for every attack move.
 * This does NOT certify nondefault enemy defense, target semantics,
 * timing frames, DPS or whole-game accuracy.
 * Community katana 1H MVs App 1.16.1:
 * https://github.com/dimitrijejankov/er-stats/blob/main/MotionValues.md
 * 1H R1 1=100, R1 2=101, R2 1=125, Charged R2 1=160.
 */
import {defenseMultiplier} from './damage-reference-model.mjs';
export const V117_FOUR_UCHI_ACTIONS=Object.freeze([
 Object.freeze({name:'1-Handed R1 1',mv:100,site:294,sitePoise:5}),
 Object.freeze({name:'1-Handed R1 2',mv:101,site:298,sitePoise:5}),
 Object.freeze({name:'1-Handed R2 1',mv:125,site:389,sitePoise:10}),
 Object.freeze({name:'1-Handed Charged R2 1',mv:160,site:526,sitePoise:30})
]);
export const V117_FOUR_ACTIONS_SCENE=Object.freeze({
 staff:false,origin:'Wretch',strength:15,dexterity:20,
 weapon:'Uchigatana',upgrade:25,affinity:'Standard',ar:376,
 target:'Default',ng:'NG',physicalDefenseReadouts:Object.freeze([100,150]),
 actualAttackOutputsIdenticalDespiteDefenseChange:true,
 referenceSiteDpsSingle:464,referenceSiteDpsPaired:547,
 sourceWorkflow:41379244818,distinctBrowserSessions:2,
 independentlyProvenSourceDps:false
});
/** Exactly reproduces the four observed *individual* site attack totals.
 * The attack amount is integer-rounded immediately after motion to reproduce
 * reference R1-2 298 (fractional attack 379.76 otherwise rounds damage to 297).
 * Evidence demonstrates matching 4 local observed numbers but DOES NOT
 * uniquely identify the reference site's proprietary rounding sequence.
 */
export function compareV117FourUchiActionHits(){
 const out=V117_FOUR_UCHI_ACTIONS.map(spec=>{
  const attack= Math.round(V117_FOUR_ACTIONS_SCENE.ar*spec.mv/100);
  const damage=Math.round(attack*defenseMultiplier(attack,100));
  return {...spec,intermediateAttack:attack,local:damage,
   status:damage===spec.site?'EXACT_SOURCE_SCENE_NUMERIC_MATCH':'NUMERIC_MISMATCH'};
 });
 if(out.some(x=>x.status!=='EXACT_SOURCE_SCENE_NUMERIC_MATCH'))
  throw Error('Independent katana motion value and stage rounding contradicts public v1.17 real move outputs.');
 return{status:'FOUR_SOURCE_SCENE_ATTACK_HITS_MATCH',
  cases:out,source:V117_FOUR_ACTIONS_SCENE,
  sourceDpsMatch:false,
  targetDefenseInputBehaviorUnresolved:true,
  note:'Four same-input single-hit source outputs numerically reproduced with independently documented 1H Katana MVs and an explicit integer motion-stage step. The site did not change these four numbers when its Physical Defense field changed 100 to 150; do not claim target-dependent or DPS parity.'};
}
