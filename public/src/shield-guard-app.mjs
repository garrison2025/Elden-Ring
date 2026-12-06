import {GUARD_CHANNELS,compareShieldGuard} from './shield-guard-compare.mjs';
const $=id=>document.getElementById(id);
const root=$('shield-compare');
if(root){
 const make=(tag,parent,text)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;parent.append(el);return el;};
 const field=(parent,label,value,max,type='number')=>{const l=make('label',parent,label);l.className='field';const x=make('input',l);x.type=type;x.value=String(value);if(type==='number'){x.min=0;x.max=max;x.step='0.001';}else x.maxLength=100;return x;};
 const attack=Object.fromEntries(GUARD_CHANNELS.map(k=>[k,field($('shield-attack'),k+' pre-guard damage',k==='physical'?100:0,100000)]));
 const cards=[0,1].map(i=>{const c=make('section',$('shield-cards'));c.className='decision-card';make('h4',c,'Shield '+(i+1)+' · manual example');return {name:field(c,'Name','Example '+(i+1),100,'text'),weight:field(c,'Weight',i?8:4,999),guardBoost:field(c,'Guard Boost',i?65:50,100),negation:Object.fromEntries(GUARD_CHANNELS.map(k=>[k,field(c,k+' guard negation %',k==='physical'?100:50,100)]))};});
 const clear=()=>{$('shield-results').hidden=true;$('shield-rows').replaceChildren();};
 root.addEventListener('input',clear);
 $('shield-run').addEventListener('click',()=>{
  clear();const status=$('shield-status');try{
   const result=compareShieldGuard({shields:cards.map(c=>({name:c.name.value,weight:c.weight.value,guardBoost:c.guardBoost.value,negation:Object.fromEntries(GUARD_CHANNELS.map(k=>[k,c.negation[k].value]))})),attack:Object.fromEntries(GUARD_CHANNELS.map(k=>[k,attack[k].value])),staminaDamage:$('shield-stamina-damage').value,availableStamina:$('shield-stamina').value});
   for(const row of result.rows){const tr=make('tr',$('shield-rows'));for(const value of [row.name,row.weight,row.modeledChip.toFixed(2),row.staminaCost.toFixed(2),row.staminaRemaining.toFixed(2),row.staminaExhausted?'Budget exhausted':'Within budget'])make('td',tr,String(value));}
   $('shield-results').hidden=false;status.textContent=result.note;status.dataset.state='ready';
  }catch(e){status.textContent=e.message;status.dataset.state='error';}
 });
}
