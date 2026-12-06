import {POWER_STATS,DAMAGE_TYPES} from './weapon-ar.mjs';
import {downloadV117Source,V117_PROVENANCE,V117_SOURCE_PAGE} from './upstream-regulation-v117.mjs';
import {parseWeaponCompareCandidates} from './weapon-compare-candidate-handoff.mjs';

const $=id=>document.getElementById(id);
const sourceButton=$('wc-load-source');
const sourceStatus=$('wc-source-status');
const output=$('wc-output');
const tbody=$('wc-body');
const cardArea=$('wc-cards');
const addButton=$('wc-add');
const compareButton=$('wc-compare');
const shareButton=$('wc-share');
const shareLink=$('wc-share-link');
const feedback=$('wc-feedback');
const statInputs=Object.fromEntries(POWER_STATS.map(k=>[k,$('wc-'+k)]));
const cards=[];
let nextSlot=0,revision=0,loaded=false,sourceType='';
let sourceJob=0,pendingResult=0,sourceController=null;
const searches=new Map(),inspections=new Map();
const initialDefaults={str:'40',dex:'40',int:'10',fai:'10',arc:'10'};
let worker=null,confirmed=null;

const message=(value,bad=false)=>{
 feedback.textContent=value;feedback.dataset.state=bad?'error':'ready';
};
const resetOutput=()=>{
 pendingResult=++revision;confirmed=null;tbody.replaceChildren();
 output.hidden=true;shareButton.disabled=true;shareLink.value='';
};
const stats=()=>{
 const result={};
 for(const k of POWER_STATS){
  const raw=statInputs[k].value.trim();
  if(!/^(?:[1-9]|[1-9][0-9])$/.test(raw))
   throw new RangeError(k.toUpperCase()+' must be an integer 1–99.');
  result[k]=Number(raw);
 }
 return result;
};
const request=payload=>{
 if(!worker)throw new Error('Browser worker is unavailable.');
 worker.postMessage(payload);
};
const updateCardLabels=()=>{
 cards.forEach((c,i)=>{
  c.title.textContent='Weapon '+String.fromCharCode(65+i);
  c.remove.disabled=cards.length<=2;
 });
 addButton.disabled=!loaded||cards.length>=4;
 compareButton.disabled=!loaded||cards.length<2;
};
function createCard(){
 if(cards.length>=4)return;
 const slot=++nextSlot;
 const section=document.createElement('section');
 section.className='panel wc-card';section.dataset.slot=String(slot);
 const header=document.createElement('div');header.className='wc-card-header';
 const title=document.createElement('h3');title.textContent='Weapon '+String.fromCharCode(65+cards.length);
 const remove=document.createElement('button');remove.type='button';remove.className='btn alt';remove.textContent='Remove';
 header.append(title,remove);
 const nameLabel=document.createElement('label');
 nameLabel.className='field';nameLabel.textContent='Exact weapon / affinity variant';
 const name=document.createElement('input');name.type='text';name.maxLength=120;
 name.autocomplete='off';name.placeholder='Type e.g. Uchigatana';name.disabled=!loaded;
 const list=document.createElement('datalist');list.id='wc-list-'+slot;
 name.setAttribute('list',list.id);nameLabel.append(name,list);
 const hint=document.createElement('p');hint.className='wc-hint';
 hint.textContent='Enter at least 2 letters to find an exact variant in the loaded source.';
 const levelLabel=document.createElement('label');levelLabel.className='field';
 levelLabel.textContent='Source-supported reinforcement';
 const level=document.createElement('select');level.disabled=true;
 levelLabel.append(level);
 section.append(header,nameLabel,hint,levelLabel);cardArea.append(section);
 const c={slot,section,title,remove,name,list,hint,level,validName:null,upgrades:[]};
 cards.push(c);
 const clearVariant=()=>{
  c.validName=null;c.upgrades=[];level.replaceChildren();level.disabled=true;
  resetOutput();
 };
 name.addEventListener('input',()=>{
  clearVariant();const term=name.value.trim();
  list.replaceChildren();
  if(!loaded||term.length<2)return;
  const requestId=++revision;
  searches.set(requestId,{slot,term});
  request({op:'search',requestId,term});
 });
 name.addEventListener('change',()=>{
  clearVariant();
  if(!loaded||!name.value.trim())return;
  const requestId=++revision;
  inspections.set(requestId,{slot,name:name.value.trim()});
  request({op:'comparison-variant',slot,requestId,name:name.value.trim()});
  hint.textContent='Checking this exact source-defined variant…';
 });
 level.addEventListener('change',resetOutput);
 remove.addEventListener('click',()=>{
  if(cards.length<=2)return;
  section.remove();
  cards.splice(cards.indexOf(c),1);
  resetOutput();updateCardLabels();
 });
 updateCardLabels();
 return c;
}
const bySlot=slot=>cards.find(c=>c.slot===slot);
function restoreShared(){
 const raw=location.search;
 if(raw.length>1200){
  message('Oversized comparison URL ignored. Select weapons manually.',true);return;
 }
 const incoming=parseWeaponCompareCandidates(raw);
 if(incoming.status==='invalid'){
  message('Invalid candidate selection URL. Select two to four distinct catalog weapons.',true);
  $('wc-prefill-note').textContent='Candidate URL rejected. No source upgrade or weapon details were accepted.';
  return;
 }
 if(incoming.status==='ready'){
  if(incoming.stats)POWER_STATS.forEach((key,i)=>{statInputs[key].value=String(incoming.stats[i])});
  while(cards.length<incoming.names.length)createCard();
  cards.forEach((c,i)=>{
   c.name.value=incoming.names[i];
   c.hint.textContent='Catalog name only. Confirm the v1.17 source variant and reinforcement after loading.';
  });
  $('wc-prefill-note').textContent=incoming.names.length+' catalog candidate names received'+
   (incoming.stats?' with your five chosen stats.':' without player stats; the defaults below are illustrative.')+
   ' No affinity, upgrade level or AR was transferred. Click Load public v1.17 data, then verify exact variants.';
  message('Candidate names prefilled. Manually load the source and confirm each weapon before comparing.');
  return;
 }
 const p=new URLSearchParams(raw);
 const names=p.getAll('weapon'),levels=p.getAll('upgrade');
 if(!names.length)return;
 if(p.get('v')!=='1'||names.length<2||names.length>4||levels.length!==names.length||
   names.some(n=>!n||n.length>120)||levels.some(n=>!/^(?:0|[1-9][0-9]?)$/.test(n)||Number(n)>25)){
  message('Invalid comparison link was ignored. Select the weapons manually.',true);return;
 }
 const s=p.get('stats')?.split(',')??[];
 if(s.length!==5||s.some(n=>!/^(?:[1-9]|[1-9][0-9])$/.test(n))){
  message('Comparison link has invalid attributes and was ignored.',true);return;
 }
 const grip=p.get('grip');
 if(!['1h','2h'].includes(grip)){message('Unsupported comparison grip link.',true);return;}
 POWER_STATS.forEach((key,i)=>{statInputs[key].value=s[i]});
 $('wc-twohand').checked=grip==='2h';
 while(cards.length<names.length)createCard();
 cards.forEach((c,i)=>{
  c.name.value=names[i];c.pendingUpgrade=Number(levels[i]);
  c.hint.textContent='Restored choice; source verification requires your explicit load click.';
 });
 message('Shared configuration restored. Load v1.17 data explicitly, then click Compare.');
}
function describeAllRestored(){
 for(const c of cards){
  if(!c.name.value.trim())continue;
  const requestId=++revision;
  inspections.set(requestId,{slot:c.slot,name:c.name.value.trim()});
  request({op:'comparison-variant',slot:c.slot,requestId,name:c.name.value.trim()});
 }
}
function render(result){
 if(!result||!Array.isArray(result.rows)||result.rows.length!==cards.length)
  throw new RangeError('The worker returned an incomplete comparison.');
 const cells=(values,head=false)=>{
  const tr=document.createElement('tr');
  values.forEach((value,i)=>{
   const cell=document.createElement(i===0||head?'th':'td');
   if(i===0){cell.scope='row';cell.className='wc-metric';}
   else if(head)cell.scope='col';
   cell.textContent=String(value);tr.append(cell);
  });
  tbody.append(tr);
 };
 const rows=result.rows;
 const metric=(label,pick)=>cells([label,...rows.map(pick)]);
 cells(['Metric',...rows.map((r,i)=>String.fromCharCode(65+i)+': '+r.name+' +'+r.upgrade)],true);
 metric('Nominal total AR',r=>r.total);
 metric('Difference versus A',(_,i)=>result.deltaFromFirst[i]===0?'0':
  (result.deltaFromFirst[i]>0?'+':'')+result.deltaFromFirst[i]);
 for(const type of DAMAGE_TYPES)
  metric(type[0].toUpperCase()+type.slice(1)+' AR',r=>r.components[type]);
 metric('Requirements',r=>r.requirementsMet?'Met':'NOT MET: '+r.unmet.join(', '));
 metric('Reinforcement',r=>r.reinforcement+' +'+r.upgrade);
 metric('Weapon mechanics outside model',r=>r.scopeFlags.join(', ')||'Nominal AR only');
 $('wc-result-scope').textContent=(sourceType==='pinned'?
  'Pinned public v1.17 community parameters. ':'User-loaded, unreviewed parameters. ')+
  result.note;
 $('wc-result-basis').textContent='Shared build: '+
  POWER_STATS.map(k=>k.toUpperCase()+' '+result.stats[k]).join(' / ')+
  (result.twoHanded?' · Two-handed':' · One-handed')+
  '. Highest eligible nominal AR: '+(result.highestNominalEligible??'None meets requirements')+
  ' (not a verdict about real enemy damage).';
 output.hidden=false;
 confirmed=result;
 shareButton.disabled=false;
 message('Four-or-fewer weapon comparison calculated locally. No source data was uploaded.');
}
const selected=()=>{
 const result=[];
 for(const c of cards){
  if(!c.validName||c.validName!==c.name.value.trim()||c.level.disabled)
   throw new RangeError('Choose an exact weapon variant and its source-supported upgrade for all cards.');
  const upgrade=Number(c.level.value);
  if(!c.upgrades.includes(upgrade))
   throw new RangeError('Unsupported upgrade for '+c.validName+'.');
  result.push({name:c.validName,upgrade});
 }
 return result;
};
function beginSourceChange(){
 loaded=false;sourceType='';searches.clear();inspections.clear();resetOutput();
 for(const c of cards){if(c.validName&&c.upgrades.includes(Number(c.level.value)))c.pendingUpgrade=Number(c.level.value);c.validName=null;c.upgrades=[];c.level.replaceChildren();c.level.disabled=true;c.name.disabled=true;c.list.replaceChildren();}
 updateCardLabels();
}
function enableLoaded(){
 loaded=true;
 for(const c of cards)c.name.disabled=false;
 updateCardLabels();
 describeAllRestored();
}
try{worker=new Worker(new URL('./ar-workbench-worker.mjs',import.meta.url),{type:'module'})}
catch(error){
 sourceButton.disabled=true;
 sourceStatus.textContent='Local browser Worker unavailable: '+error.message;
}
worker?.addEventListener('message',event=>{
 const m=event.data??{};
 if(m.op==='error'){
  if(m.phase==='load'){
   if(m.requestId!==sourceJob)return;
   loaded=false;sourceButton.disabled=false;
   sourceStatus.textContent='Source rejected: '+m.message;message(m.message,true);return;
  }
  if(m.phase==='comparison-variant'){
   const pending=inspections.get(m.requestId);inspections.delete(m.requestId);
   const c=bySlot(pending?.slot);
   if(c&&c.name.value.trim()===pending.name)c.hint.textContent='Unavailable: '+m.message;
   return;
  }
  if(m.phase==='comparison-multiple'&&m.requestId===pendingResult){
   resetOutput();message('Comparison blocked: '+m.message,true);return;
  }
  message('Source operation failed: '+m.message,true);return;
 }
 if(m.op==='loaded'){
  if(m.requestId!==sourceJob)return;
  sourceStatus.textContent='Loaded '+m.count.toLocaleString('en-US')+
   ' exact source variant records. Numerical results are not game-client certified.';
  sourceButton.disabled=false;enableLoaded();return;
 }
 if(m.op==='search-results'){
  const pending=searches.get(m.requestId);searches.delete(m.requestId);
  const c=bySlot(pending?.slot);
  if(!c||c.name.value.trim()!==pending.term)return;
  c.list.replaceChildren();
  for(const name of m.result.names){
   const option=document.createElement('option');option.value=name;c.list.append(option);
  }
  c.hint.textContent=m.result.matches+' matching source variants; '+
   m.result.names.length+' suggestions shown. Select the exact name.';
  return;
 }
 if(m.op==='comparison-variant-result'){
  const pending=inspections.get(m.requestId);inspections.delete(m.requestId);
  const c=bySlot(pending?.slot);
  if(!c||c.name.value.trim()!==pending.name)return;
  c.validName=pending.name;c.upgrades=[...m.result.upgrades];
  c.level.replaceChildren();
  for(const upgrade of c.upgrades){
   const option=document.createElement('option');
   option.value=String(upgrade);option.textContent='+'+upgrade;
   c.level.append(option);
  }
  c.level.disabled=false;
  if(c.upgrades.includes(c.pendingUpgrade))c.level.value=String(c.pendingUpgrade);
  else if(c.upgrades.includes(0))c.level.value='0';
  delete c.pendingUpgrade;
  c.hint.textContent=m.result.family+' · '+m.result.reinforcement+
   ' · '+c.upgrades.length+' source-defined upgrade levels. '+
   (m.result.scopeFlags.length?'Excluded mechanics: '+m.result.scopeFlags.join(', '):'Nominal AR only.');
  return;
 }
 if(m.op==='comparison-multiple-result'&&m.requestId===pendingResult){
  try{render(m.result)}catch(error){resetOutput();message(error.message,true)}
 }
});
sourceButton?.addEventListener('click',async()=>{
 if(!worker)return;
 const job=++sourceJob;
 sourceController?.abort();sourceController=new AbortController();
 beginSourceChange();
 sourceButton.disabled=true;sourceStatus.textContent='Fetching pinned text data after your click…';
 try{
  const {text,summary}=await downloadV117Source(fetch,{signal:sourceController.signal});
  if(job!==sourceJob)return;
  if(summary.entries!==3296)throw new Error('Unexpected source coverage.');
  sourceType='pinned';
  request({op:'load',requestId:job,text,version:'v1.17',reference:V117_PROVENANCE});
  sourceStatus.textContent='Valid JSON fetched; loading '+summary.entries+' entries into a local browser Worker…';
 }catch(error){
  if(job!==sourceJob)return;
  sourceButton.disabled=false;sourceStatus.textContent='Unable to load source: '+error.message;
  message(error.message,true);
 }
});
$('wc-load-local').addEventListener('click',async()=>{
 if(!worker)return;
 const file=$('wc-local-file').files?.[0];
 if(!file||file.size<1||file.size>16000000){message('Choose a nonempty JSON file up to 16 MB.',true);return;}
 const job=++sourceJob;sourceController?.abort();beginSourceChange();sourceButton.disabled=true;
 sourceStatus.textContent='Reading local JSON in this browser…';
 try{
  const text=await file.text();
  if(job!==sourceJob)return;
  sourceType='local';
  request({op:'load',requestId:job,text,version:'local-unverified',reference:'User-provided local JSON; rights and game accuracy not validated'});
 }catch(error){
  if(job!==sourceJob)return;
  sourceButton.disabled=false;sourceStatus.textContent='Local source rejected: '+error.message;message(error.message,true);
 }
});
addButton.addEventListener('click',()=>{createCard();resetOutput();});
compareButton.addEventListener('click',()=>{
 try{
  const selections=selected();
  resetOutput();
  pendingResult=++revision;
  request({op:'comparison-multiple',requestId:pendingResult,
   selections,stats:stats(),twoHanded:$('wc-twohand').checked});
  message('Calculating 2–4 exact source variants…');
 }catch(error){resetOutput();message(error.message,true)}
});
shareButton.addEventListener('click',async()=>{
 if(!confirmed)return;
 const p=new URLSearchParams();
 p.set('v','1');
 p.set('stats',POWER_STATS.map(k=>confirmed.stats[k]).join(','));
 p.set('grip',confirmed.twoHanded?'2h':'1h');
 for(const r of confirmed.rows){p.append('weapon',r.name);p.append('upgrade',String(r.upgrade))}
 const url=location.origin+location.pathname+'?'+p;
 shareLink.value=url;
 try{
  if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable');
  await navigator.clipboard.writeText(url);
  message('Comparison configuration copied. The recipient still needs to load the source.');
 }catch{
  shareLink.focus();shareLink.select();
  message('Select and copy the comparison URL. No source data is included.');
 }
});
for(const input of Object.values(statInputs))input.addEventListener('input',resetOutput);
$('wc-twohand').addEventListener('change',resetOutput);
$('wc-source-link').href=V117_SOURCE_PAGE;
createCard();createCard();restoreShared();updateCardLabels();
