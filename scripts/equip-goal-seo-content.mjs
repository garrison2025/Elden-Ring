/**
 * Source-free original, crawlable examples for the existing Equip page.
 * Inputs are intentionally HYPOTHETICAL and outputs call the exact client
 * planner, never a manually copied formula or fake real-game gear loadout.
 */
import {planEquipWeightGoals} from '../public/src/equip-weight-goals.mjs';
export const EQUIP_GOAL_EXAMPLES_MARKER='<!-- REVIEWED_EQUIP_WEIGHT_GOAL_EXAMPLES -->';
export const EQUIP_GOAL_EXAMPLES=Object.freeze([
 Object.freeze({weight:'21',max:'70',target:'light'}),
 Object.freeze({weight:'49',max:'70',target:'medium'}),
 Object.freeze({weight:'70',max:'70',target:'rollable'}),
 Object.freeze({weight:'20',max:'50',target:'light'})
]);
export function calculateEquipGoalExamples(){
 return EQUIP_GOAL_EXAMPLES.map(x=>{
  const planned=planEquipWeightGoals(x.weight,x.max);
  const target=planned.goals.find(g=>g.key===x.target);
  if(!target)throw Error('Unknown source-free roll goal example');
  return Object.freeze({...x,result:target,originalTier:planned.currentTier});
 });
}
const n=v=>Number(v).toFixed(1);
export function renderEquipGoalExamples(){
 const rows=calculateEquipGoalExamples().map(x=>{
  const r=x.result;
  return '<tr><th scope="row">'+n(x.weight)+' / '+n(x.max)+'</th>'+
   '<td>'+r.label+'</td>'+
   '<td>'+n(r.weightToRemove)+'</td>'+
   '<td>'+r.targetEquippedWeight.toFixed(3)+'</td>'+
   '<td>'+n(r.capacityIncrease)+'</td>'+
   '<td>'+r.requiredMaximum.toFixed(3)+'</td></tr>';
 }).join('\n');
 return [
 '<section class="equip-goals-examples" id="equip-goal-worked-examples" aria-labelledby="equip-goal-worked-heading">',
 '<h3 id="equip-goal-worked-heading">Four worked light-roll and medium-roll weight targets</h3>',
 '<p>All these are <strong>hypothetical equipment-weight numbers</strong>, not measured armor builds. Each answer is generated using the same strict integer-thousandth arithmetic as the live calculator above. Every change is a multiple of 0.1 equipment-weight units.</p>',
 '<div class="table-wrap equip-goal-examples-scroll" role="region" tabindex="0" aria-label="Four example equipment weight changes">',
 '<table class="datatable equip-goals-example-table"><caption>Equipped weight / maximum → minimum change at the requested roll tier</caption>',
 '<thead><tr><th scope="col">Weight / max</th><th scope="col">Desired tier</th><th scope="col">Remove at least</th><th scope="col">New gear weight</th><th scope="col">Add to max instead</th><th scope="col">Required max</th></tr></thead>',
 '<tbody>'+rows+'</tbody></table></div>',
 '<h3>Why does exactly 30% not count as light roll?</h3>',
 '<p>A load of 21.0 against a maximum of 70.0 equals exactly 30%; the rule is <strong>strictly below</strong> 30%. Removing 0.1 produces 20.9 / 70.0, while keeping the same 21.0 load requires a maximum of at least 70.1 using these 0.1-unit planning steps. This is a numerical goal, not a recommendation to remove a particular item.</p>',
 '<h3>How much weight must I lose to return to medium roll?</h3>',
 '<p>When weight is 49.0 and the maximum is 70.0, the load is exactly 70% and therefore heavy. Remove at least 0.1 to reach 48.9, or obtain a maximum of 70.1 with the current weight. Both alternatives cross the strict 70% boundary.</p>',
 '<h3>Can increasing Endurance replace removing equipment?</h3>',
 '<p>Increasing the <em>actual</em> maximum equipped load can change the roll tier without removing items, but this calculation does not infer which attribute level, talisman, Great Rune or bonus will provide that increased maximum. The separate <a href="#endurance-target-planner">Endurance reference planner</a> estimates an unbuffed Wretch source-website baseline and is not a guarantee of actual current-game tier.</p>',
 '<p class="note">Source and limits: the locally implemented established equipment-load boundaries are below 30% (Light), below 70% (Medium), below 100% (Heavy) and 100%+ (Overloaded). The calculator considers only the entered two numbers. Actual equipment comes in fixed item weights, so a 0.1-step goal may not correspond to any removable piece; no armor database, independently verified active effects or game-file import is assumed.</p>',
 '</section>'
 ].join('\n');
}
export function injectEquipGoalExamples(html){
 if(typeof html!=='string'||html.split(EQUIP_GOAL_EXAMPLES_MARKER).length!==2)
  throw Error('Expected exactly one reviewed Equip goal examples marker.');
 return html.replace(EQUIP_GOAL_EXAMPLES_MARKER,renderEquipGoalExamples());
}
