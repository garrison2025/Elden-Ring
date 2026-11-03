import {STATS} from './core.mjs';
import {compareObservedStats,statStepPreview,STAT_OBSERVATION_SOURCE} from './stat-observed-calculator.mjs';
const $=id=>document.getElementById(id);
const fields=['hp','fp','stamina','maxEquipLoadDisplay'];
const fieldNames=['HP','FP','Stamina','Max equip load'];
const abbreviations=['VIG','MND','END','STR','DEX','INT','FAI','ARC'];
const initial=Array(8).fill(10);
function renderInputs(container,initialValues){
 container.replaceChildren();
 for(let i=0;i<8;i++){
  const label=document.createElement('label');
  label.className='field';
  label.textContent=STATS[i]+' ('+abbreviations[i]+')';
  const input=document.createElement('input');
  input.type='number';input.min='10';input.max='99';input.step='1';
  input.inputMode='numeric';input.value=initialValues[i];
  input.dataset.index=String(i);
  label.append(input);container.append(label);
 }
}
const before=$('stat-before'),after=$('stat-after');
renderInputs(before,initial);
renderInputs(after,[40,10,10,10,10,10,10,10]);
const raw=element=>[...element.querySelectorAll('input')].map(x=>x.value.trim());
const printValue=(name,value)=>$(name).textContent=String(value);
const clear=()=>{for(const name of [...fields.map(x=>'before-'+x),...fields.map(x=>'after-'+x),...fields.map(x=>'change-'+x),'stat-level-before','stat-level-after','stat-level-change','stat-confidence'])printValue(name,'—');};
const fmtDelta=(n,digits=0)=>n>0?'+'+n.toFixed(digits):n.toFixed(digits);
function calculate(){
 try{
  const results=compareObservedStats(raw(before),raw(after));
  for(const [i,key] of fields.entries()){
   const digits=key==='maxEquipLoadDisplay'?1:0;
   printValue('before-'+key,results.before.vitals[key].toFixed(digits));
   printValue('after-'+key,results.after.vitals[key].toFixed(digits));
   printValue('change-'+key,fmtDelta(results.changes[key],digits));
  }
  printValue('stat-level-before',results.before.level);
  printValue('stat-level-after',results.after.level);
  printValue('stat-level-change',fmtDelta(results.levelDelta));
  printValue('stat-confidence',results.status==='SAMPLED_ONE_AXIS'?'Direct Wretch single-axis snapshots':'Per-stat source curves combined; not independently verified as this full build');
  $('stat-feedback').textContent='Calculated from the captured v1.17 reference-site numeric tables. No network lookup or interpolation.';
  $('stat-feedback').className='feedback';
  const key=Number($('step-stat').value);
  const summary=$('stat-step-summary');
  const pieces=[1,5,10].map(points=>{
   const step=statStepPreview(raw(after),key,points);
   const actual=step.after.stats[key]-step.before.stats[key];
   if(key>2)return actual+' points: weapon/spell/defense effect is not modeled';
   const field=key===0?'hp':key===1?'fp':'stamina';
   const shown=step.changes[field];
   return '+'+actual+' '+abbreviations[key]+' → '+(shown>=0?'+':'')+shown+' '+fieldNames[fields.indexOf(field)];
  });
  summary.textContent=pieces.join(' · ');
 }catch(error){
  clear();$('stat-feedback').textContent=error.message;$('stat-feedback').className='feedback bad';
  $('stat-step-summary').textContent='—';
 }
}
before.addEventListener('input',calculate);
after.addEventListener('input',calculate);
$('step-stat').addEventListener('change',calculate);
$('stat-copy').addEventListener('click',()=>{
 [...before.querySelectorAll('input')].forEach((x,i)=>after.querySelectorAll('input')[i].value=x.value);
 calculate();
});
$('stat-reset').addEventListener('click',()=>{
 [...before.querySelectorAll('input')].forEach(x=>x.value=10);
 [...after.querySelectorAll('input')].forEach((x,i)=>x.value=i===0?40:10);
 calculate();
});
$('stat-vigor60').addEventListener('click',()=>{
 [...before.querySelectorAll('input')].forEach((x,i)=>x.value=i===0?'40':'10');
 [...after.querySelectorAll('input')].forEach((x,i)=>x.value=i===0?'60':'10');
 calculate();
});
$('stat-source-link').href=STAT_OBSERVATION_SOURCE;
calculate();
