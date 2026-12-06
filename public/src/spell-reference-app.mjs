import {downloadV117Source} from './upstream-regulation-v117.mjs';
import {parseSpellModelHandoff} from './spell-model-handoff.mjs';
import {parseKnownEffectAttributes} from './build-effect-handoff.mjs';
import {calculatePinnedV117PebbleMagic} from './v117-spell-scaling-engine.mjs';
import {compareSimpleSorceryEfficiency} from './spell-efficiency.mjs';
import {exactPublicPebbleSpell,V117_PEBBLE_STAFF_ROWS,V117_PEBBLE_ACADEMY_STAFF_ROWS,V117_PEBBLE_ACADEMY_PLUS20_ROWS} from './tarnished-v117-scoped-reference-scenes.mjs';
const $=id=>document.getElementById(id);
const incoming=parseSpellModelHandoff(location.search);
if(incoming.status==='supported'){
 const dropdown=$('spell-math-spell');
 if([...dropdown.options].some(x=>x.value===incoming.spell)){
  dropdown.value=incoming.spell;
  $('spell-model-handoff-status').textContent='Selected '+incoming.spell+
   ' from the Spells FP page. The name is a request only, not proof of a current-patch spell result. Confirm INT, catalyst, reinforcement and defense, then click Load pinned v1.17 parameters yourself.';
 }else{
  $('spell-model-handoff-status').textContent='Requested spell was not found in the supported local select. No choice was imported.';
 }
}else if(incoming.status==='invalid'){
 $('spell-model-handoff-status').textContent='Invalid or unsupported spell in the link. No spell was preselected; choose one of seven source-scoped sorceries below.';
}
const effectAttrs=parseKnownEffectAttributes(location.hash);
if(effectAttrs){
 const ids=['spell-math-str','spell-math-dex','spell-int','spell-math-fai','spell-math-arc'];
 ids.forEach((id,i)=>$(id).value=String(effectAttrs[i]));
 $('spell-model-handoff-status').textContent='Initial what-if STR/DEX/INT/FAI/ARC '+effectAttrs.join(' / ')+' from an editable attribute preview link. No equipment effects, catalyst, activation or source verification are transferred. Observed reference examples below are separate fixed scenes. Confirm inputs and load data yourself.';
}
const referenceStaff=()=>$('spell-reference-staff').value;
const referenceUpgrade=()=>Number($('spell-reference-upgrade').value);
const referenceRows=()=>referenceStaff()==='Academy Glintstone Staff'?
 (referenceUpgrade()===20?V117_PEBBLE_ACADEMY_PLUS20_ROWS:V117_PEBBLE_ACADEMY_STAFF_ROWS):
 V117_PEBBLE_STAFF_ROWS;
const update=()=>{
 const n=Number($('spell-int').value);
 const observed=exactPublicPebbleSpell({int:n,catalyst:referenceStaff(),smithing:referenceUpgrade()});
 const pane=$('spell-outcome'),note=$('spell-status');
 if(!observed.reference){
  pane.hidden=true;
  pane.style.display='none';
  for(const id of ['spell-magic','spell-fp','spell-bullets','spell-req'])$(id).textContent='—';
  note.textContent='NOT OBSERVED: no independent v1.17 reference row for INT '+$('spell-int').value+
   '. No damage value is invented or interpolated. This reference-only module is not a general spell calculation engine.';
  note.dataset.state='error';
  return;
 }
 const p=observed.reference;
 pane.hidden=false;
 pane.style.display='grid';
 $('spell-magic').textContent=String(p.magic);
 $('spell-fp').textContent=String(p.fp);
 $('spell-bullets').textContent=String(p.bullets);
 $('spell-req').textContent=String(p.intRequirement);
 note.dataset.state='ready';
 note.textContent=observed.status+': two real Chromium readings for Wretch INT '+n+
  ', other stats 10, one '+referenceStaff()+', Glintstone Pebble, no effects, smithing +'+referenceUpgrade()+' and somber +10, zero enemy defense/negation. '+
  'These are measured public results, NOT outputs of an independent catalyst scaling formula.';
};
const recommended=$('spell-presets');
const populatePresets=()=>{
 recommended.replaceChildren();
 const none=document.createElement('option');none.value='';
 none.textContent='Choose an observed case';recommended.append(none);
 for(const p of referenceRows()){
  const option=document.createElement('option');option.value=String(p.int);
  option.textContent='INT '+p.int+' · reference magic '+p.magic;
  recommended.append(option);
 }
 recommended.value=referenceRows().some(x=>String(x.int)===$('spell-int').value)?
  $('spell-int').value:'';
};
recommended.addEventListener('change',()=>{if(recommended.value){$('spell-int').value=recommended.value;$('spell-int').dispatchEvent(new Event('input',{bubbles:true}));}else update();});
const configureUpgrade=()=>{
 const options=[...$('spell-reference-upgrade').options];
 const academy=referenceStaff()==='Academy Glintstone Staff';
 for(const opt of options)opt.disabled=opt.value==='20'&&!academy;
 if(!academy)$('spell-reference-upgrade').value='25';
};
$('spell-reference-staff').addEventListener('change',()=>{configureUpgrade();populatePresets();update();});
$('spell-reference-upgrade').addEventListener('change',()=>{populatePresets();update();});
$('spell-int').addEventListener('input',()=>{
 const input=$('spell-int').value;
 recommended.value=referenceRows().some(x=>String(x.int)===input)?input:'';
 update();
});
configureUpgrade();populatePresets();update();

