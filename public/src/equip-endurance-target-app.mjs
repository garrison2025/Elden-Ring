import {findReferenceEnduranceForRoll} from './equip-endurance-target.mjs';
const $=id=>document.getElementById(id);
function clear(){
 $('endurance-target-result').hidden=true;
 $('endurance-target-minimum').textContent='—';
 $('endurance-target-limit').textContent='—';
 $('endurance-target-before').textContent='—';
}
function run(){
 clear();
 try{
  const r=findReferenceEnduranceForRoll(
   $('endurance-target-weight').value,$('endurance-target-tier').value);
  $('endurance-target-result').hidden=false;
  if(r.status==='NO_SAMPLED_ENDURANCE_MATCH'){
   $('endurance-target-minimum').textContent='Outside sampled 10–99 range';
   $('endurance-target-limit').textContent='99 END → max load '+r.lastSample.displayedBaseMaxLoad.toFixed(1);
   $('endurance-target-before').textContent='No qualifying sampled Endurance value, even with our 0.1 load-unit buffer.';
  }else{
   $('endurance-target-minimum').textContent=String(r.requiredEndurance)+' END';
   $('endurance-target-limit').textContent='Displayed max '+r.candidate.displayedBaseMaxLoad.toFixed(1)+
    ' · buffered '+r.thresholdPercent+'% cap '+r.candidate.planningLimit.toFixed(2);
   $('endurance-target-before').textContent=r.previous?
    'At '+r.previous.endurance+' END: displayed max '+r.previous.displayedBaseMaxLoad.toFixed(1)+
    ' · buffered '+r.thresholdPercent+'% cap '+r.previous.planningLimit.toFixed(2)+
    ', which does not meet your entered weight.':
    '10 END is the first supported source point. No lower Endurance curve is available.';
  }
  $('endurance-target-feedback').textContent=
   'REFERENCE PLANNING ESTIMATE ONLY: source Wretch Endurance 10–99, no equipment buffs, talismans or Great Runes. The 0.1 load-unit buffer reduces displayed-rounding ambiguity but does NOT certify a real-game roll. Check your own game max load above.';
  $('endurance-target-feedback').dataset.state='source-only';
 }catch(e){
  $('endurance-target-feedback').textContent=e.message;
  $('endurance-target-feedback').dataset.state='error';
 }
}
$('endurance-target-calculate').addEventListener('click',run);
$('endurance-target-weight').addEventListener('input',()=>{
 clear();$('endurance-target-feedback').textContent='Input changed. Calculate again for the selected target.';});
$('endurance-target-tier').addEventListener('change',()=>{
 clear();$('endurance-target-feedback').textContent='Target changed. Calculate again for the selected tier.';});
