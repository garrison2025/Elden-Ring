import {DAMAGE_TYPES,ENEMY_TYPES} from './damage-reference-model.mjs';
import {DIRECT_SKILL_PATTERNS,previewDirectSkill} from './direct-skill-preview.mjs';
import {simulateTimedStatus,parseTimedStatusHits} from './timed-status-scenario.mjs';
const $=id=>document.getElementById(id);
const number=id=>{const v=$(id).value.trim();if(!/^\d+(?:\.\d{1,3})?$/.test(v))throw Error('Complete nonnegative numeric input: '+id);return Number(v);};
const fill=(body,values)=>{const tr=body.insertRow();for(const value of values)tr.insertCell().textContent=value===null?'—':String(value);};
const fmt=n=>n===null?'—':n.toFixed(2);
const skill=$('direct-skill-workspace'),timed=$('timed-status-workspace');
if(skill){
 const select=$('direct-skill-id'),inputs=$('direct-skill-inputs'),hitBox=$('direct-skill-hit-box'),confirmation=$('direct-skill-confirm'),status=$('direct-skill-status'),out=$('direct-skill-results'),body=$('direct-skill-rows');
 for(const p of DIRECT_SKILL_PATTERNS)select.add(new Option(p.name,p.id));
 const clear=()=>{out.hidden=true;body.replaceChildren();status.textContent='Inputs changed; calculate again.';};
 const current=()=>DIRECT_SKILL_PATTERNS.find(p=>p.id===select.value);
 const rebuild=()=>{hitBox.replaceChildren();const p=current();for(let i=0;i<p.groups[Number(inputs.value)-1];i++){const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=true;label.className='ar-check';label.append(check,document.createTextNode('Hit '+(i+1)+' lands'));hitBox.append(label);}clear();};
 const change=()=>{confirmation.checked=false;inputs.replaceChildren();current().groups.forEach((_,i)=>inputs.add(new Option(i===0?'First input':'Full sequence',String(i+1))));rebuild();};
 select.addEventListener('change',change);inputs.addEventListener('change',rebuild);
 skill.addEventListener('input',clear);skill.addEventListener('change',clear);
 const ids=[...DAMAGE_TYPES.map(t=>'damage-attack-'+t),...ENEMY_TYPES.flatMap(t=>['damage-def-'+t,'damage-neg-'+t]),'damage-physical-type','damage-buff','damage-post-buff'];
 for(const id of ids){$(id).addEventListener('input',clear);$(id).addEventListener('change',clear);}
 $('damage-reset-enemy').addEventListener('click',clear);
 // Programmatic source applications and enemy profile writes may not dispatch
 // every input event. Read a fresh immutable snapshot on each explicit run.
 $('direct-skill-run').addEventListener('click',()=>{clear();try{
  const base={attack:Object.fromEntries(DAMAGE_TYPES.map(t=>[t,$('damage-attack-'+t).value])),enemy:Object.fromEntries(ENEMY_TYPES.map(t=>[t,{defense:$('damage-def-'+t).value,negation:$('damage-neg-'+t).value}])),physicalType:$('damage-physical-type').value,damageMultiplier:$('damage-buff').value,afterNegationMultiplier:$('damage-post-buff').value};
  const r=previewDirectSkill(base,{id:select.value,inputs:Number(inputs.value),landed:[...hitBox.querySelectorAll('input')].map(x=>x.checked),baseBuildup:number('direct-skill-buildup'),elapsedSeconds:$('direct-skill-time').value.trim()?number('direct-skill-time'):null,confirmed:confirmation.checked});
  for(const x of r.rows)fill(body,[x.hit,x.mv+'%',x.landed?'Yes':'No',fmt(x.damage),fmt(x.buildup)]);
  $('direct-skill-summary').textContent=fmt(r.damage)+' modeled damage · '+r.fp+' FP · '+fmt(r.damagePerFp)+' damage/FP · '+(r.buildup===null?'status multiplier unknown':fmt(r.buildup)+' buildup before decay')+' · '+(r.dps===null?'DPS unavailable (no measured time)':fmt(r.dps)+' modeled DPS');
  const link=$('direct-skill-source');link.href=r.source;link.textContent='Individual skill source';out.hidden=false;status.textContent=r.note;
 }catch(e){status.textContent=e.message;}});
 // Other calculator buttons may modify base input values programmatically.
 document.querySelector('main').addEventListener('click',e=>{if(!skill.contains(e.target)&&e.target.closest('button'))clear();});
 change();
}
if(timed){
 const out=$('timed-status-results'),body=$('timed-status-rows'),status=$('timed-status-feedback');
 const clear=()=>{out.hidden=true;body.replaceChildren();status.textContent='Inputs changed; calculate again.';};
 timed.addEventListener('input',clear);timed.addEventListener('change',clear);
 $('timed-status-run').addEventListener('click',()=>{clear();try{
  const raw=$('timed-status-thresholds').value.trim().split(',').map(x=>x.trim());
  if(raw.some(x=>!/^\d+(?:\.\d{1,3})?$/.test(x)))throw Error('Enter explicit comma-separated thresholds.');
  const r=simulateTimedStatus({status:$('timed-status-type').value,hits:parseTimedStatusHits($('timed-status-hits').value),thresholds:raw.map(Number),startingBuildup:number('timed-status-start'),decayPerSecond:number('timed-status-decay'),decayDelay:number('timed-status-delay'),immune:$('timed-status-immune').checked});
  for(const x of r.rows)fill(body,[x.hit,x.time,x.gap,x.buildup,fmt(x.decayed),fmt(x.before),fmt(x.after),x.threshold,x.status]);
  $('timed-status-summary').textContent=r.procs+' proc(s) · first '+(r.firstProcTime===null?'not reached':r.firstProcTime+' s')+' · '+(r.immune?'immune':r.completed?'supplied threshold sequence complete':'remaining buildup '+fmt(r.remainingBuildup));
  out.hidden=false;status.textContent=r.note;
 }catch(e){status.textContent=e.message;}});
}
