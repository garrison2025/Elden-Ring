import {ENEMY_TYPES} from './damage-reference-model.mjs';
import {parseEnemyProfiles,validateEnemyProfiles,analyzeEnemyWeakness} from './enemy-profile-library.mjs';
const $=id=>document.getElementById(id);
const root=$('enemy-profile-library');
if(root){
 let profiles=[],revision=0;
 const status=$('enemy-profile-status'),select=$('enemy-profile-select'),out=$('enemy-profile-results');
 const say=(text,bad=false)=>{status.textContent=text;status.dataset.state=bad?'error':'ready';};
 const clear=()=>{out.hidden=true;$('enemy-profile-rows').replaceChildren();};
 const get=()=>profiles.find(p=>p.id===select.value);
 const snapshot=()=>Object.fromEntries(ENEMY_TYPES.map(k=>[k,{defense:Number($('damage-def-'+k).value),negation:Number($('damage-neg-'+k).value)}]));
 const selectedSnapshot=()=>{if(ENEMY_TYPES.some(k=>!$('damage-def-'+k).value.trim()||!$('damage-neg-'+k).value.trim()))throw Error('Complete all eight enemy fields before saving.');return snapshot();};
 $('enemy-profile-file').addEventListener('change',async()=>{
  const job=++revision;profiles=[];select.replaceChildren(new Option('Choose a profile',''));select.disabled=true;$('enemy-profile-apply').disabled=true;clear();
  const file=$('enemy-profile-file').files?.[0];if(!file)return;
  try{
   if(file.size>500000)throw Error('Profile JSON exceeds 500 kB.');
   const parsed=parseEnemyProfiles(await file.text());if(job!==revision)return;
   profiles=parsed;for(const p of parsed)select.add(new Option(p.name+' · '+p.phase+' · '+p.journey,p.id));
   select.disabled=false;say(parsed.length+' local profiles loaded; select one and explicitly apply it.');
  }catch(e){if(job===revision)say(e.message,true);}
 });
 select.addEventListener('change',()=>{clear();$('enemy-profile-apply').disabled=!get();const p=get();if(p)say(p.name+' · '+p.phase+' · '+p.journey+' · user-supplied source: '+p.source);});
 $('enemy-profile-apply').addEventListener('click',()=>{
  const p=get();if(!p)return;clear();
  for(const k of ENEMY_TYPES){$('damage-def-'+k).value=p.enemy[k].defense;$('damage-neg-'+k).value=p.enemy[k].negation;}
  $('damage-def-physical').dispatchEvent(new Event('input',{bubbles:true}));
  $('enemy-profile-name').value=p.name;$('enemy-profile-phase').value=p.phase;$('enemy-profile-journey').value=p.journey;$('enemy-profile-source').value=p.source;
  say('Applied local profile '+p.name+' · '+p.phase+' · '+p.journey+'. Values are not independently verified.');
 });
 $('enemy-profile-analyze').addEventListener('click',()=>{
  clear();try{
   const result=analyzeEnemyWeakness({id:'manual',name:'Current manual target',phase:'User-entered',journey:'User-entered',source:'Current manual inputs',enemy:selectedSnapshot()},Number($('enemy-profile-ar').value));
   for(const row of result.rows){const tr=document.createElement('tr');for(const value of [row.channel,row.defense,row.negation+'%',row.modeledHit.toFixed(2)]){const td=document.createElement('td');td.textContent=String(value);tr.append(td);} $('enemy-profile-rows').append(tr);}
   out.hidden=false;say(result.note);
  }catch(e){say(e.message,true);}
 });
 $('enemy-profile-export').addEventListener('click',()=>{
  try{
   const profile={id:'manual-'+Date.now(),name:$('enemy-profile-name').value,phase:$('enemy-profile-phase').value,journey:$('enemy-profile-journey').value,source:$('enemy-profile-source').value,enemy:selectedSnapshot()};
   const normalized=validateEnemyProfiles({schemaVersion:1,profiles:[profile]});
   const blob=new Blob([JSON.stringify({schemaVersion:1,profiles:normalized},null,2)],{type:'application/json'});
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='elden-ring-enemy-profile.json';a.click();URL.revokeObjectURL(a.href);
   say('Exported current inputs as a user-labelled profile, not certified game data.');
  }catch(e){say(e.message,true);}
 });
 const invalidate=()=>{clear();$('enemy-profile-source').value='Manual inputs; values may differ from any previously selected profile';say('Manual target values changed; re-run weakness analysis. Imported names are not proof of current values.');};
 $('damage-enemy-fields').addEventListener('input',invalidate);
 $('damage-enemy-fields').addEventListener('change',invalidate);
 $('damage-reset-enemy').addEventListener('click',invalidate);
 $('enemy-profile-ar').addEventListener('input',clear);
}
