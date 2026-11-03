/**
 * A progressive enhancement of the EXISTING approved Equip Load checker.
 * New results derive only from the same two user-input numbers. The separate
 * Build draft provenance is preserved; nothing is filled or saved here.
 */
import {planEquipWeightGoals} from './equip-weight-goals.mjs';
const byId=id=>document.getElementById(id);
const tbody=byId('equip-goal-rows');
const feedback=byId('equip-goals-feedback');
const weight=byId('gear-weight'),maximum=byId('max-load');
const number=n=>Number(n).toFixed(3);
function clear(message,bad=false){
 tbody.replaceChildren();
 const row=document.createElement('tr'),cell=document.createElement('td');
 cell.colSpan=5;
 cell.textContent='No actionable roll targets available until two valid values are entered.';
 row.append(cell);tbody.append(row);
 feedback.textContent=message;
 feedback.dataset.state=bad?'error':'empty';
}
function render(){
 if(weight.value.trim()===''||maximum.value.trim()===''){
  clear('Enter both equipped weight and your current in-game maximum load above. Missing numbers remain UNKNOWN.');
  return;
 }
 try{
  const plan=planEquipWeightGoals(weight.value,maximum.value);
  tbody.replaceChildren();
  for(const item of plan.goals){
   const tr=document.createElement('tr');
   const values=[
    item.label+' · <'+item.limitPercent+'%',
    item.alreadyMeetsGoal?'Already meets goal':number(item.weightToRemove),
    number(item.targetEquippedWeight),
    item.capacityIncrease===null?'Outside supported range':
     item.alreadyMeetsGoal?'Already meets goal':number(item.capacityIncrease),
    item.requiredMaximum===null?'Outside supported range':number(item.requiredMaximum)
   ];
   for(let i=0;i<values.length;i++){
    const node=document.createElement(i===0?'th':'td');
    if(i===0)node.scope='row';
    node.textContent=values[i];tr.append(node);
   }
   tbody.append(tr);
  }
  const fromBuild=[weight,maximum].some(x=>x.dataset.source==='build-draft');
  feedback.dataset.state=fromBuild?'source-only':'result';
  feedback.textContent=(fromBuild?
   'SOURCE-MARKED BUILD DRAFT: some inputs are NOT confirmed game status values. These are only hypothetical planning targets. ':
   'Local arithmetic from your entered numbers, not an independent game-client validation. ')+
   'All reductions and maximum-load increases are in 0.1-unit steps, strictly below 30%, 70% or 100%. No individual item changes or Endurance bonuses are inferred.';
 }catch(error){
  clear('Targets unavailable: '+error.message+
   ' Enter explicit, non-negative equipped weight and positive maximum load.',true);
 }
}
// Attach after existing core listener. A transferred value is not applied
// until the user explicitly clicks in the separate draft-review panel;
// that panel dispatches normal input events and updates these goals.
for(const input of [weight,maximum])
 input.addEventListener('input',render);
render();
