import {compareProjectileSorceries,optimizeProjectileFp} from './sorcery-projectile-preview.mjs';
import {deriveProjectileMagicScaling} from './projectile-catalyst-handoff.mjs';
const $=id=>document.getElementById(id),root=$('projectile-sorcery');
if(root){
 const fields={intelligence:'spell-int',magicScaling:'projectile-magic-scaling',physicalScaling:'projectile-physical-scaling',magicDefense:'projectile-magic-defense',magicNegation:'projectile-magic-negation',physicalDefense:'projectile-physical-defense',physicalNegation:'projectile-physical-negation',rockHits:'projectile-rock-hits',masteryHits:'projectile-mastery-hits',fpBudget:'spell-fp-budget'};
 const status=$('projectile-status'),out=$('projectile-results'),rows=$('projectile-rows'),plan=$('projectile-plan');
 const mode=$('projectile-scaling-mode'),sourceOption=$('projectile-scaling-linked'),magic=$('projectile-magic-scaling'),sourceLabel=$('projectile-scaling-status');
 let source=null,pinned=false,linked=null,manualMagic=magic.value;
 const attrs=['spell-math-str','spell-math-dex','spell-int','spell-math-fai','spell-math-arc'];
 const read=id=>{const raw=$(id).value.trim();if(!raw)throw Error('Complete all numeric inputs.');return Number(raw);};
 const clear=()=>{out.hidden=true;rows.replaceChildren();plan.textContent='';status.textContent='Inputs changed; calculate again.';};
 const sync=()=>{
  linked=null;clear();sourceOption.disabled=!source;
  const useSource=mode.value==='source';
  magic.readOnly=useSource;
  if(!useSource){magic.value=manualMagic;sourceLabel.textContent='Manual magic scaling; no catalyst verification. Physical scaling is independently entered.';return;}
  magic.value='';
  if(!source){sourceLabel.textContent='Source unavailable. Load a catalyst source above or explicitly switch to manual mode.';return;}
  try{
   linked=deriveProjectileMagicScaling(source,{staff:$('spell-math-staff').value,stats5:attrs.map(read),reinforcement:read('spell-math-upgrade')});
   magic.value=String(linked.magicScaling);
   sourceLabel.textContent=(pinned?'Pinned v1.17 source-derived':'User-imported, unauthenticated source-derived')+' magic scaling '+linked.magicScaling+' · '+linked.staff+' +'+linked.reinforcement+'. Physical scaling and staff passives are not derived; no game-client certification.';
  }catch(e){sourceLabel.textContent='Magic scaling unavailable: '+e.message+' Switch to manual only if you have an independently established value.';}
 };
 window.addEventListener('erc:spell-source',e=>{source=e.detail?.root??null;pinned=e.detail?.pinned===true;sync();});
 mode.addEventListener('change',sync);
 magic.addEventListener('input',()=>{if(mode.value==='manual')manualMagic=magic.value;});
 for(const id of Object.values(fields)){ $(id).addEventListener('input',clear);$(id).addEventListener('change',clear); }
 for(const id of [...attrs,'spell-math-staff','spell-math-upgrade']){ $(id).addEventListener('input',()=>{if(mode.value==='source')sync();});$(id).addEventListener('change',()=>{if(mode.value==='source')sync();}); }
 sync();
 $('projectile-run').addEventListener('click',()=>{
  clear();try{
   if(mode.value==='source'&&!linked)throw Error('No valid linked magic scaling. Confirm the source, attributes and upgrade first.');
   const values=Object.fromEntries(Object.entries(fields).map(([key,id])=>{const raw=$(id).value.trim();if(!raw)throw Error('Complete all numeric inputs. Use 0 to exclude a channel.');return [key,Number(raw)];}));
   const r=compareProjectileSorceries({...values,magicScaling:mode.value==='source'?linked.magicScaling:values.magicScaling});
   for(const v of r.rows){const tr=rows.insertRow();for(const x of [v.name+(v.charged?' (charged)':''),v.channel,v.hits+'/'+v.projectiles,v.coefficient+'%',v.perHit.toFixed(2),v.damage.toFixed(2),v.fp,v.damagePerFp.toFixed(2),v.casts,v.totalDamage.toFixed(2)])tr.insertCell().textContent=String(x);}
   const best=optimizeProjectileFp(r.rows,values.fpBudget);
   plan.textContent='FP-only mixed-cast optimum: '+best.damage.toFixed(2)+' modeled damage · '+best.usedFp+' FP used · '+best.unusedFp+' remaining. '+(best.counts.map(x=>x.casts+' × '+x.name+(x.charged?' (charged)':'')).join(' · ')||'No positive-damage cast fits the budget.')+' Assumes every listed mode is available and repeatable; not a DPS or recommended rotation.';
   out.hidden=false;status.textContent=(mode.value==='source'?'Magic scaling: '+(pinned?'pinned v1.17 source-derived':'unauthenticated local source-derived')+'; physical scaling remains manual. ':'Manual scaling. ')+r.note+(r.excluded.length?' Excluded: '+r.excluded.join(' · '):'');
  }catch(e){status.textContent=e.message;}
 });
}
