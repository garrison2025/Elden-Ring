import {STATS,CLASSES,validateStats,compareRespec,parseSharedStats} from './core.mjs';
import {findRespecExample} from './respec-seo-examples.mjs';
import {installResultMicrofeedback} from './ui-motion.mjs';
import {balanceRespecDifference,moveRespecPoints} from './respec-allocations.mjs';
const $=selector=>document.querySelector(selector);
const origin=$('#origin'),before=$('#before-grid'),after=$('#after-grid'),extra=$('#respec-allow-extra');
const statAbbr=['VIG','MND','END','STR','DEX','INT','FAI','ARC'];
let selected=CLASSES.find(c=>c.name==='Samurai');
const refreshClassOptions=()=>{
 origin.innerHTML=CLASSES.filter(c=>!c.dlc||extra.checked)
  .map(c=>`<option value="${c.name}">${c.name}${c.dlc?' · extra content':''}</option>`).join('');
 if(!CLASSES.some(c=>c.name===selected.name&&(!c.dlc||extra.checked)))
  selected=CLASSES.find(c=>c.name==='Samurai');
 origin.value=selected.name;
};
refreshClassOptions();
const display=(element,stats)=>{element.innerHTML=STATS.map((stat,i)=>`<label class="stat-field"><span>${stat}</span><input type="number" min="1" max="99" step="1" inputmode="numeric" data-stat="${i}" value="${stats[i]}"><small>${statAbbr[i]}</small></label>`).join('')};
const read=element=>[...element.querySelectorAll('[data-stat]')].map(input=>input.value);
const set=id=>$(id);
const info=(message,error=false)=>{set('#feedback').textContent=message;set('#feedback').className=error?'feedback bad':'feedback'};
const clear=()=>{for(const id of ['current-level','proposed-level','remaining-points','respec-state'])set('#'+id).textContent='—';set('#respec-deltas').replaceChildren();set('#respec-build-link').hidden=true};
const query=(base,params)=>{const url=new URL(base,location.href);for(const [key,value] of Object.entries(params))url.searchParams.set(key,String(value));return url.toString()};
display(before,selected.stats);display(after,selected.stats);
function render(){
 try{
   const a=validateStats(read(before),selected),b=validateStats(read(after),selected);
   const result=compareRespec(selected,a,b);
   set('#current-level').textContent=result.currentLevel;
   set('#proposed-level').textContent=result.plannedLevel;
   set('#remaining-points').textContent=result.remainingPoints===0?'0':result.remainingPoints>0?`+${result.remainingPoints} unspent`:`${Math.abs(result.remainingPoints)} over`;
   const state=set('#respec-state');
   state.className='respec-state'+(result.valid?'':result.withinBudget?' unused':' over');
   state.textContent=result.valid?'Complete: same level and exact point budget':result.withinBudget?`Incomplete: allocate ${result.remainingPoints} remaining points`:`Over budget: remove ${Math.abs(result.remainingPoints)} attribute points`;
   set('#respec-deltas').innerHTML=STATS.map((stat,i)=>{
     const d=result.changes[i];
     return `<tr><td>${stat}</td><td>${a[i]}</td><td>${b[i]}</td><td class="${d>0?'up':d<0?'down':''}">${d>0?'+':''}${d}</td></tr>`;
   }).join('');
   const go=set('#respec-build-link');
   if(result.valid){go.href=query('../build-planner/',{origin:selected.name,stats:b.join(',')});go.hidden=false}
   else go.hidden=true;
   info('Your comparison runs locally. Respec does not change class or character level.');
 }catch(e){clear();info(e.message,true)}
}
// Optional, explicit point-editing shortcuts. Current attributes never change.
const attributeOptions=STATS.map((name,index)=>
 '<option value="'+index+'">'+name+'</option>').join('');
