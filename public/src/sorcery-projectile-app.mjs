import {compareProjectileSorceries,optimizeProjectileFp} from './sorcery-projectile-preview.mjs';
const $=id=>document.getElementById(id),root=$('projectile-sorcery');
if(root){
 const fields={intelligence:'spell-int',magicScaling:'projectile-magic-scaling',physicalScaling:'projectile-physical-scaling',magicDefense:'projectile-magic-defense',magicNegation:'projectile-magic-negation',physicalDefense:'projectile-physical-defense',physicalNegation:'projectile-physical-negation',rockHits:'projectile-rock-hits',masteryHits:'projectile-mastery-hits',fpBudget:'spell-fp-budget'};
 const status=$('projectile-status'),out=$('projectile-results'),rows=$('projectile-rows'),plan=$('projectile-plan');
 const clear=()=>{out.hidden=true;rows.replaceChildren();plan.textContent='';status.textContent='Inputs changed; calculate again.';};
 for(const id of Object.values(fields)){ $(id).addEventListener('input',clear);$(id).addEventListener('change',clear); }
 $('projectile-run').addEventListener('click',()=>{
  clear();try{
   const values=Object.fromEntries(Object.entries(fields).map(([key,id])=>{const raw=$(id).value.trim();if(!raw)throw Error('Complete all numeric inputs. Use 0 to exclude a channel.');return [key,Number(raw)];}));
   const r=compareProjectileSorceries(values);
   for(const v of r.rows){const tr=rows.insertRow();for(const x of [v.name+(v.charged?' (charged)':''),v.channel,v.hits+'/'+v.projectiles,v.coefficient+'%',v.perHit.toFixed(2),v.damage.toFixed(2),v.fp,v.damagePerFp.toFixed(2),v.casts,v.totalDamage.toFixed(2)])tr.insertCell().textContent=String(x);}
   const best=optimizeProjectileFp(r.rows,values.fpBudget);
   plan.textContent='FP-only mixed-cast optimum: '+best.damage.toFixed(2)+' modeled damage · '+best.usedFp+' FP used · '+best.unusedFp+' remaining. '+(best.counts.map(x=>x.casts+' × '+x.name+(x.charged?' (charged)':'')).join(' · ')||'No positive-damage cast fits the budget.')+' Assumes every listed mode is available and repeatable; not a DPS or recommended rotation.';
   out.hidden=false;status.textContent=r.note+(r.excluded.length?' Excluded: '+r.excluded.join(' · '):'');
  }catch(e){status.textContent=e.message;}
 });
}
