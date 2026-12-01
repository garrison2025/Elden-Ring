/**
 * Small local UI enhancements for independently useful keyword-topic pages.
 * Never auto-fetch off-site sources or claim game-client verification.
 */
import {makeQuickArCalculatorUrl} from './ar-workbench-navigation.mjs';
import {makeSpellModelUrl} from './spell-model-handoff.mjs';
import {makeWeaponCompareCandidatesUrl} from './weapon-compare-candidate-handoff.mjs';
import {filterHistoricalSpellRecords,parseBuildIncantationContext,makeReturnToBuildUrl} from './spell-build-handoff.mjs';
import {compareIsolatedTalismanSelections} from './talisman-compare-build-picker.mjs';
import {validateCommunityCatalog} from './community-weapons.mjs';
import {screenHistoricalCatalysts} from './build-catalyst-eligibility.mjs';
import {downloadV117Source} from './upstream-regulation-v117.mjs';
import {inspectPinnedV117Catalyst,comparePinnedV117Catalysts} from './v117-catalyst-scaling.mjs';
// Load the large armor source adapter only if the visitor explicitly requests it.
const $=id=>document.getElementById(id);
const page=document.body.dataset.page||'';
// Preset state is not exposed as a crawlable query URL. The clean link remains useful without JS.
document.addEventListener('click',event=>{const a=event.target.closest?.('a[data-state-href]');if(!a||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;const u=new URL(a.dataset.stateHref,location.href);if(u.origin!==location.origin||!['/build-planner/','/weapon-database/'].includes(u.pathname))return;event.preventDefault();location.assign(u.href);});
const text=(tag,value)=>{const n=document.createElement(tag);n.textContent=String(value??'Unknown');return n;};
const norm=v=>String(v??'').trim().toLocaleLowerCase('en');
const num=(v,min,max)=>{const n=Number(v);return String(v).trim()!==''&&Number.isFinite(n)&&n>=min&&n<=max?n:null};
function table(headers,items){
 const wrap=document.createElement('div');wrap.className='hub-table-scroll';wrap.tabIndex=0;
 const t=document.createElement('table');t.className='hub-table';
 const h=t.createTHead().insertRow();for(const x of headers){const c=document.createElement('th');c.scope='col';c.textContent=x;h.append(c);}
 const body=t.createTBody();
 for(const values of items){
  const tr=body.insertRow();
  values.forEach((v,i)=>{const c=i===0?document.createElement('th'):document.createElement('td');
   if(i===0)c.scope='row';
   if(v&&typeof v==='object'&&v.href){const a=document.createElement('a');const target=new URL(v.href,location.href);if(target.origin===location.origin&&target.search&&['/build-planner/','/weapon-database/'].includes(target.pathname)){a.href=target.pathname;a.dataset.stateHref=target.pathname+target.search+target.hash;}else a.href=v.href;a.textContent=v.label;c.append(a);}
   else if(v&&typeof v==='object'&&v.type==='compare-checkbox'){
    const label=document.createElement('label');label.className='hub-compare-checkbox';
    const cb=document.createElement('input');cb.type='checkbox';cb.checked=v.checked;cb.disabled=v.disabled;
    cb.dataset.compareWeaponId=v.id;cb.setAttribute('aria-label','Select '+v.name+' for comparison');
    label.append(cb,document.createTextNode(' Compare'));c.append(label);
   }else c.textContent=String(v??'Unknown');tr.append(c);
  });
 }
 wrap.append(t);return wrap;
}
if(page==='hub-weapons'){
 const query=$('hub-weapon-query'),category=$('hub-weapon-family'),container=$('hub-weapon-list');
 const status=$('hub-weapon-status'),button=$('hub-weapon-load'),more=$('hub-weapon-more');
 const maxWeight=$('hub-weapon-max-weight'),sort=$('hub-weapon-sort'),usable=$('hub-weapon-usable');
 const stats=['str','dex','int','fai','arc'].map(s=>$('hub-weapon-'+s));
 const compareOpen=$('hub-weapon-compare-open'),compareClear=$('hub-weapon-compare-clear');
 const compareStatus=$('hub-weapon-compare-status'),chosen=new Map();
 let catalog=null,visible=50,filtered=[],statsTouched=false,invalidAttributes=false;
 const syncCompare=()=>{
  compareOpen.disabled=chosen.size<2||invalidAttributes;
  compareClear.disabled=chosen.size===0;
  compareStatus.textContent=chosen.size+' of 4 source weapons selected'+
   (chosen.size?': '+[...chosen.values()].map(w=>w.name).join(' · '):'.')+
   (invalidAttributes?' Fix invalid character stats before comparing.':
    ' Only names and your explicitly entered stats transfer; no affinity, upgrade or AR is assumed.');
  container.querySelectorAll('input[data-compare-weapon-id]').forEach(cb=>{
   cb.disabled=!cb.checked&&chosen.size>=4;
  });
 };
 function render(){
  if(!catalog)return;
  invalidAttributes=false;
  const term=norm(query.value),family=category.value;
  const weight=maxWeight.value.trim()===''?null:num(maxWeight.value,0,100);
  const attrs=stats.map(x=>num(x.value,1,99));
  if((maxWeight.value.trim()!==''&&weight===null)||
    ((usable.checked||statsTouched)&&attrs.some(x=>x===null||!Number.isInteger(x)))){
   status.textContent='Use a valid maximum weight 0–100 and whole-number character stats 1–99. Unknown source fields are not zero.';
   invalidAttributes=true;
   container.replaceChildren();more.hidden=true;syncCompare();return;
  }
  const conflicted=(w,field)=>Array.isArray(w.flags)&&w.flags.some(flag=>
    field==='requirement'?/requirement.*conflict|conflict.*requirement/i.test(flag):
    /weight.*conflict|conflict.*weight/i.test(flag));
  const knownRequirements=w=>!conflicted(w,'requirement')&&
    Array.isArray(w.requirements)&&w.requirements.length===5&&
    w.requirements.every(x=>Number.isInteger(x)&&x>=0&&x<=99);
  const knownWeight=w=>Number.isFinite(w.weight)&&!conflicted(w,'weight');
  filtered=catalog.weapons.filter(x=>
   (!term||norm(x.name).includes(term)||norm(x.category).includes(term))&&
   (!family||x.category===family)&&
   (weight===null||(knownWeight(x)&&x.weight<=weight))&&
   (!usable.checked||(knownRequirements(x)&&x.requirements.every((need,i)=>attrs[i]>=need))));
  if(sort.value==='name')filtered.sort((a,b)=>a.name.localeCompare(b.name));
  if(sort.value==='weight'||sort.value==='heavy')filtered.sort((a,b)=>{
   const aw=knownWeight(a)?a.weight:null,bw=knownWeight(b)?b.weight:null;
   if(aw===null&&bw===null)return a.name.localeCompare(b.name);
   if(aw===null)return 1;if(bw===null)return -1;
   return (sort.value==='weight'?aw-bw:bw-aw)||a.name.localeCompare(b.name);
  });
  status.textContent=filtered.length+' matching entries of '+catalog.weapons.length+
   ' historical community references. Usability only checks numeric one-handed requirements without conflicting requirement flags, not weapon movesets, patch parity or status.';
  const subset=filtered.slice(0,visible);
  const forwarded=(usable.checked||statsTouched)?attrs:null;
  container.replaceChildren(table(['Compare','Weapon','Source category','Reported weight','STR / DEX / INT / FAI / ARC','Source flags','Next step'],subset.map(w=>[
   {type:'compare-checkbox',id:w.id,name:w.name,checked:chosen.has(w.id),disabled:chosen.size>=4&&!chosen.has(w.id)},
   {label:w.name,href:'../weapon-database/?weapon='+encodeURIComponent(w.id)},
   w.category,knownWeight(w)?w.weight:'Disputed / unknown',
   knownRequirements(w)?w.requirements.join(' / '):'Unknown (not zero)',
   Array.isArray(w.flags)&&w.flags.length?w.flags.join(', '):'Community reference',
   {label:'Calculate source AR',href:makeQuickArCalculatorUrl(w.name,forwarded)}
  ])));
  more.hidden=visible>=filtered.length;syncCompare();
 }
 button.addEventListener('click',async()=>{
  button.disabled=true;status.textContent='Loading local community weapon source…';
  try{
   const response=await fetch('../data/community-weapon-catalog.json',{credentials:'same-origin'});
   if(!response.ok)throw Error('The local source returned HTTP '+response.status);
   const data=await response.json();
   if(data?.schemaVersion!==1||!Array.isArray(data.weapons)||data.weapons.length!==487)
    throw Error('The community weapon source schema/count differs from the documented snapshot');
   catalog=data;button.hidden=true;visible=50;render();
  }catch(err){button.disabled=false;status.textContent='Could not read local source: '+String(err.message||err).slice(0,170);}
 });
 for(const control of [query,category,maxWeight,sort,usable,...stats]){
  control.addEventListener(control===query||control===maxWeight||stats.includes(control)?'input':'change',()=>{
   if(stats.includes(control))statsTouched=true;
   visible=50;render();
  });
  if(stats.includes(control))control.addEventListener('change',()=>{statsTouched=true;visible=50;render()});
 }
 container.addEventListener('change',event=>{
  const cb=event.target;
  if(!cb?.matches('input[data-compare-weapon-id]')||!catalog)return;
  const id=cb.dataset.compareWeaponId,w=catalog.weapons.find(v=>v.id===id);
  if(!w){cb.checked=false;status.textContent='Unknown catalog weapon ID; reload the local source.';return;}
  if(cb.checked){
   if(chosen.size>=4&&!chosen.has(id)){cb.checked=false;syncCompare();return;}
   chosen.set(id,w);
  }else chosen.delete(id);
  syncCompare();
 });
 compareClear.addEventListener('click',()=>{chosen.clear();render()});
 compareOpen.addEventListener('click',()=>{
  if(chosen.size<2||invalidAttributes)return;
  try{
   const attrs=(usable.checked||statsTouched)?stats.map(x=>num(x.value,1,99)):null;
   location.assign(makeWeaponCompareCandidatesUrl([...chosen.values()].map(w=>w.name),attrs));
  }catch(error){compareStatus.textContent='Comparison link unavailable: '+error.message;}
 });
 more.addEventListener('click',()=>{visible+=50;render()});
}
if(page==='hub-armor'){
 const query=$('hub-armor-query'),slot=$('hub-armor-slot'),max=$('hub-armor-max'),poise=$('hub-armor-poise'),status=$('hub-armor-status');
 const button=$('hub-armor-load'),more=$('hub-armor-more'),container=$('hub-armor-list');
 let data=null,visible=50;
 function render(){
  if(!data)return;
  const term=norm(query.value);
  const limit=max.value.trim()===''?null:num(max.value,0,100);
  const floor=poise.value.trim()===''?null:num(poise.value,0,800);
  if((max.value.trim()!==''&&limit===null)||(poise.value.trim()!==''&&floor===null)){
   status.textContent='Enter a maximum weight from 0–100 and minimum Poise from 0–800; invalid bounds are not silently accepted.';
   container.replaceChildren();more.hidden=true;return;
  }
  const filtered=data.armors.filter(x=>(!term||norm(x.name).includes(term))&&(!slot.value||x.slot===slot.value)&&
   (limit===null||x.weight<=limit)&&(floor===null||(Number.isFinite(x.poise)&&x.poise>=floor)));
  status.textContent=filtered.length+' matching source entries of '+data.armors.length+
   ' (includes '+data.additionalVerifiedDlcArmorCount+' separately observed DLC rows). Source-only fields are not game-client certified.';
  container.replaceChildren(table(['Armor','Slot','Reported weight','Source Poise'],filtered.slice(0,visible).map(x=>[
   x.name,x.slot,x.weight,Number.isFinite(x.poise)?x.poise:'Unknown'
  ])));
  more.hidden=visible>=filtered.length;
 }
 button.addEventListener('click',async()=>{
  button.disabled=true;status.textContent='Fetching only the pinned external numeric armor reference after your click…';
  try{
   const {loadPinnedArmorSource}=await import('./armor-source-optin.mjs');
   const result=await loadPinnedArmorSource(fetch);
   if(result.count!==568||!Array.isArray(result.armors)||result.armors.length<568)
    throw Error('The published pinned armor snapshot changed');
   data=result;button.hidden=true;
   for(const el of [query,slot,max,poise])el.disabled=false;
   render();
  }catch(err){button.disabled=false;status.textContent='Cannot safely use the pinned armor source: '+String(err.message||err).slice(0,180);}
 });
 for(const el of [query,slot,max,poise])el.addEventListener('input',()=>{visible=50;render()});
 more.addEventListener('click',()=>{visible+=50;render()});
}
if(page==='hub-talismans'){
 const query=$('hub-talisman-query'),status=$('hub-talisman-status');
 const rows=[...document.querySelectorAll('[data-hub-talisman]')];
 query.addEventListener('input',()=>{
  const q=norm(query.value);let matched=0;
  for(const r of rows){r.hidden=!!q&&!norm(r.dataset.hubTalisman).includes(q);if(!r.hidden)matched++;}
  status.textContent=matched+' of '+rows.length+' scoped talisman records shown. No combined talisman effects are inferred.';
 });
 const first=$('hub-talisman-compare-a'),second=$('hub-talisman-compare-b');
 const compareStatus=$('hub-talisman-compare-status'),comparison=$('hub-talisman-compare-output');
 function updateComparison(){
  try{
   const compared=compareIsolatedTalismanSelections(first.value,second.value);
   const diff=n=>n>0?'+'+n:String(n);
   const rows=[...compared.stats,...compared.fields];
   comparison.replaceChildren(table(['Wretch-10 observed metric',
    compared.nameA+' · separate scene',compared.nameB+' · separate scene',
    'B − A (not combined)'],rows.map(x=>[
     x.label,x.a,x.b,diff(x.difference)
    ])));
   compareStatus.textContent=compared.sourceVersion+
    '. '+compared.note;
  }catch(error){
   comparison.replaceChildren();
   compareStatus.textContent='No hypothetical combined effect shown: '+
    String(error.message||error).slice(0,210);
  }
 }
 first.addEventListener('change',updateComparison);
 second.addEventListener('change',updateComparison);
 updateComparison();
}
if(page==='hub-spells'){
 const select=$('hub-spell-name'),input=$('hub-spell-fp'),output=$('hub-spell-result');
 const costs=Object.freeze({'Glintstone Pebble':7,'Great Glintstone Shard':12,'Swift Glintstone Shard':5,'Glintstone Arc':9,'Comet':24,'Magic Glintblade':12,'Night Comet':21});
 function update(){
  const fp=num(input.value,0,9999),cost=costs[select.value];
  const link=$('hub-spell-open-model');
  try{
   link.href=makeSpellModelUrl(select.value);
   link.hidden=false;
  }catch{
   link.hidden=true;
   link.removeAttribute('href');
  }
  if(fp===null||!cost){output.textContent='Enter a whole FP budget between 0 and 9999 and select a supported sorcery.';return;}
  if(!Number.isInteger(fp)){output.textContent='Current FP must be an integer, not a decimal.';return;}
  const casts=Math.floor(fp/cost);
  output.textContent=select.value+': '+cost+' FP per reference cast; '+casts+' complete casts from '+fp+' FP, with '+(fp-casts*cost)+' FP left. No buffs, recovery or actual combat damage are modeled.';
 }
 select.addEventListener('change',update);input.addEventListener('input',update);update();
}

/* All optional source browsing is user-initiated; never fetch on page load.
 * Untrusted source values are rendered only through textContent.
 */
if(page==='hub-talismans'){
 const load=$('hub-talisman-roster-load'),status=$('hub-talisman-roster-status');
 const q=$('hub-talisman-roster-query'),list=$('hub-talisman-roster-list'),more=$('hub-talisman-roster-more');
 let rows=null,visible=40;
 function render(){
  if(!rows)return;
  const term=norm(q.value);
  const found=rows.filter(x=>!term||norm(x.name).includes(term)||norm(x.effect).includes(term));
  status.textContent=found.length+' of '+rows.length+' historical community references. Textual effects are NOT verified numeric stacking mechanics.';
  list.replaceChildren(table(['Talisman','Source-described effect'],found.slice(0,visible).map(x=>[
   x.name,x.effect??'Unknown; not assumed to be zero'
  ])));
  more.hidden=visible>=found.length;
 }
 load.addEventListener('click',async()=>{
  load.disabled=true;status.textContent='Fetching the pinned community list after your click…';
  try{
   const {loadCommunityRoster}=await import('./optional-community-rosters.mjs');
   rows=(await loadCommunityRoster('talismans',fetch)).records;
   q.disabled=false;load.hidden=true;render();
  }catch(error){load.disabled=false;status.textContent='Community list unavailable: '+String(error.message||error).slice(0,160);}
 });
 q.addEventListener('input',()=>{visible=40;render()});
 more.addEventListener('click',()=>{visible+=40;render()});
}
if(page==='hub-spells'){
 const load=$('hub-spell-roster-load'),status=$('hub-spell-roster-status'),list=$('hub-spell-roster-list'),more=$('hub-spell-roster-more');
 const q=$('hub-spell-roster-query'),type=$('hub-spell-roster-type'),max=$('hub-spell-roster-max-fp');
 const maxSlots=$('hub-spell-roster-max-slots'),minFaith=$('hub-spell-roster-min-faith');
 const knownFp=$('hub-spell-roster-known-fp'),conflicts=$('hub-spell-roster-conflicts');
 const cast=$('hub-spell-roster-castable'),stats=['int','fai','arc'].map(s=>$('hub-spell-roster-'+s));
 const contextInfo=$('hub-spell-build-context'),back=$('hub-spell-build-return');
 let rows=null,visible=40;
 const context=parseBuildIncantationContext(location.search);
 if(context.status==='valid'){
  [context.stats[5],context.stats[6],context.stats[7]].forEach((v,i)=>stats[i].value=String(v));
  type.value='incantations';cast.checked=true;
  back.href=makeReturnToBuildUrl(location.href,context);back.hidden=false;
  contextInfo.textContent='Build imported: '+context.origin+' · level '+context.level+
   ' · INT '+context.stats[5]+' / FAI '+context.stats[6]+' / ARC '+context.stats[7]+
   '. Once you click Load, show only historical incantations with fully recorded requirements your Build meets.'+
   ' Return restores the ORIGINAL eight-stat snapshot; manual filter changes here do not alter your Build.';
 }else if(context.status==='invalid'){
  contextInfo.textContent='Invalid Build link: no character attributes imported. Open from Build Planner again; source browsing still works independently.';
 }
 function render(){
  if(!rows)return;
  const maxRaw=max.value.trim(),slotsRaw=maxSlots.value.trim(),faithRaw=minFaith.value.trim();
  const limit=maxRaw===''?null:num(maxRaw,0,999);
  const slotLimit=slotsRaw===''?null:num(slotsRaw,1,12);
  const faithFloor=faithRaw===''?null:num(faithRaw,0,99);
  const chosen=stats.map(x=>num(x.value,1,99));
  if((maxRaw!==''&&(limit===null||!Number.isInteger(limit)))||
     (slotsRaw!==''&&(slotLimit===null||!Number.isInteger(slotLimit)))||
     (faithRaw!==''&&(faithFloor===null||!Number.isInteger(faithFloor)))||
     (cast.checked&&chosen.some(v=>v===null||!Number.isInteger(v)))){
   status.textContent='Enter whole-number FP 0–999, memory slots 1–12, Faith 0–99 and valid INT/FAI/ARC 1–99. Unknown source values are never zero.';
   list.replaceChildren();more.hidden=true;return;
  }
  const found=filterHistoricalSpellRecords(rows,{
   query:q.value,kind:type.value,maxFp:limit,maxSlots:slotLimit,minFaith:faithFloor,
   knownFpOnly:knownFp.checked,conflictsOnly:conflicts.checked,
   castableOnly:cast.checked,stats:chosen
  });
  const incantations=found.filter(x=>x.kind==='incantations').length;
  const flagged=found.filter(x=>x.currentReferenceFpConflict!==null).length;
  status.textContent=found.length+' of '+rows.length+' historical entries ('+incantations+
   ' incantations, '+flagged+' documented FP conflicts). Unknown requirements are excluded when filtering for castability or Faith minima. No result is certified for Regulation 1.17.3.';
  list.replaceChildren(table(['Spell','Family','Historical FP','Memory slots','INT / FAI / ARC','Current reference status'],found.slice(0,visible).map(x=>[
   x.name,x.kind==='sorceries'?'Sorcery':'Incantation',x.fp??'Unknown',x.slots??'Unknown',
   x.requirements?[x.requirements.int,x.requirements.fai,x.requirements.arc].join(' / '):'Unknown (not 0)',
   x.currentReferenceFpConflict?
    'FP CONFLICT: historical '+x.currentReferenceFpConflict.communityFp+
     ', published 1.17.3 '+x.currentReferenceFpConflict.public1173Fp:
    'Not independently game-client checked'
  ])));
  more.hidden=visible>=found.length;
 }
 load.addEventListener('click',async()=>{
  load.disabled=true;status.textContent='Fetching the two pinned community rosters at your request…';
  try{
   const {loadCommunityRoster}=await import('./optional-community-rosters.mjs');
   const [a,b]=await Promise.all([loadCommunityRoster('sorceries',fetch),loadCommunityRoster('incantations',fetch)]);
   rows=[...a.records,...b.records];
   if(rows.length!==169)throw Error('Source count is not the documented 169');
   for(const element of [q,type,max,maxSlots,minFaith,knownFp,conflicts,cast,...stats])element.disabled=false;
   load.hidden=true;render();
  }catch(error){load.disabled=false;status.textContent='Community roster unavailable: '+String(error.message||error).slice(0,170);}
 });
 for(const el of [q,type,max,maxSlots,minFaith,knownFp,conflicts,cast,...stats]){
  el.addEventListener('change',()=>{visible=40;render()});
  if(![knownFp,conflicts,cast].includes(el))el.addEventListener('input',()=>{visible=40;render()});
 }
 more.addEventListener('click',()=>{visible+=40;render()});
}

if(page==='hub-great-runes'){
 const inputs=[...document.querySelectorAll('[data-rune-stat]')],active=$('hub-rune-active'),output=$('hub-rune-output');
 const labels=['VIG','MND','END','STR','DEX','INT','FAI','ARC'];
 function update(){
  const stats=inputs.map(x=>num(x.value,1,99));
  if(stats.some(x=>x===null||!Number.isInteger(x))){output.textContent='Every attribute must be an integer between 1 and 99.';return;}
  if(!active.checked){output.textContent='Rune Arc inactive: '+labels.map((x,i)=>x+' '+stats[i]).join(' · ')+'. No passive +5 granted.';return;}
  if(stats.some(x=>x+5>99)){output.textContent='UNSUPPORTED: the entered active +5 would exceed this tool’s bounded 99-point reference range. No output is guessed.';return;}
  output.textContent='Godrick active: '+labels.map((x,i)=>x+' '+stats[i]+' → '+(stats[i]+5)).join(' · ')+'. Character level remains unchanged.';
 }
 for(const el of [...inputs,active])el.addEventListener('input',update);
 active.addEventListener('change',update);update();
}
if(page==='hub-builds'){
 const query=$('hub-build-query'),status=$('hub-build-status'),cards=[...document.querySelectorAll('.hub-plan')];
 query.addEventListener('input',()=>{
  const q=norm(query.value);let n=0;
  cards.forEach(c=>{c.hidden=!!q&&!norm(c.dataset.hubBuild).includes(q);if(!c.hidden)n++});
  status.textContent=n+' original source-derived plan examples matched. No “best build” claim is implied.';
 });
}
if(page==='hub-spell-scaling-calculator'){
 const ids=['hub-seal-name-a','hub-seal-name-b','hub-seal-a','hub-seal-b'],els=ids.map($),result=$('hub-seal-result');
 function update(){
  const [na,nb]=els.map(x=>x.value.trim()).slice(0,2);
  const a=num(els[2].value,1,9999),b=num(els[3].value,1,9999);
  if(a===null||b===null){result.textContent='Enter two positive displayed Incant Scaling readings (1–9999). Missing values cannot be treated as zero.';return;}
  const diff=Number((b-a).toFixed(2)),percent=Number(((b/a-1)*100).toFixed(2));
  const nameA=na||'Seal A',nameB=nb||'Seal B';
  result.textContent=nameB+' displays '+(diff>=0?'+':'')+diff+' Incant Scaling versus '+nameA+' ('+(percent>=0?'+':'')+percent+'% relative to '+nameA+'). This compares status-screen numbers only, NOT spell damage.';
 }
 for(const el of els)el.addEventListener('input',update);
 update();
}

if(page==='hub-spell-scaling-calculator'){
 const fields=['str','dex','int','fai','arc'].map(k=>$('hub-catalyst-'+k));
 const family=$('hub-catalyst-family'),sote=$('hub-catalyst-sote');
 const only=$('hub-catalyst-eligible'),load=$('hub-catalyst-load');
 const status=$('hub-catalyst-status'),results=$('hub-catalyst-results');
 const chosen=$('hub-catalyst-pick'),applyA=$('hub-catalyst-apply-a');
 const applyB=$('hub-catalyst-apply-b'),applied=$('hub-catalyst-apply-status');
 const contextLine=$('hub-catalyst-build-context'),back=$('hub-catalyst-build-return');
 const scalingA=$('hub-seal-a'),scalingB=$('hub-seal-b');
 const context=parseBuildIncantationContext(location.search);
 const pinnedA=$('hub-v117-catalyst-a'),pinnedB=$('hub-v117-catalyst-b');
 const upgradeA=$('hub-v117-catalyst-upgrade-a'),upgradeB=$('hub-v117-catalyst-upgrade-b');
 const sourceButton=$('hub-v117-catalyst-source'),calcButton=$('hub-v117-catalyst-calc');
 const pinnedStatus=$('hub-v117-catalyst-status'),pinnedOutput=$('hub-v117-catalyst-result');
 let catalog=null,current=null,pinnedSource=null;
 function clearSourcePreview(){
  pinnedOutput.replaceChildren();
  calcButton.disabled=true;
  if(pinnedSource)
   pinnedStatus.textContent='Pinned v1.17 JSON was explicitly loaded. Select a source-eligible catalyst, and click Calculate source-derived scaling for the current stats and upgrade levels.';
 }
 function syncSourceCalculate(){
  clearSourcePreview();
  const eligible=current?.rows.filter(x=>x.status==='SOURCE_REQUIREMENTS_MET')??[];
  calcButton.disabled=!pinnedSource||!eligible.some(x=>x.id===pinnedA.value);
 }
 function syncSourceSelectors(){
  clearSourcePreview();
  const eligible=current?.rows.filter(x=>x.status==='SOURCE_REQUIREMENTS_MET')??[];
  for(const [selector,placeholder] of [[pinnedA,'— Select eligible catalyst A —'],
   [pinnedB,'— Optional same-family catalyst B —']]){
   selector.replaceChildren();
   const blank=document.createElement('option');blank.value='';
   blank.textContent=catalog?placeholder:'Load local catalog first';
   selector.append(blank);
   for(const item of eligible){
    const option=document.createElement('option');
    option.value=item.id;option.textContent=item.name+' · '+item.family;
    selector.append(option);
   }
   selector.disabled=eligible.length===0;
  }
  sourceButton.disabled=!current||!eligible.length||!!pinnedSource;
  calcButton.disabled=true;
  if(!pinnedSource){
   pinnedStatus.textContent=current?
    'Local historical requirements loaded. Opt in to downloading the separate pinned public v1.17 regulation JSON (3296 variants) to calculate version-scoped catalyst scaling.':
    'No source parameter math is available. First load the local 32-catalyst catalog and enter valid attributes.';
  }
 }
 pinnedA.addEventListener('change',syncSourceCalculate);
 pinnedB.addEventListener('change',syncSourceCalculate);
 for(const input of [upgradeA,upgradeB])input.addEventListener('input',syncSourceCalculate);
 sourceButton.addEventListener('click',async()=>{
  if(!catalog||!current){
   pinnedStatus.textContent='Please load and validate the local catalyst catalog and all stats first.';
   return;
  }
  sourceButton.disabled=true;
  pinnedStatus.textContent='Requesting pinned public v1.17 game-derived JSON from GitHub at your explicit click. It may be up to 16 MB; nothing is uploaded.';
  try{
   const loaded=await downloadV117Source(fetch);
   const root=JSON.parse(loaded.text);
   if(loaded.summary.entries!==3296||root.weapons.length!==3296)
    throw Error('Unexpected pinned source variant count');
   pinnedSource=root;
   sourceButton.hidden=true;
   pinnedStatus.textContent='Pinned v1.17 source validated: '+loaded.summary.entries+
    ' unique public source variants. This is NOT a current game-client test. Choose catalysts and upgrade levels, then calculate.';
   calcButton.disabled=!current?.rows.some(x=>x.id===pinnedA.value&&
    x.status==='SOURCE_REQUIREMENTS_MET');
  }catch(error){
   sourceButton.disabled=false;
   pinnedStatus.textContent='Pinned source could not be loaded/validated: '+
    String(error.message??error).slice(0,230)+'. No numeric scaling was published.';
  }
 });
 calcButton.addEventListener('click',()=>{
  pinnedOutput.replaceChildren();
  try{
   if(!pinnedSource||!current)
    throw Error('Load both the local catalog and pinned v1.17 source first.');
   const eligible=id=>current.rows.find(x=>x.id===id&&x.status==='SOURCE_REQUIREMENTS_MET');
   const itemA=eligible(pinnedA.value);
   const itemB=pinnedB.value?eligible(pinnedB.value):null;
   if(!itemA||(pinnedB.value&&!itemB))
    throw Error('The chosen catalyst is not source-eligible for these stats and DLC settings.');
   const n=input=>{
    const raw=input.value.trim(),v=Number(raw);
    if(!/^(?:0|[1-9]|1[0-9]|2[0-5])$/.test(raw)||
       !Number.isInteger(v))throw Error('Enter an upgrade level 0–25 for each chosen catalyst.');
    return v;
   };
   const reqA={name:itemA.name,family:itemA.family,stats5:current.stats5,
    reinforcement:n(upgradeA)};
   const reqB=itemB?{name:itemB.name,family:itemB.family,stats5:current.stats5,
    reinforcement:n(upgradeB)}:null;
   const value=reqB?comparePinnedV117Catalysts(pinnedSource,reqA,reqB):
    inspectPinnedV117Catalyst(pinnedSource,reqA);
   const options=reqB?[value.a,value.b]:[value];
   if(options.some(x=>x.scaling===null))
    throw Error('Requirements differ from the pinned v1.17 source; no scaling value is shown.');
   pinnedOutput.append(table(['Independent pinned-source calculation',
    'Public-v1.17 model value','Source & game-client validation'],
    options.map((x,i)=>[
     (i===0?'A: ':'B: ')+x.name+' +'+x.reinforcement+' · '+x.label,
     x.scaling,
     x.contributions.map(y=>y.attribute+' '+y.playerStat).join(' / ')+
      ' · Channel '+x.sourceDamageChannel+' · v1.17 parameter-derived ONLY'
    ])));
   if(reqB){
    const p=document.createElement('p');
    p.textContent='Pinned v1.17 B − A: '+(value.difference>=0?'+':'')+
     value.difference+' displayed scaling ('+(value.relativePercent>=0?'+':'')+
     value.relativePercent+'% relative to A). '+value.note;
    pinnedOutput.append(p);
   }
   pinnedStatus.textContent='Calculated from explicitly downloaded and validated pinned public v1.17 regulation and source math, for the listed original player stats and upgrades. This does NOT prove current patch accuracy, game-client status-screen agreement or actual spell damage.';
  }catch(error){
   pinnedStatus.textContent='Source calculation refused: '+String(error.message??error).slice(0,260)+
    ' No guessed number was substituted.';
  }
 });

 if(context.status==='valid'){
  context.stats.slice(3).forEach((v,i)=>fields[i].value=String(v));
  sote.checked=context.ownsSote;
  scalingA.value='';scalingB.value='';
  scalingA.dispatchEvent(new Event('input',{bubbles:true}));
  back.href=makeReturnToBuildUrl(location.href,context);back.hidden=false;
  contextLine.textContent='Build imported: '+context.origin+' · level '+context.level+
   ' · STR / DEX / INT / FAI / ARC: '+context.stats.slice(3).join(' / ')+
   '. These are base player attributes. Source-only equipment requirements will be checked after your explicit local catalog load; no Incant Scaling is imported or inferred.';
 }else if(context.status==='invalid'){
  contextLine.textContent='Invalid Build link ignored ('+context.reason+
   '). Enter your own five stat values. No original Build return link or scaling was imported.';
 }
 function clearReadings(){
  scalingA.value='';scalingB.value='';
  scalingA.dispatchEvent(new Event('input',{bubbles:true}));
  applied.textContent='Attribute input changed. Previous manually entered Incant Scaling values were cleared; re-read both values in-game at the new attributes.';
 }
 function draw(){
  current=null;results.replaceChildren();
  chosen.replaceChildren();
  const placeholder=document.createElement('option');placeholder.value='';
  placeholder.textContent=catalog?'— Select a source-requirements-met seal —':'Load source first';
  chosen.append(placeholder);chosen.disabled=true;
  applyA.disabled=true;applyB.disabled=true;
  if(!catalog){syncSourceSelectors();return;}
  try{
   const stats5=fields.map(x=>{
    const n=Number(x.value);
    return x.value.trim()!==''&&Number.isInteger(n)&&n>=1&&n<=99?n:0;
   });
   current=screenHistoricalCatalysts(catalog,{stats5,allowSote:sote.checked,
    family:family.value,onlyEligible:only.checked});
   status.textContent=current.rows.length+' displayed / 32 historical source catalysts ('+
    current.countedSeals+' seals + '+current.countedStaffs+' staffs; '+
    current.available+' meet source-listed requirements before family filters). '+
    'No automatic Incant/Sorcery Scaling, damage, patch certainty or current-game certification.';
   if(!current.rows.length){
    results.append(text('p','No matches for these documented requirements and content switches.'));
   }else{
    results.append(table(['Catalyst · historical source','Category','Required STR / DEX / INT / FAI / ARC',
     'Your source-eligibility preview','Missing points / gate','Source scope'],
     current.rows.map(x=>[
      x.name,x.family,x.requirements?.join(' / ')??'UNKNOWN / disputed',
      x.status==='SOURCE_REQUIREMENTS_MET'?'Source requirements met':
       x.status==='DLC_LOCKED'?'DLC not enabled':
       x.status==='BELOW_REQUIREMENTS'?'Below requirements':'Requirement UNKNOWN',
      x.missing?.length?x.missing.map(m=>m.attribute+' +'+m.points).join(', '):
       x.status==='DLC_LOCKED'?'Enable DLC switch':
       x.status==='REQUIREMENTS_UNKNOWN'?'Unknown':'None',
      x.expansion==='Base game'?'Historical base community reference':
       'Expansion · secondary source, version not independently game-certified'
     ])));
   }
   const options=current.rows.filter(x=>x.family==='Sacred Seal'&&
    x.status==='SOURCE_REQUIREMENTS_MET');
   for(const item of options){
    const opt=document.createElement('option');opt.value=item.id;opt.textContent=item.name;
    chosen.append(opt);
   }
   chosen.disabled=options.length===0;
   function sync(){
    const valid=options.some(x=>x.id===chosen.value);
    applyA.disabled=!valid;applyB.disabled=!valid;
   }
   chosen.onchange=sync;sync();
   syncSourceSelectors();
  }catch(error){
   status.textContent='No eligibility claims: '+String(error.message??error).slice(0,180)+
    '. Fix all five integer attributes before continuing.';
   chosen.onchange=null;
   syncSourceSelectors();
  }
 }
 for(const f of fields)f.addEventListener('input',()=>{clearReadings();draw()});
 for(const control of [family,sote,only])control.addEventListener('change',draw);
 load.addEventListener('click',async()=>{
  load.disabled=true;
  status.textContent='Loading the already-bundled first-party 487-weapon source file…';
  try{
   const response=await fetch('../data/community-weapon-catalog.json',{cache:'default'});
   if(!response.ok)throw Error('HTTP '+response.status);
   const validated=validateCommunityCatalog(await response.json());
   // Verify exact source 12/20 membership before ever enabling a selection.
   screenHistoricalCatalysts(validated,{stats5:[10,10,10,10,10]});
   catalog=validated;load.hidden=true;draw();
  }catch(error){
   load.disabled=false;
   status.textContent='Could not validate the historical source. No catalyst was selected: '+
    String(error.message??error).slice(0,210);
  }
 });
 function apply(index){
  const item=current?.rows.find(x=>x.id===chosen.value&&x.family==='Sacred Seal'&&
   x.status==='SOURCE_REQUIREMENTS_MET');
  if(!item){applied.textContent='Not applied: select a source-eligible Sacred Seal first.';return;}
  const targetName=$('hub-seal-name-'+index);
  targetName.value=item.name;
  // Both example/readout values become stale as soon as a real catalyst is
  // selected. Require two new in-game readings under the same actual Build.
  scalingA.value='';scalingB.value='';
  scalingA.dispatchEvent(new Event('input',{bubbles:true}));
  applied.textContent=item.name+' set as Seal '+index.toUpperCase()+
   '. Both previous comparison values were cleared. Enter each seal’s displayed Incant Scaling from your actual game interface under the SAME character/upgrade/buff conditions; no source coefficient or assumed win rate was substituted.';
 }
 applyA.addEventListener('click',()=>apply('a'));
 applyB.addEventListener('click',()=>apply('b'));
}
