/**
 * Dedicated Rune Calculator entrypoint. No build planner/weapon/armor modules
 * are imported here; all rune calculations reuse the exact shared core.mjs.
 * Static rune chart HTML is build-owned and works without client JS.
 */
import {runeCostForLevel,runeRange,targetFromRunes,commas,farmingRunsNeeded} from './core.mjs';
import {$,status,number,clearValues} from './tool-ui-common.mjs';
import {installResultMicrofeedback} from './ui-motion.mjs';
const fmt=commas;
function optionalNonNegative(id){const value=$(id).value.trim();if(value==='')return null;const n=Number(value);if(!Number.isSafeInteger(n)||n<0)throw new RangeError('Optional rune values must be non-negative whole numbers.');return n}
function initRune(){
  const params=new URLSearchParams(location.search);const fromParam=params.get('from'),toParam=params.get('to');
  if(fromParam!==null&&/^\d{1,3}$/.test(fromParam))$('#from').value=fromParam;
  if(toParam!==null&&/^\d{1,3}$/.test(toParam))$('#to').value=toParam;
  function update(){try{
    const from=number('#from'),to=number('#to'),budget=optionalNonNegative('#budget'),perRun=optionalNonNegative('#runes-per-run');
    const spent=runeRange(from,to);
    $('#rune-total').textContent=fmt(spent);
    $('#next-cost').textContent=from===713?'MAX':fmt(runeCostForLevel(from));
    $('#rune-formula').textContent=`From Lv ${from} to Lv ${to} · ${to-from} level-ups`;
    if(budget===null){clearValues(['#reachable','#leftover']);}
    else{const result=targetFromRunes(from,budget);$('#reachable').textContent=result.level;$('#leftover').textContent=fmt(result.remaining)}
    if(perRun===null){$('#farm-runs').textContent='—'}
    else{$('#farm-runs').textContent=fmt(farmingRunsNeeded(from,to,budget??0,perRun));}
    status('Updated locally. Rune budget and farming yield are optional.');
  }catch(e){clearValues(['#rune-total','#next-cost','#reachable','#leftover','#farm-runs','#rune-formula']);status(e.message,true)}}
  ['#from','#to','#budget','#runes-per-run'].forEach(s=>$(s).addEventListener('input',update));
  // Static, readable chart rows have optional action buttons. They do not
  // create dozens of crawlable query-param URLs or persist user state.
  // The actual level cost is always calculated by the existing formula.
  const milestoneTable=$('#rune-level-chart');
  if(milestoneTable)milestoneTable.addEventListener('click',event=>{
    const action=event.target.closest('button[data-rune-target]');
    if(!action||!milestoneTable.contains(action))return;
    const target=Number(action.dataset.runeTarget);
    if(!Number.isInteger(target)||target<2||target>713)return;
    $('#from').value='1';
    $('#to').value=String(target);
    update();
    $('#rune-inputs').scrollIntoView({behavior:'auto',block:'start'});
    $('#from').focus({preventScroll:true});
  });
  update();
}
if(document.body.dataset.page==='rune'){
 initRune();
 installResultMicrofeedback();
}