for(const [id,initial] of [
 ['#respec-balance-stat',0],['#respec-transfer-from',3],['#respec-transfer-to',4]
]){
 $(id).innerHTML=attributeOptions;$(id).value=String(initial);
}
const helperMessage=(message,bad=false)=>{
 const node=$('#respec-helper-feedback');
 node.textContent=message;node.className=bad?'feedback bad':'feedback';
};
$('#respec-balance-apply').addEventListener('click',()=>{
 try{
  const beforeStats=validateStats(read(before),selected);
  const afterStats=validateStats(read(after),selected);
  const difference=compareRespec(selected,beforeStats,afterStats).remainingPoints;
  const index=Number($('#respec-balance-stat').value);
  const next=balanceRespecDifference(selected,beforeStats,afterStats,index);
  display(after,next);render();
  helperMessage((difference>0?'Added ':'Removed ')+Math.abs(difference)+
   ' point(s) '+(difference>0?'to ':'from ')+STATS[index]+'. Proposed level now matches current level.');
 }catch(error){helperMessage(error.message,true);}
});
$('#respec-transfer-apply').addEventListener('click',()=>{
 try{
  const countRaw=$('#respec-transfer-count').value.trim();
  if(!/^[1-9][0-9]?$/.test(countRaw))throw new RangeError('Enter 1–99 whole points to transfer.');
  const source=Number($('#respec-transfer-from').value);
  const target=Number($('#respec-transfer-to').value);
  const count=Number(countRaw);
  const next=moveRespecPoints(selected,read(before),read(after),source,target,count);
  display(after,next);render();
  helperMessage('Moved '+count+' point(s) from '+STATS[source]+' to '+STATS[target]+
   '. The proposed level and remaining budget did not change.');
 }catch(error){helperMessage(error.message,true);}
});
origin.addEventListener('change',()=>{
 const choice=CLASSES.find(c=>c.name===origin.value&&(!c.dlc||extra.checked));
 if(!choice)return;
 selected=choice;display(before,selected.stats);display(after,selected.stats);render();
});
extra.addEventListener('change',()=>{
 const wasDisallowed=selected.dlc&&!extra.checked;
 refreshClassOptions();
 if(wasDisallowed){display(before,selected.stats);display(after,selected.stats)}
 render();
});
before.addEventListener('input',render);after.addEventListener('input',render);
set('#copy-current').addEventListener('click',()=>{display(after,read(before));render()});
set('#reset-current').addEventListener('click',()=>{display(before,selected.stats);render()});
set('#reset-proposed').addEventListener('click',()=>{display(after,selected.stats);render()});
set('#share-respec').addEventListener('click',async()=>{
 try{
   const a=validateStats(read(before),selected),b=validateStats(read(after),selected);
   const url=query(location.pathname,{origin:selected.name,stats:a.join(','),planned:b.join(','),...(selected.dlc?{extra:'1'}:{})});
   try{await navigator.clipboard.writeText(url);info('Comparison URL copied. It includes only the selected class and stat values.')}
   catch{history.replaceState({},'',url);info('Comparison URL placed in address bar. Copy it to share.')}
 }catch(e){info(e.message,true)}
});
const params=new URLSearchParams(location.search);
const requestedClass=CLASSES.find(c=>c.name===params.get('origin'));
const sharedClass=requestedClass&&(!requestedClass.dlc||params.get('extra')==='1')?requestedClass:null;
if(sharedClass){
 if(sharedClass.dlc){extra.checked=true;refreshClassOptions();}
 const a=parseSharedStats(params.get('stats')),b=parseSharedStats(params.get('planned'));
 if(a){try{validateStats(a,sharedClass);selected=sharedClass;origin.value=selected.name;display(before,a);
    if(b){validateStats(b,selected);display(after,b)}else display(after,a)
 }catch{info('Invalid shared stats were ignored.',true)}}
}
const sampleBox=$('#respec-examples');
if(sampleBox)sampleBox.addEventListener('click',event=>{
 const button=event.target.closest('button[data-respec-example]');
 if(!button||!sampleBox.contains(button))return;
 const sample=findRespecExample(button.dataset.respecExample);
 if(!sample)return;
 const cls=CLASSES.find(c=>c.name===sample.origin&&!c.dlc);
 if(!cls)return;
 selected=cls;refreshClassOptions();
 display(before,[...sample.before]);display(after,[...sample.after]);
 render();
 $('#respec-example-feedback').textContent='Loaded '+sample.name+
  ' in the respec calculator. No locally saved build or weapon value was changed.';
 $('#respec-result-title').scrollIntoView({behavior:'auto',block:'nearest'});
});
render();
installResultMicrofeedback();