let localSource=null,sourceRevision=0,sourceController=null,sourcePinned=false;
const readNumber=id=>{const raw=$(id).value.trim();if(!raw)throw new RangeError('Complete every numeric input.');return Number(raw);};
const inputs=()=>({staff:$('spell-math-staff').value,intelligence:readNumber('spell-int'),reinforcement:readNumber('spell-math-upgrade'),strength:readNumber('spell-math-str'),dexterity:readNumber('spell-math-dex'),faith:readNumber('spell-math-fai'),arcane:readNumber('spell-math-arc'),defense:readNumber('spell-math-defense'),negation:readNumber('spell-math-negation')});
const clearEfficiency=()=>{$('spell-efficiency-results').hidden=true;$('spell-efficiency-rows').replaceChildren();$('spell-efficiency-status').textContent='Inputs changed; run the comparison again.';};
const showComputed=()=>{
 clearEfficiency();
 const info=$('spell-math-status');
 $('spell-math-damage').textContent='—';
 $('spell-math-raw').textContent='—';
 if(!localSource)return;
 try{
  const result=calculatePinnedV117PebbleMagic(localSource,{...inputs(),spell:$('spell-math-spell').value,charged:$('spell-math-charged').checked});
  if(result.damage===null){
   info.dataset.state='error';info.textContent=result.warning;return;
  }
  $('spell-math-damage').textContent=String(result.damage);
  $('spell-math-raw').textContent=String(result.sourceMathDamage);
  info.dataset.state=sourcePinned&&result.referenceCompared?.exactMatch?'ready':'unverified';
  info.textContent=(sourcePinned?result.status:'USER-IMPORTED SOURCE — not authenticated')+' · '+result.spell+' coefficient '+result.spellBaseMagic+'% × correction graph × reinforcement × enemy defense stage. '+
   'Catalyst scaling (before spell attack) truncated to '+result.catalystScalingTruncated+
     ', final spell magic rounded after target stages. '+
   (sourcePinned&&result.referenceCompared?'Actual public site two-pass damage '+result.referenceCompared.publicSiteMagic+
     ', independent calculation '+result.damage+'. ':'No same-input Tarnished.dev benchmark for this configuration. ')+
   (sourcePinned?result.warning:'Local parameter file and all numerical outputs are user-supplied or derived, not independently authenticated.');
 }catch(error){
  info.dataset.state='error';
  info.textContent='Calculation refused: '+String(error?.message??error).slice(0,250);
 }
};
const loadSource=(root)=>{
  if(!root||!Array.isArray(root.weapons)||!root.reinforceTypes||!root.calcCorrectGraphs||!root.attackElementCorrects)throw Error('Invalid local catalyst source.');
  const possible=root.weapons.filter(w=>w.sorceryTool===true)
   .map(w=>w.name).filter((v,i,a)=>a.indexOf(v)===i).sort();
  if(!possible.length&&!root.weapons.some(w=>w.incantationTool===true))throw Error('No source-defined catalyst.');
  const select=$('spell-math-staff');select.replaceChildren();
  for(const name of possible){
   const option=document.createElement('option');
   option.value=name;option.textContent=name;select.append(option);
  }
  if(possible.length)select.value=possible.includes("Astrologer's Staff")?"Astrologer's Staff":possible[0];
  localSource=root;
  window.dispatchEvent(new CustomEvent('erc:spell-source',{detail:{root,pinned:sourcePinned}}));
  select.disabled=!possible.length;$('spell-recalculate').disabled=!possible.length;$('spell-efficiency-run').disabled=!possible.length;
  if(possible.length)showComputed();else $('spell-math-status').textContent='No sorcery catalysts in this local file; use the incantation panel below.';
};
const resetSource=()=>{localSource=null;sourcePinned=false;window.dispatchEvent(new CustomEvent('erc:spell-source',{detail:{root:null}}));$('spell-math-staff').disabled=true;$('spell-recalculate').disabled=true;$('spell-efficiency-run').disabled=true;showComputed();};
$('spell-load-math').addEventListener('click',async()=>{
 const button=$('spell-load-math'),status=$('spell-math-status'),job=++sourceRevision;
 sourceController?.abort();sourceController=new AbortController();resetSource();button.disabled=true;
 status.dataset.state='unverified';status.textContent='Downloading pinned v1.17 catalyst parameters at your request…';
 try{
  const response=await downloadV117Source(fetch,{signal:sourceController.signal});
  if(job!==sourceRevision)return;sourcePinned=true;loadSource(JSON.parse(response.text));button.disabled=false;
 }catch(error){if(job!==sourceRevision)return;button.disabled=false;status.dataset.state='error';status.textContent='Source unavailable or invalid: '+String(error?.message??error).slice(0,250);}
});
$('spell-local-file').addEventListener('change',async()=>{
 const file=$('spell-local-file').files?.[0];if(!file)return;
 const job=++sourceRevision;sourceController?.abort();resetSource();$('spell-load-math').disabled=false;
 const status=$('spell-math-status');
 try{if(file.size<1||file.size>16000000)throw Error('Choose a nonempty JSON file up to 16 MB.');const text=await file.text();if(job!==sourceRevision)return;loadSource(JSON.parse(text));}
 catch(e){if(job===sourceRevision){status.textContent=e.message;status.dataset.state='error';}}
});
$('spell-recalculate').addEventListener('click',showComputed);
const ensureChargeChoice=()=>{
 const hasVerifiedCharge=['Comet','Magic Glintblade','Night Comet'].includes($('spell-math-spell').value);
 $('spell-math-charged').disabled=!hasVerifiedCharge;
 if(!hasVerifiedCharge)$('spell-math-charged').checked=false;
};
$('spell-math-spell').addEventListener('change',()=>{ensureChargeChoice();showComputed();});
ensureChargeChoice();
for(const name of ['spell-int','spell-math-spell','spell-math-charged','spell-math-staff','spell-math-upgrade',
 'spell-math-defense','spell-math-negation','spell-math-str','spell-math-dex','spell-math-fai','spell-math-arc']){
 $(name).addEventListener('input',showComputed);
 $(name).addEventListener('change',showComputed);
}

$('spell-fp-budget').addEventListener('input',clearEfficiency);
$('spell-efficiency-run').addEventListener('click',()=>{
 clearEfficiency();if(!localSource)return;
 const status=$('spell-efficiency-status');
 try{
  const result=compareSimpleSorceryEfficiency(localSource,inputs(),readNumber('spell-fp-budget'));
  for(const row of result.rows){const tr=document.createElement('tr');
   for(const v of [row.spell+(row.charged?' (charged)':''),row.damage,row.fp,row.damagePerFp.toFixed(2),row.casts,row.totalDamage,row.unusedFp,sourcePinned&&row.referenceMatch?'Same-input reference match':'Unverified']){
    const td=document.createElement('td');td.textContent=String(v);tr.append(td);
   }$('spell-efficiency-rows').append(tr);
  }
  $('spell-efficiency-results').hidden=false;
  status.textContent=result.rows.length+' supported spell modes; '+result.excluded.length+' unavailable or excluded. '+result.note+(result.excluded.length?' Exclusions: '+result.excluded.map(x=>x.spell+(x.charged?' charged':'')+': '+x.reason).join(' · '):'');
  status.dataset.state=result.rows.length?'ready':'error';
 }catch(e){status.textContent=e.message;status.dataset.state='error';}
});
