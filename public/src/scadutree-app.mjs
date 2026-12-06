import {compareScadutreeBlessing} from './scadutree-preview.mjs';
import {DAMAGE_TYPES,ENEMY_TYPES} from './damage-reference-model.mjs';
const $=id=>document.getElementById(id),panel=$('scadutree-workspace');
if(panel){
 const result=$('scadutree-result'),status=$('scadutree-status');
 const clear=()=>{result.hidden=true;status.textContent='Inputs changed. Recalculate blessing preview.';};
 panel.addEventListener('input',clear);panel.addEventListener('change',clear);
 const root=document.querySelector('main');root.addEventListener('input',e=>{if(!panel.contains(e.target))clear();});root.addEventListener('change',e=>{if(!panel.contains(e.target))clear();});
 $('damage-reset-enemy').addEventListener('click',clear);
 $('scadutree-run').addEventListener('click',()=>{clear();try{
  const raw=id=>$(id).value;
  if(!raw('scadutree-level').trim()||!raw('scadutree-incoming').trim())throw Error('Complete blessing inputs.');
  const r=compareScadutreeBlessing({attack:Object.fromEntries(DAMAGE_TYPES.map(t=>[t,raw('damage-attack-'+t)])),physicalType:raw('damage-physical-type'),enemy:Object.fromEntries(ENEMY_TYPES.map(t=>[t,{defense:raw('damage-def-'+t),negation:raw('damage-neg-'+t)}])),motionValue:raw('damage-mv'),damageMultiplier:raw('damage-buff'),afterNegationMultiplier:raw('damage-post-buff'),attacksPerSecond:raw('damage-aps')},{level:Number(raw('scadutree-level')),inRealm:$('scadutree-realm').checked,damageReceived:Number(raw('scadutree-incoming'))});
  for(const [id,v] of Object.entries({'scadutree-before':r.base,'scadutree-after':r.withBlessing,'scadutree-received':r.received}))$(id).textContent=v.toFixed(2);
  result.hidden=false;status.textContent=(r.inRealm?'Realm of Shadow: ×'+r.attackFactor+' outgoing attack factor before defense; ×'+r.receivedFactor+' incoming damage factor.':'Outside Realm of Shadow: no blessing applied.')+' Rounded community multipliers; separate preview only. Status proc damage and current game rounding not certified.';
 }catch(e){status.textContent=e.message;}});
}
