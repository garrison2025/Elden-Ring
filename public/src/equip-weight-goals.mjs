/**
 * Actionable roll targets from the existing Equip Load thresholds.
 * Entirely local arithmetic. A plan is NOT proof of item weights or real
 * gameplay: inputs still come from the player or a labeled Build draft.
 *
 * Compare integer thousandths to keep strict 30% / 70% / 100% exact.
 * All suggested changes use 0.1 weight-unit increments (a planning
 * granularity, not a claim of minimum removable item weights).
 */
import {loadTier} from './core.mjs';

export const EQUIP_GOAL_STEP_UNITS=100; // one tenth in 1/1000 units
export const EQUIP_GOAL_INPUT_MAX=100000;
export const EQUIP_TARGETS=Object.freeze([
 Object.freeze({key:'light',label:'Light roll',numerator:3,denominator:10}),
 Object.freeze({key:'medium',label:'Medium roll or lighter',numerator:7,denominator:10}),
 Object.freeze({key:'rollable',label:'Able to roll (<100%)',numerator:10,denominator:10})
]);
const fail=message=>{throw new RangeError(message)};
function parseThousandths(raw,label,positive=false){
 if(typeof raw!=='string'&&typeof raw!=='number')
  fail(label+' must be entered explicitly.');
 const s=String(raw).trim();
 if(!/^(?:\d+)(?:\.\d{1,3})?$/.test(s))
  fail(label+' must be a decimal with at most three fractional digits.');
 const n=Number(s);
 if(!Number.isFinite(n)||n<0||n>EQUIP_GOAL_INPUT_MAX||(positive&&n===0))
  fail(label+' is outside the supported range.');
 return Math.round(n*1000);
}
const units=n=>Number((n/1000).toFixed(3));
export function planEquipWeightGoals(rawWeight,rawMaximum){
 const w=parseThousandths(rawWeight,'Equipped weight');
 const max=parseThousandths(rawMaximum,'Maximum equip load',true);
 const existing=loadTier(units(w),units(max));
 const goals=EQUIP_TARGETS.map(goal=>{
  // Cross multiplication avoids rounding at equality (e.g. 21/70 = 30%).
  const wProduct=w*goal.denominator;
  const capProduct=max*goal.numerator;
  const within=wProduct<capProduct;
  const removeSteps=within?0:
   Math.floor((wProduct-capProduct)/(EQUIP_GOAL_STEP_UNITS*goal.denominator))+1;
  const removalUnits=removeSteps*EQUIP_GOAL_STEP_UNITS;
  const targetWeightUnits=w-removalUnits;
  if(targetWeightUnits<0)
   fail('Cannot calculate a non-negative equipped-weight target.');
  const gainSteps=within?0:
   Math.floor((wProduct-capProduct)/(EQUIP_GOAL_STEP_UNITS*goal.numerator))+1;
  const newCapacityUnits=max+gainSteps*EQUIP_GOAL_STEP_UNITS;
  const withinCapacity=newCapacityUnits<=EQUIP_GOAL_INPUT_MAX*1000;
  const result=Object.freeze({
   key:goal.key,label:goal.label,limitPercent:goal.numerator*10,
   alreadyMeetsGoal:within,
   weightToRemove:units(removalUnits),
   targetEquippedWeight:units(targetWeightUnits),
   // Null is a meaningful no-match in this calculator's supported range.
   capacityIncrease:withinCapacity?units(gainSteps*EQUIP_GOAL_STEP_UNITS):null,
   requiredMaximum:withinCapacity?units(newCapacityUnits):null
  });
  if(targetWeightUnits*goal.denominator>=capProduct)
   fail('Strict roll threshold failed after rounding weight target.');
  if(withinCapacity&&wProduct>=newCapacityUnits*goal.numerator)
   fail('Strict roll threshold failed after rounding max-load target.');
  if(removeSteps>0&&(targetWeightUnits+EQUIP_GOAL_STEP_UNITS)*goal.denominator<capProduct)
   fail('Weight reduction is not minimal at the chosen 0.1 step.');
  if(gainSteps>0&&withinCapacity&&wProduct<(newCapacityUnits-EQUIP_GOAL_STEP_UNITS)*goal.numerator)
   fail('Maximum-load increase is not minimal at the chosen 0.1 step.');
  return result;
 });
 return Object.freeze({
  status:'PLAYER_INPUT_PLANNING_MATH',
  inputWeight:units(w),inputMaximum:units(max),
  currentTier:existing.tier,goals:Object.freeze(goals),
  planningIncrement:0.1,gameClientVerified:false,
  note:'Each target is the smallest 0.1-unit weight reduction or max-load increase that crosses the strict threshold for THESE numbers. Actual items cannot necessarily be removed in 0.1 increments, and source-reported values are not verified game-menu weights. Confirm your actual load in game.'
 });
}
