/**
 * No-data-transfer side effects until visitor explicitly clicks one of the
 * two uses for the known-weight Build draft. The default actual game checker
 * remains blank; source provenance stays visible.
 */
import {parseBuildEquipDraft} from './build-equip-draft-handoff.mjs';
const $=id=>document.getElementById(id);
const panel=$('draft-build-equipment');
let draft=null;
try{
 draft=parseBuildEquipDraft(location.search);
 if(draft){
  panel.hidden=false;
  $('equip-draft-weight').textContent=draft.weight.toFixed(3);
  $('equip-draft-max').textContent=draft.max===null?
   'Not entered in Build':draft.max.toFixed(3);
  $('equip-draft-use-roll').disabled=draft.max===null;
  $('equip-draft-feedback').textContent=draft.max===null?
   'Build did not contain an actual in-game maximum load. Roll checker transfer is withheld. You can use the reference Endurance target planner, or enter both game values manually.':
   draft.note+' Click a button only to explore these draft values.';
 }
}catch(error){
 panel.hidden=false;
 $('equip-draft-use-roll').disabled=true;
 $('equip-draft-use-endurance').disabled=true;
 $('equip-draft-feedback').textContent='Build draft link rejected: '+error.message+
  '. No calculator inputs were changed.';
 $('equip-draft-feedback').dataset.state='error';
}
$('equip-draft-use-roll').addEventListener('click',()=>{
 if(!draft||draft.max===null)return;
 const weight=$('gear-weight'),max=$('max-load');
 weight.dataset.source='build-draft';max.dataset.source='build-draft';
 weight.value=draft.weight.toFixed(3);
 max.value=draft.max.toFixed(3);
 weight.dispatchEvent(new Event('input',{bubbles:true}));
 max.dispatchEvent(new Event('input',{bubbles:true}));
 $('equip-draft-feedback').textContent=
  'BUILD DRAFT used for a hypothetical roll-tier calculation. The numeric threshold calculation is valid for these inputs, but the transferred weights and maximum are NOT independently verified against your game. Replace them with the actual game status values to check your real character.';
 $('load-tier').scrollIntoView({behavior:'auto',block:'nearest'});
});
$('equip-draft-use-endurance').addEventListener('click',()=>{
 if(!draft)return;
 // Existing Endurance finder accepts hundredths, while equipped weights
 // may be given to thousandths. Round UP so a precision conversion never
 // makes the planned load artificially lighter.
 const planned=Math.ceil(draft.weight*100-1e-8)/100;
 const input=$('endurance-target-weight');
 input.value=planned.toFixed(2);
 input.dispatchEvent(new Event('input',{bubbles:true}));
 $('endurance-target-feedback').textContent=
  'Build equipment draft '+draft.weight.toFixed(3)+' → conservative input '+
  planned.toFixed(2)+' (rounded UP to the 0.01 accepted by this planning tool). This remains a reference-only Wretch 10–99 estimate; not game-verified.';
 $('equip-draft-feedback').textContent=
  'Draft equipped weight copied to reference Endurance planner with upward rounding if needed. The current game-value roll checker above was NOT changed.';
 $('endurance-target-planner').scrollIntoView({behavior:'auto',block:'start'});
});
