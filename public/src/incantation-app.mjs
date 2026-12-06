import {INCANTATIONS,calculateIncantationPreview} from './incantation-preview.mjs';
const $=id=>document.getElementById(id);
const host=$('incantation-workspace');
if(host){
 let source=null;
 const select=$('incantation-seal'),run=$('incantation-run'),status=$('incantation-status'),rows=$('incantation-rows'),out=$('incantation-results');
 const clear=()=>{out.hidden=true;rows.replaceChildren();};
 const number=id=>{const v=$(id).value.trim();if(!v)throw Error('Complete every numeric input.');return Number(v);};
 const types=['physical','fire','lightning','holy'];
 const say=(s,bad=false)=>{status.textContent=s;status.dataset.state=bad?'error':'unverified';};
 window.addEventListener('erc:spell-source',e=>{
  clear();source=e.detail?.root??null;select.replaceChildren();run.disabled=true;select.disabled=true;
  if(!source){say('Load the parameter source above first.');return;}
  for(const name of [...new Set(source.weapons.filter(w=>w.incantationTool===true&&typeof w.name==='string').map(w=>w.name))].sort())select.add(new Option(name,name));
  if(!select.options.length){say('No sacred seals in this source.',true);return;}
  if([...select.options].some(x=>x.value==='Finger Seal'))select.value='Finger Seal';
  select.disabled=false;run.disabled=false;say('Source loaded; choose a seal and calculate. No game-client certification.');
 });
 host.addEventListener('input',clear);host.addEventListener('change',clear);
 for(const id of ['spell-int','spell-math-str','spell-math-dex','spell-math-fai','spell-math-arc','spell-fp-budget']){ $(id).addEventListener('input',clear);$(id).addEventListener('change',clear); }
 run.addEventListener('click',()=>{
  clear();if(!source)return;try{
   const stats5=['spell-math-str','spell-math-dex','spell-int','spell-math-fai','spell-math-arc'].map(number);
   const profiles=Object.fromEntries(types.map(t=>[t,{defense:number('incantation-def-'+t),negation:number('incantation-neg-'+t)}]));
   const reinforcement=number('incantation-upgrade'),fpBudget=number('spell-fp-budget'),allowDlc=$('incantation-dlc').checked;
   const results=[],excluded=[];
   for(const s of INCANTATIONS)for(const charged of s.charged?[false,true]:[false]){
    try{results.push(calculateIncantationPreview(source,{seal:select.value,stats5,reinforcement,spell:s.name,charged,fpBudget,allowDlc,...profiles[s.type]}));}
    catch(e){excluded.push(s.name+(charged?' charged':'')+': '+e.message);}
   }
   results.sort((a,b)=>b.damagePerFp-a.damagePerFp||b.damage-a.damage);
   for(const r of results){const tr=rows.insertRow();for(const v of [r.spell+(r.charged?' (charged)':''),r.type,r.coefficient+'%',r.scaling,r.damage,r.fp,r.damagePerFp.toFixed(2),r.casts,r.totalDamage])tr.insertCell().textContent=String(v);}
   out.hidden=false;say(results.length+' modeled configurations. Primary hit only. No passive seal boosts, status, AoE, extra hits, cast time, actual rounding or current-game verification. '+(excluded.length?'Excluded: '+excluded.join(' · '):''),!results.length);
  }catch(e){say(e.message,true);}
 });
}
