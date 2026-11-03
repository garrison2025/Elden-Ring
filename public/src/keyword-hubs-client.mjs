/**
 * Small local UI enhancements for independently useful keyword-topic pages.
 * Never auto-fetch off-site sources or claim game-client verification.
 */
// Load the large armor source adapter only if the visitor explicitly requests it.
const $=id=>document.getElementById(id);
const page=document.body.dataset.page||'';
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
   if(v&&typeof v==='object'&&v.href){const a=document.createElement('a');a.href=v.href;a.textContent=v.label;c.append(a);}
   else c.textContent=String(v??'Unknown');tr.append(c);
  });
 }
 wrap.append(t);return wrap;
}
if(page==='hub-weapons'){
 const query=$('hub-weapon-query'),category=$('hub-weapon-family'),container=$('hub-weapon-list');
 const status=$('hub-weapon-status'),button=$('hub-weapon-load'),more=$('hub-weapon-more');
 let catalog=null,visible=50,filtered=[];
 function render(){
  if(!catalog)return;
  const term=norm(query.value),family=category.value;
  filtered=catalog.weapons.filter(x=>(!term||norm(x.name).includes(term)||norm(x.category).includes(term))&&(!family||x.category===family));
  status.textContent=filtered.length+' matching entries of '+catalog.weapons.length+' source records. Missing or conflicted fields are not current-patch goldens.';
  const subset=filtered.slice(0,visible);
  container.replaceChildren(table(['Weapon','Source category','Reported weight','STR / DEX / INT / FAI / ARC','Source flags'],subset.map(w=>[
   {label:w.name,href:'../weapon-database/?weapon='+encodeURIComponent(w.id)},
   w.category,Number.isFinite(w.weight)?w.weight:'Unknown',
   Array.isArray(w.requirements)?w.requirements.map(v=>Number.isFinite(v)?v:'?').join(' / '):'Unknown',
   Array.isArray(w.flags)&&w.flags.length?w.flags.join(', '):'Community reference'
  ])));
  more.hidden=visible>=filtered.length;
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
 for(const control of [query,category])control.addEventListener(control===query?'input':'change',()=>{visible=50;render()});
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
}
if(page==='hub-spells'){
 const select=$('hub-spell-name'),input=$('hub-spell-fp'),output=$('hub-spell-result');
 const costs=Object.freeze({'Glintstone Pebble':7,'Great Glintstone Shard':12,'Swift Glintstone Shard':5,'Glintstone Arc':9,'Comet':24,'Magic Glintblade':12,'Night Comet':21});
 function update(){
  const fp=num(input.value,0,9999),cost=costs[select.value];
  if(fp===null||!cost){output.textContent='Enter a whole FP budget between 0 and 9999 and select a supported sorcery.';return;}
  if(!Number.isInteger(fp)){output.textContent='Current FP must be an integer, not a decimal.';return;}
  const casts=Math.floor(fp/cost);
  output.textContent=select.value+': '+cost+' FP per reference cast; '+casts+' complete casts from '+fp+' FP, with '+(fp-casts*cost)+' FP left. No buffs, recovery or actual combat damage are modeled.';
 }
 select.addEventListener('change',update);input.addEventListener('input',update);update();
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
