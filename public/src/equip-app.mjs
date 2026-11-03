/** Lightweight manual Equip Load entry; additional panels have separate scripts. */
import {loadTier} from './core.mjs';
import {installResultMicrofeedback} from './ui-motion.mjs';
import {$,status,number,clearValues} from './tool-ui-common.mjs';
function initEquip(){
 const q=new URLSearchParams(location.search);
 const safe=value=>typeof value==='string'&&/^(?:0|[1-9][0-9]{0,3})(?:\.[0-9]{1,3})?$/.test(value);
 if(safe(q.get('weight')))$('#gear-weight').value=q.get('weight');
 if(safe(q.get('max'))&&Number(q.get('max'))>0)$('#max-load').value=q.get('max');
 const update=()=>{
  // A blank, not-yet-entered value is UNKNOWN, not the 0 of an empty loadout.
  if($('#gear-weight').value.trim()===''||$('#max-load').value.trim()===''){
   clearValues(['#load-percent','#load-tier','#medium-limit','#light-limit','#load-guidance']);
   $('#load-bar').style.width='0';
   status('Enter your current equipped weight and maximum load from the game to calculate.');
   return;
  }
  try{
 const w=number('#gear-weight'),max=number('#max-load'),d=loadTier(w,max);
 $('#load-percent').textContent=d.percent.toFixed(1)+'%';$('#load-tier').textContent=d.tier;
 $('#medium-limit').textContent=d.mediumBelow.toFixed(2);$('#light-limit').textContent=d.lightBelow.toFixed(2);
 $('#load-bar').style.width=Math.min(100,d.percent)+'%';$('#load-bar').dataset.tier=d.tier.toLowerCase();
 const guidance=d.tier==='Light'?`Light roll active. You can add up to (but not including) ${(d.lightBelow-w).toFixed(2)} more weight before medium load.`:
 d.tier==='Medium'?`Medium roll active. To reach light load, reduce equipment weight below ${d.lightBelow.toFixed(2)}.`:
 d.tier==='Heavy'?`Heavy roll active. Reduce weight below ${d.mediumBelow.toFixed(2)} to return to medium load.`:
 `Overloaded. Reduce weight below ${d.heavyBelow.toFixed(2)} to be able to roll, or below ${d.mediumBelow.toFixed(2)} for medium load.`;
 $('#load-guidance').textContent=guidance;
 status(['#gear-weight','#max-load'].some(id=>$(id).dataset.source==='build-draft')?
  'DRAFT FROM BUILD, not confirmed game-menu values. Recheck both displayed in-game weight and maximum before relying on this tier.':
  'Uses your displayed in-game maximum load; no inferred equipment data.');
 }catch(e){clearValues(['#load-percent','#load-tier','#medium-limit','#light-limit','#load-guidance']);$('#load-bar').style.width='0';status(e.message,true)}};
 ['#gear-weight','#max-load'].forEach(id=>$(id).addEventListener('input',event=>{
  if(event.isTrusted)delete $(id).dataset.source;
  update();
 }));
 const chart=$('#equip-load-safe-weights');
 if(chart)chart.addEventListener('click',event=>{
  const button=event.target.closest('button[data-equip-max][data-equip-weight]');
  if(!button||!chart.contains(button))return;
  const max=Number(button.dataset.equipMax),weight=Number(button.dataset.equipWeight);
  if(![50,60,70,80,100].includes(max)||!Number.isFinite(weight)||
   loadTier(weight,max).tier!=='Medium')return;
  $('#max-load').value=String(max);
  $('#gear-weight').value=weight.toFixed(1);
  update();
  $('#equip-seo-feedback').textContent='Loaded a hypothetical '+weight.toFixed(1)+
   ' equipped weight and '+max.toFixed(1)+' maximum load. These do NOT represent'+
   ' your real equipment; replace both values with what your game displays.'+
   ' The separate equipment-slot editor and local saves were not modified.';
  $('#load-tier').scrollIntoView({behavior:'auto',block:'nearest'});
 });
 update();
}
if(document.body.dataset.page==='equip'){
 initEquip();
 installResultMicrofeedback();
}
