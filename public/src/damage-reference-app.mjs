import {estimateFirstStatusProc,STATUS_FAMILIES} from './damage-status-buildup.mjs';
import {parseDamageHandoffContext,makeReturnToArUrl,appendDamageHandoffContext}
 from './damage-ar-handoff.mjs';
import {SPECIAL_TALISMAN_EFFECTS,calculateSituationalEquipmentEffects,previewSpecialDamage} from './damage-special-effects.mjs';
import {compareV117FourUchiActionHits} from './v117-four-uchi-real-moves.mjs';
import {auditV117FourActionRounding} from './damage-v117-four-action-rounding-audit.mjs';
import {getV117SourceDamageReactivityEvidence} from './damage-v117-source-reactivity.mjs';
import {makeObservedUchigatanaArQuickStart,makeObservedUchigatanaActionQuickStart} from './damage-reviewed-quickstart.mjs';
import {calculateManualMoveSequence} from './damage-moveset-sequence.mjs';
import {parseMoveProfile} from './move-profile.mjs';
import {calculateFirstProcHitTimeline} from './damage-first-proc-timeline.mjs';
import {buildRepeatingThrustMove,BLOOD_RESISTANCE_CORRECTIONS}
 from './damage-sourced-status-presets.mjs';
import {BOSS_BLEED_REFERENCES,resolveBossBleedReference}
 from './damage-boss-bleed-references.mjs';
import {estimateBossFirstBloodHits} from './damage-boss-first-hit-quick.mjs';
import {estimateBossVariableBloodHits,proposeRepeatingThrustPattern}
 from './damage-boss-hit-pattern.mjs';
import {readBossBloodRoute,makeBossBloodRouteUrl} from './boss-blood-route.mjs';
import {SOURCED_WEAPON_BASE_BLOOD,resolveSourcedWeaponBaseBlood,suggestSourcedWeaponBaseBlood}
 from './damage-sourced-weapon-blood.mjs';
import {exactPublicUchigatanaDamage} from './tarnished-v117-scoped-reference-scenes.mjs';
import {DAMAGE_TYPES,ENEMY_TYPES,calculateManualDamage} from './damage-reference-model.mjs';
import {compareSingleDefenseAxis} from './damage-defense-axis.mjs';
import {compareManualDamageTargets} from './damage-two-target-compare.mjs';
const $=id=>document.getElementById(id);
const labels={physical:'Physical',strike:'Strike',slash:'Slash',pierce:'Thrust',magic:'Magic',fire:'Fire',lightning:'Lightning',holy:'Holy'};
const fmt=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:3});
const feedback=(s,error=false)=>{const el=$('damage-feedback');el.textContent=s;el.dataset.state=error?'error':'ready'};
const make=(tag,parent)=>{const el=document.createElement(tag);parent.append(el);return el};
const numeric=(parent,id,value,min,max,step='0.001')=>{
 const inp=make('input',parent);
 Object.assign(inp,{id,type:'number',value:String(value),min:String(min),max:String(max),step});
 inp.inputMode='decimal';
 return inp;
};
// Shared URL values can be changed by anyone: this is a context label, never
// an authenticated proof of a dataset or source-verified combat result.
let linkedArContext=null;
let linkedAttackSnapshot=null;
const contextCard=$('damage-ar-context');
function forgetLinkedArContext(){
 linkedArContext=null;linkedAttackSnapshot=null;
 contextCard.hidden=true;
}
function visibleLinkedArContext(){
 const context=parseDamageHandoffContext(location.search);
 if(!context){forgetLinkedArContext();return;}
 const inputs=Object.fromEntries(DAMAGE_TYPES.map(key=>[
  key,$('damage-attack-'+key).value]));
 const query=new URLSearchParams(location.search);
 if(DAMAGE_TYPES.some(key=>inputs[key]!==query.get(key))){
  forgetLinkedArContext();return;
 }
 linkedArContext=context;linkedAttackSnapshot={...inputs};
 $('damage-ar-context-summary').textContent=context.weapon+' · '+context.variant+
  ' · +'+context.upgrade+' · '+(context.grip==='2h'?'Two-handed':'One-handed');
 $('damage-ar-context-stats').textContent=['STR','DEX','INT','FAI','ARC']
  .map((key,i)=>key+' '+context.stats[i]).join(' · ');
 $('damage-ar-context-return').href=makeReturnToArUrl(location.href,context);
 contextCard.hidden=false;
}
const linkedArStillSame=()=>linkedArContext&&linkedAttackSnapshot&&
 DAMAGE_TYPES.every(key=>$('damage-attack-'+key).value===linkedAttackSnapshot[key]);
const attackRow=$('damage-attack-fields');
for(const key of DAMAGE_TYPES){
 const label=make('label',attackRow);label.className='field';label.textContent=labels[key]+' AR';
 numeric(label,'damage-attack-'+key,key==='physical'?500:0,0,10000);
}
const tbody=$('damage-enemy-fields');
for(const key of ENEMY_TYPES){
 const tr=make('tr',tbody);
 make('th',tr).textContent=labels[key];
 const d=make('td',tr),n=make('td',tr);
 numeric(d,'damage-def-'+key,100,0,100000).setAttribute('aria-label',labels[key]+' defense');
 numeric(n,'damage-neg-'+key,0,-100,100).setAttribute('aria-label',labels[key]+' damage negation percent');
}
const config=()=>({
 attack:Object.fromEntries(DAMAGE_TYPES.map(key=>[key,$('damage-attack-'+key).value])),
 physicalType:$('damage-physical-type').value,
 enemy:Object.fromEntries(ENEMY_TYPES.map(key=>[key,{
  defense:$('damage-def-'+key).value,negation:$('damage-neg-'+key).value
 }])),
 motionValue:$('damage-mv').value,
 damageMultiplier:$('damage-buff').value,
 afterNegationMultiplier:$('damage-post-buff').value,
 attacksPerSecond:$('damage-aps').value
});

/* This one-field test is deliberately narrower than the independent full
 * two-target comparison. It never fetches data, changes base values or creates
 * an evidence certification. All untrusted text goes through textContent.
 */
const axisChannel=$('damage-axis-channel'),axisAlternative=$('damage-axis-alternative');
const axisFeedback=$('damage-axis-feedback'),axisResults=$('damage-axis-results');
function invalidateDefenseAxis(){
 axisResults.hidden=true;$('damage-axis-rows').replaceChildren();
 for(const id of ['damage-axis-before','damage-axis-after','damage-axis-delta'])$(id).textContent='—';
 axisFeedback.dataset.state='unverified';
 axisFeedback.textContent='Inputs changed or not yet compared. Press Compare one defense change for a fresh local-model prediction; no game-client measurement is implied.';
}
$('damage-axis-run').addEventListener('click',()=>{
 invalidateDefenseAxis();
 try{
  const comparison=compareSingleDefenseAxis(config(),{
   channel:axisChannel.value,alternativeDefense:axisAlternative.value
  });
  $('damage-axis-before').textContent=fmt(comparison.baselineHit);
  $('damage-axis-after').textContent=fmt(comparison.alternativeHit);
  $('damage-axis-delta').textContent=compareDelta(comparison.deltaHit);
  $('damage-axis-context').textContent=
   'Only enemy '+labels[comparison.channel]+' Defense '+fmt(comparison.originalDefense)+
   ' → '+fmt(comparison.alternativeDefense)+'. Physical attack style: '+
   labels[comparison.physicalStyle]+'. All current AR, MV, negation, buff and speed inputs are held fixed. '+comparison.note;
  for(const row of comparison.rows){
   const tr=make('tr',$('damage-axis-rows'));
   for(const [i,value] of [labels[row.type],labels[row.defenseType],
    fmt(row.attackRating),fmt(row.baselineHit),fmt(row.variantHit),compareDelta(row.delta)].entries()){
    const cell=make(i===0?'th':'td',tr);
    if(i===0)cell.scope='row';
    cell.textContent=value;
   }
  }
  axisResults.hidden=false;
  axisFeedback.dataset.state=comparison.active?'ready':'unverified';
  axisFeedback.textContent=comparison.active?
   'LOCAL MODEL ONLY: changing '+labels[comparison.channel]+' Defense predicts '+
    compareDelta(comparison.deltaHit)+' damage per hit. This is NOT current-game verification.':
   'INACTIVE CHANNEL: this attack uses no nonzero AR from '+labels[comparison.channel]+
    '. No change is expected in this local model; source website inputs are NOT certified.';
 }catch(error){
  axisFeedback.dataset.state='error';
  axisFeedback.textContent='Single-axis comparison unavailable: '+error.message;
 }
});
for(const input of [axisChannel,axisAlternative]){
 input.addEventListener('change',invalidateDefenseAxis);
 input.addEventListener('input',invalidateDefenseAxis);
}

// Explicit two-target comparison. Unlike the named-boss BLOOD-only picker,
// there is intentionally no defense/negation preset, auto-fill or boss identity.
const secondEnemyBody=$('damage-target-b-fields');
for(const key of ENEMY_TYPES){
 const tr=make('tr',secondEnemyBody);
 const heading=make('th',tr);heading.scope='row';heading.textContent=labels[key];
 const defense=make('td',tr),negation=make('td',tr);
 const d=numeric(defense,'damage-b-def-'+key,'',0,100000);
 const n=numeric(negation,'damage-b-neg-'+key,'',-100,100);
 d.setAttribute('aria-label','Target B '+labels[key]+' defense');
 n.setAttribute('aria-label','Target B '+labels[key]+' damage negation percent');
}
const secondEnemy=()=>Object.fromEntries(ENEMY_TYPES.map(key=>[
 key,{defense:$('damage-b-def-'+key).value,negation:$('damage-b-neg-'+key).value}
]));
const invalidateTargetComparison=()=>{
 $('damage-target-results').hidden=true;
 $('damage-target-result-rows').replaceChildren();
 for(const id of ['damage-target-a-hit','damage-target-b-hit',
  'damage-target-hit-delta','damage-target-dps-delta'])$(id).textContent='—';
 $('damage-target-feedback').dataset.state='unverified';
 $('damage-target-feedback').textContent='Inputs changed. Compare again to see the current two-target damage estimate.';
};
const compareDelta=value=>(value>0?'+':'')+fmt(value);
function showTargetComparison(){
 invalidateTargetComparison();
 try{
  const result=compareManualDamageTargets(config(),secondEnemy());
  $('damage-target-a-hit').textContent=fmt(result.targetA.damagePerHit);
  $('damage-target-b-hit').textContent=fmt(result.targetB.damagePerHit);
  $('damage-target-hit-delta').textContent=compareDelta(result.deltaBMinusA);
  $('damage-target-dps-delta').textContent=compareDelta(result.dpsDeltaBMinusA);
  $('damage-target-shared-basis').textContent='Same weapon AR across both targets · '+
   'MV '+result.shared.motionValue+'% · physical hit '+result.shared.physicalType+
   ' · pre-defense ×'+result.shared.damageMultiplier+
   ' · post-negation ×'+result.shared.afterNegationMultiplier+
   ' · manually entered attacks/s '+result.shared.attacksPerSecond+'.';
  const table=$('damage-target-result-rows');
  for(const part of result.perType){
   const tr=make('tr',table);
   const parts=[labels[part.type]+
      (part.type==='physical'?' ('+labels[part.defenseType]+')':''),
    fmt(part.attackRating),fmt(part.targetA.afterNegation),
    fmt(part.targetB.afterNegation),compareDelta(part.deltaBMinusA)];
   for(const [i,value] of parts.entries()){
    const cell=make(i===0?'th':'td',tr);
    if(i===0)cell.scope='row';
    cell.textContent=value;
   }
  }
  $('damage-target-caveat').textContent=result.note;
  $('damage-target-results').hidden=false;
  $('damage-target-feedback').dataset.state='ready';
  $('damage-target-feedback').textContent='Calculated two explicitly entered target profiles in this browser. '+
   'No actual boss or current-game damage values were asserted.';
 }catch(error){
  $('damage-target-feedback').dataset.state='error';
  $('damage-target-feedback').textContent='Comparison unavailable: '+error.message+
   ' Supply complete valid Target B fields (no guessed defaults).';
 }
}
$('damage-target-copy').addEventListener('click',()=>{
 for(const key of ENEMY_TYPES){
  $('damage-b-def-'+key).value=$('damage-def-'+key).value;
  $('damage-b-neg-'+key).value=$('damage-neg-'+key).value;
 }
 invalidateTargetComparison();
 $('damage-target-feedback').textContent=
  'Copied Target A numbers into Target B as editable MANUAL inputs. No second target was identified or verified. Edit B and click Compare.';
});
secondEnemyBody.addEventListener('input',invalidateTargetComparison);
secondEnemyBody.addEventListener('change',invalidateTargetComparison);
$('damage-target-run').addEventListener('click',showTargetComparison);

const specialGroup=$('damage-special-talisman-options');
const specialTalCheckboxes=new Map();
for(const item of SPECIAL_TALISMAN_EFFECTS){
 const label=make('label',specialGroup);
 label.className='damage-special-option';
 const checkbox=make('input',label);
 checkbox.type='checkbox';checkbox.value=item.id;checkbox.dataset.effectId=item.id;
 specialTalCheckboxes.set(item.id,checkbox);
 label.append(document.createTextNode(' '+item.name));
 const cap=make('small',label);cap.textContent=item.consecutive?' · successive-hit tier':
 item.procTriggered?' · confirmed recent status proc':
 ' · '+Math.round((item.pve-1)*1000)/10+'% PvE';
}
const specialParams=()=>{
 const c=config(),attackKind=$('damage-special-kind').value;
 return{talismans:[...specialTalCheckboxes].filter(([,x])=>x.checked).map(([id])=>id),
  chestArmor:$('damage-special-chest').value,headArmor:$('damage-special-head').value,
  poisonedHandInActiveSlot:$('damage-special-poisoned-hand').checked,
  bloodProcConfirmed:$('damage-special-blood-confirmed').checked,
  poisonOrRotProcConfirmed:$('damage-special-poison-confirmed').checked,
  bloodSecondsElapsed:$('damage-special-blood-confirmed').checked?
   ($('damage-special-blood-elapsed').value.trim()===''?null:Number($('damage-special-blood-elapsed').value)):null,
  poisonSecondsElapsed:$('damage-special-poison-confirmed').checked?
   ($('damage-special-poison-elapsed').value.trim()===''?null:Number($('damage-special-poison-elapsed').value)):null,
  auraBuff:$('damage-special-aura').value,bodyBuff:$('damage-special-body').value,attackKind,
  pvp:$('damage-special-pvp').value==='pvp',
  twoHanded:$('damage-special-twohand').checked,
  pairedStance:$('damage-special-paired').checked,
  charged:$('damage-special-charged').checked,
  fullHp:$('damage-special-fullhp').checked,
  spellName:$('damage-special-spell').value,
  holyDamage:Number(c.attack.holy)>0,
  consecutiveTier:Number($('damage-special-tier').value),
  thornyActive:$('damage-special-thorny').checked,
  arIncludesMillicentDexBonus:$('damage-special-millicent-dex').checked
 };
};
function renderSpecial(base){
 const status=$('damage-special-status'),details=$('damage-special-breakdown');
 details.replaceChildren();
 for(const k of ['damage-special-hit','damage-special-dps'])$(k).textContent='—';
 $('damage-special-factor').textContent='×—';
 status.dataset.state='unverified';
 try{
  const effects=calculateSituationalEquipmentEffects(specialParams());
  const preview=previewSpecialDamage(base,effects);
  if(effects.triggered.active.length||effects.triggered.inactive.length){
   const p=make('p',details);
   p.textContent='Timed status effects: '+effects.triggered.active.length+
    ' active, '+effects.triggered.inactive.length+' inactive. '+
    'A status threshold estimate never confirms an actual proc.';
  }
  if(effects.successive.active.length||effects.successive.unverified.length||
    effects.successive.inactive.length){
   const p=make('p',details);
   p.textContent='Consecutive-hit tier: '+effects.successive.tier+'. '+effects.successive.note;
  }
  $('damage-special-factor').textContent='×'+effects.knownMultiplier.toFixed(5).replace(/0+$/,'').replace(/\.$/,'');
  if(preview.damagePerHit!==null){
   $('damage-special-hit').textContent=fmt(preview.damagePerHit);
   $('damage-special-dps').textContent=fmt(preview.estimatedDps);
  }
  if(effects.hasChannelSpecificBuff){
   const cells=make('p',details);
   cells.textContent='Channel-specific factors: '+
    ['physical','magic','fire','lightning','holy']
     .map(k=>k+' ×'+effects.channelMultipliers[k]).join(' · ');
  }
  status.dataset.state=preview.damagePerHit===null?'error':'ready';
  status.textContent=(effects.active.length?effects.active.length+' active':'No active bonus')+
   ' · '+effects.inactive.length+' inactive · '+effects.unverified.length+' unresolved. '+
   preview.caveat;
  const section=(title,rows,label)=>{
   if(!rows.length)return;
   const h=make('h4',details);h.textContent=title;
   const ul=make('ul',details);
   for(const entry of rows){
    const li=make('li',ul);
    li.append(document.createTextNode(entry.name+(label?' · ×'+entry.multiplier:'')+
     (entry.reason?' · '+entry.reason:'')));
    if(entry.source){
     li.append(document.createTextNode(' · '));
     const a=make('a',li);a.href=entry.source;
     a.textContent='Source';a.target='_blank';a.rel='noopener noreferrer';
    }
   }
  };
  section('Applied under these declared conditions',effects.active,true);
  section('Equipped but inactive',effects.inactive,false);
  section('Not safely modeled — adjusted totals withheld',effects.unverified,false);
 }catch(e){
  status.dataset.state='error';status.textContent='Special-effect preview rejected: '+e.message;
 }
}
function render(){
 invalidateTargetComparison();
 invalidateDefenseAxis();
 const type=$('damage-physical-type').value;
 const selected=type==='physical'?'generic Physical':labels[type];
 $('damage-physical-defense-routing').textContent='Physical AR uses the '+selected+
  ' defense and negation inputs for the selected attack style (manually entered '+
  $('damage-def-'+type).value+' / '+$('damage-neg-'+type).value+'%). '+
  (type==='physical'?'':'Changing generic Physical defense does NOT change this '+labels[type]+' attack while its own defense stays fixed. ')+
  'Magic, Fire, Lightning and Holy AR use their own independent channels. '+
  'The attack type is NOT inferred from a weapon name or AR handoff.';
 $('damage-results').replaceChildren();
 try{
  const r=calculateManualDamage(config());
  $('damage-total').textContent=fmt(r.damagePerHit);
  $('damage-dps').textContent=fmt(r.estimatedDps);
  $('damage-before').textContent=fmt(r.beforeDefense);
  for(const part of r.perType){
   if(!part.attackRating)continue;
   const tr=make('tr',$('damage-results'));
   for(const txt of [labels[part.type]+(part.type==='physical'?' ('+labels[part.defenseType]+')':''),
    fmt(part.afterDefense),fmt(part.afterNegation)])
    make('td',tr).textContent=txt;
  }
  $('damage-caveat').textContent='Per-type defense is resolved before enemy negation. '+
   'Estimated DPS uses only your entered hit rate; it does not infer real animations or status buildup.';
  renderSpecial(r);
  feedback('Calculated locally using manually entered or URL-supplied values. '+r.caveat);
 }catch(error){
  $('damage-total').textContent='—';$('damage-dps').textContent='—';$('damage-before').textContent='—';
  $('damage-caveat').textContent='No damage estimate is published for invalid or missing values.';
  $('damage-special-factor').textContent='×—';
  $('damage-special-hit').textContent='—';$('damage-special-dps').textContent='—';
  $('damage-special-status').textContent='Base inputs invalid; no special preview.';
  $('damage-special-status').dataset.state='error';
  feedback(error.message,true);
 }
}
function restoreFromUrl(){
 const params=new URLSearchParams(location.search);
 if(![...params].length)return;
 if(location.search.length>1800){
  feedback('Oversized scenario URL ignored; edit values manually.',true);return;
 }
 const arValues={};
 for(const key of DAMAGE_TYPES){
  const value=params.get(key);
  if(value===null)continue;
  if(!/^(?:\d+(?:\.\d{1,3})?|\.\d{1,3})$/.test(value)||Number(value)>10000){
   feedback('Invalid shared Attack Rating; URL values were ignored.',true);
   return;
  }
  arValues[key]=value;
 }
 const found=Object.keys(arValues).length;
 // A partial shared scenario is not the fictional demo: missing channels
 // mean zero, particularly when a magic-only weapon omitted Physical AR.
 if(found)for(const key of DAMAGE_TYPES)
  $('damage-attack-'+key).value=arValues[key]??'0';
 const type=params.get('type');
 if(['physical','strike','slash','pierce'].includes(type))
  $('damage-physical-type').value=type;
 for(const key of ENEMY_TYPES){
  const d=params.get('d_'+key),n=params.get('n_'+key);
  if(d!==null&&/^\d+(?:\.\d{1,3})?$/.test(d)&&Number(d)<=100000)
   $('damage-def-'+key).value=d;
  if(n!==null&&/^-?\d+(?:\.\d{1,3})?$/.test(n)&&
   Number(n)>=-100&&Number(n)<=100)
   $('damage-neg-'+key).value=n;
 }
 for(const [param,id,max] of [['mv','damage-mv',500],
  ['buff','damage-buff',5],['post','damage-post-buff',5],['aps','damage-aps',20]]){
  const v=params.get(param);
  if(v!==null&&/^\d+(?:\.\d{1,3})?$/.test(v)&&Number(v)<=max)
   $(id).value=v;
 }
 // Bounded equipment-only handoff: all entries must be from our known IDs.
 const ids=params.get('special');
 if(ids!==null&&ids.length<=100){
  const parts=ids?ids.split(','):[];
  if(parts.length<=4&&new Set(parts).size===parts.length&&
   parts.every(x=>specialTalCheckboxes.has(x)))
   for(const id of parts)specialTalCheckboxes.get(id).checked=true;
 }
 const aura=params.get('saura'),body=params.get('sbody');
 if(['','vow-incantation','vow-skill'].includes(aura))$('damage-special-aura').value=aura;
 if(['','flame-grant','exalted-flesh'].includes(body))$('damage-special-body').value=body;
 const tier=params.get('stier');
 if(['0','1','2','3'].includes(tier))$('damage-special-tier').value=tier;
 if(params.get('sthorny')==='1')$('damage-special-thorny').checked=true;
 if(params.get('smildex')==='1')$('damage-special-millicent-dex').checked=true;
 const head=params.get('shead');
 if(['','white-mask','mushroom-crown'].includes(head))$('damage-special-head').value=head;
 if(params.get('sphand')==='1')$('damage-special-poisoned-hand').checked=true;
 // The URL can carry a user-confirmed actual event and elapsed time, but
 // NEVER infer activation from status estimator fields or equipment alone.
 const getElapsed=(flag,t,id,field)=>{
  if(params.get(flag)!=='1')return;
  const raw=params.get(t);
  if(raw===null||!/^(?:\d+(?:\.\d{1,3})?|\.\d{1,3})$/.test(raw)||
   Number(raw)>300)return;
  $(id).checked=true;$(field).value=raw;
 };
 getElapsed('sbproc','sbtime','damage-special-blood-confirmed','damage-special-blood-elapsed');
 getElapsed('spproc','sptime','damage-special-poison-confirmed','damage-special-poison-elapsed');
 const chest=params.get('sarmor');
 if(chest===null||['','raptor','gravebird'].includes(chest))$('damage-special-chest').value=chest??'';
 const skind=params.get('sattack');
 if(['normal','jump','charged-heavy','skill','sorcery','incantation'].includes(skind))
  $('damage-special-kind').value=skind;
 const mode=params.get('spvp');if(mode==='pve'||mode==='pvp')$('damage-special-pvp').value=mode;
 for(const [key,id] of [['stwo','damage-special-twohand'],['spaired','damage-special-paired'],
  ['sfull','damage-special-fullhp'],['scharged','damage-special-charged']]){
  if(params.get(key)==='1')$(id).checked=true;
 }
 const sspell=params.get('sspell');
 if(['Comet','Magic Glintblade','Night Comet'].includes(sspell))$('damage-special-spell').value=sspell;
 if(found>0)
  $('damage-handoff-status').textContent=found+' Attack Rating channels supplied; '+
   (5-found)+' unspecified channels set to zero. Values are editable and a shared URL is not authenticated proof of v1.17 results.';
}
$('damage-reset-enemy').addEventListener('click',()=>{
 for(const key of ENEMY_TYPES){$('damage-def-'+key).value='100';$('damage-neg-'+key).value='0';}
 render();
});
$('damage-calculate').addEventListener('click',render);
specialGroup.addEventListener('change',render);
for(const id of ['damage-special-kind','damage-special-pvp','damage-special-spell',
 'damage-special-aura','damage-special-body','damage-special-chest','damage-special-twohand','damage-special-paired',
 'damage-special-fullhp','damage-special-charged',
 'damage-special-tier','damage-special-thorny','damage-special-millicent-dex',
 'damage-special-head','damage-special-poisoned-hand',
 'damage-special-blood-confirmed','damage-special-poison-confirmed',
 'damage-special-blood-elapsed','damage-special-poison-elapsed'])
 $(id).addEventListener('change',render);
for(const parent of [attackRow,tbody]){
 parent.addEventListener('input',render);
 parent.addEventListener('change',render);
}
attackRow.addEventListener('input',()=>{
 if(!linkedArStillSame())forgetLinkedArContext();
});
attackRow.addEventListener('change',()=>{
 if(!linkedArStillSame())forgetLinkedArContext();
});
for(const id of ['damage-physical-type','damage-mv','damage-buff','damage-post-buff','damage-aps']){
 $(id).addEventListener('change',render);
 $(id).addEventListener('input',render);
}
$('damage-copy').addEventListener('click',async()=>{
 try{
  calculateManualDamage(config()); // Invalid scenarios are not shared.
  const c=config(),url=new URL(location.pathname,location.origin);
  for(const key of DAMAGE_TYPES)url.searchParams.set(key,c.attack[key]);
  url.searchParams.set('type',c.physicalType);
  for(const key of ENEMY_TYPES){
   url.searchParams.set('d_'+key,c.enemy[key].defense);
   url.searchParams.set('n_'+key,c.enemy[key].negation);
  }
  url.searchParams.set('mv',c.motionValue);
  url.searchParams.set('buff',c.damageMultiplier);
  url.searchParams.set('post',c.afterNegationMultiplier);
  url.searchParams.set('aps',c.attacksPerSecond);
  const sp=specialParams();
  if(sp.talismans.length)url.searchParams.set('special',sp.talismans.join(','));
  if(sp.chestArmor)url.searchParams.set('sarmor',sp.chestArmor);
  if(sp.headArmor)url.searchParams.set('shead',sp.headArmor);
  if(sp.poisonedHandInActiveSlot)url.searchParams.set('sphand','1');
  if(sp.bloodProcConfirmed){
   url.searchParams.set('sbproc','1');
   url.searchParams.set('sbtime',String(sp.bloodSecondsElapsed));
  }
  if(sp.poisonOrRotProcConfirmed){
   url.searchParams.set('spproc','1');
   url.searchParams.set('sptime',String(sp.poisonSecondsElapsed));
  }
  if(sp.auraBuff)url.searchParams.set('saura',sp.auraBuff);
  if(sp.bodyBuff)url.searchParams.set('sbody',sp.bodyBuff);
  if(sp.attackKind!=='normal')url.searchParams.set('sattack',sp.attackKind);
  if(sp.pvp)url.searchParams.set('spvp','pvp');
  if(sp.twoHanded)url.searchParams.set('stwo','1');
  if(sp.pairedStance)url.searchParams.set('spaired','1');
  if(sp.fullHp)url.searchParams.set('sfull','1');
  if(sp.charged)url.searchParams.set('scharged','1');
  if(sp.spellName)url.searchParams.set('sspell',sp.spellName);
  if(sp.consecutiveTier)url.searchParams.set('stier',String(sp.consecutiveTier));
  if(sp.thornyActive)url.searchParams.set('sthorny','1');
  if(sp.arIncludesMillicentDexBonus)url.searchParams.set('smildex','1');
  if(url.toString().length>1800)throw Error('Scenario URL exceeds the safe length cap.');
  calculateSituationalEquipmentEffects(sp);
  let shareUrl=linkedArStillSame()?
   appendDamageHandoffContext(url.toString(),linkedArContext):url.toString();
  if(bossReferenceSelect.value)
   shareUrl=makeBossBloodRouteUrl(shareUrl,bossReferenceSelect.value);
  if(shareUrl.length>1800)throw Error('Scenario URL exceeds the safe length cap after adding source context.');
  await navigator.clipboard.writeText(shareUrl);
  feedback('Scenario URL copied. It contains the chosen values in the URL query; opening the link reveals those values to the hosting provider.');
 }catch(e){feedback('Copy unavailable: '+e.message,true)}
});
restoreFromUrl();
visibleLinkedArContext();
render();

const statusSection=$('damage-status-buildup');
function renderFirstStatus(){
 const message=$('damage-status-feedback'),rows=$('damage-status-rows');
 rows.replaceChildren();
 $('damage-status-proc-hits').textContent='—';
 $('damage-status-resistance').textContent='—';
 try{
  const scenario=estimateFirstStatusProc({
   status:$('damage-status-type').value,
   perHit:$('damage-status-per-hit').value,
   targetThreshold:$('damage-status-threshold').value,
   startingBuildup:$('damage-status-starting').value,
   maxHits:Number($('damage-status-max-hits').value),
   immune:$('damage-status-immune').checked,
   hitSequence:$('damage-status-sequence').value
  });
  $('damage-status-resistance').textContent=scenario.family.resistedBy;
  $('damage-status-proc-hits').textContent=scenario.immune?'Immune':
   scenario.firstProcHit===null?'Not within scenario':String(scenario.firstProcHit)+' landed hits';
  message.dataset.state='ready';
  message.textContent=scenario.status+'. '+scenario.caveat;
  for(const hit of scenario.rows){
   const tr=make('tr',rows);
   for(const value of [String(hit.hit),fmt(hit.landedBuildup),
    fmt(hit.totalBeforeProc)+(hit.triggered?' · first proc':'')])
    make('td',tr).textContent=value;
  }
 }catch(error){
  message.dataset.state='error';
  message.textContent='Status preview rejected: '+error.message;
 }
}
statusSection.addEventListener('input',renderFirstStatus);
statusSection.addEventListener('change',renderFirstStatus);
renderFirstStatus();

const selectedV117=()=>{
 const values=$('damage-v117-scene').value.split(',').map(Number);
 const x=exactPublicUchigatanaDamage({str:values[0],dex:values[1]});
 const note=$('damage-v117-evidence-status');
 if(!x.reference){
  for(const id of ['damage-v117-ar','damage-v117-single','damage-v117-paired'])$(id).textContent='—';
  note.textContent='Reference result not independently observed for this exact input.';
  note.dataset.state='error';
  return;
 }
 $('damage-v117-ar').textContent=String(x.reference.ar);
 $('damage-v117-single').textContent=String(x.reference.dpsSingle);
 $('damage-v117-paired').textContent=String(x.reference.dpsPaired);
 note.dataset.state='ready';
 note.textContent=x.status+' · exact site source: '+x.source+'. '+x.caveat;
};
$('damage-v117-scene').addEventListener('change',()=>{
 selectedV117();
 $('damage-v117-apply-ar-status').dataset.state='unverified';
 $('damage-v117-apply-ar-status').textContent='Reference selection changed. Existing manual AR values were not modified.';
 $('damage-v117-apply-move-status').dataset.state='unverified';
 $('damage-v117-apply-move-status').textContent='Source action selection must match STR 15 / DEX 20. Previous manual moves remain unchanged.';
});
$('damage-v117-apply-ar').addEventListener('click',()=>{
 const status=$('damage-v117-apply-ar-status');
 try{
  const [str,dex]=$('damage-v117-scene').value.split(',').map(Number);
  const selected=makeObservedUchigatanaArQuickStart({str,dex});
  for(const key of DAMAGE_TYPES)
   $('damage-attack-'+key).value=String(selected.attack[key]);
  forgetLinkedArContext();
  render();
  invalidateFrames();invalidateTimeline();
  status.dataset.state='ready';
  status.textContent='Applied reference-only Uchigatana AR '+selected.attack.physical+
   ' (other four AR channels set to zero) for exact STR '+str+' / DEX '+dex+
   '. Enemy defenses, buffs, motion, timing and status were NOT changed. '+
   'Observed source DPS '+selected.sourceDpsSingle+'/'+selected.sourceDpsPaired+
   ' is NOT this manual calculator’s DPS. No game-client 1.17.3 parity is claimed.';
 }catch(error){
  status.dataset.state='error';status.textContent='Reference AR not applied: '+error.message;
 }
});
selectedV117();

const frames=$('damage-frame-entries');
for(const [id,additions] of Object.entries(BLOOD_RESISTANCE_CORRECTIONS)){
 const option=make('option',$('damage-timeline-blood-correction'));
 option.value=id;
 option.textContent=id+' · +'+additions.join('/+');
}
let moveSerial=0;
const invalidateFrames=()=>{
 for(const id of ['damage-frame-total','damage-frame-dps','damage-frame-count'])
  $(id).textContent='—';
 $('damage-frame-status').textContent='Frame inputs changed. Recalculate with actual move values.';
 $('damage-frame-status').dataset.state='unverified';
};
const addFrame=()=>{
 if(frames.children.length>=8)return;
 const group=make('div',frames);group.className='panel damage-frame-row';
 const n=++moveSerial;
 const fields=[
  {name:'label',label:'Move label',type:'text',value:'Move '+n},
  {name:'mv',label:'Motion value %',type:'number',value:'100',min:'0',max:'500',step:'0.001'},
  {name:'hits',label:'Hit count',type:'number',value:'1',min:'1',max:'100',step:'1'},
  {name:'hitMvs',label:'Per-hit motion values % (optional, comma-separated)',type:'text',value:''},
  {name:'hitBuildups',label:'Per-hit status buildup (required for timeline; comma-separated; enter explicit 0 for no buildup)',type:'text',value:''},
  {name:'frames',label:'Animation + recovery frames (required)',type:'number',value:'',min:'1',max:'10000',step:'1'}
 ];
 for(const meta of fields){
  const label=make('label',group);label.className='field';label.textContent=meta.label;
  const input=make('input',label);
  Object.assign(input,{type:meta.type,value:meta.value});
  input.dataset.frameField=meta.name;
  for(const prop of ['min','max','step'])if(meta[prop]!==undefined)input[prop]=meta[prop];
  if(meta.name==='frames')input.placeholder='Enter measured frames (no default)';
 }
 const remove=make('button',group);
 remove.type='button';remove.className='btn alt';remove.textContent='Remove move '+n;
 remove.addEventListener('click',()=>{group.remove();invalidateFrames();$('damage-frame-add').disabled=false;});
 $('damage-frame-add').disabled=frames.children.length>=8;
 invalidateFrames();
};
$('damage-frame-add').addEventListener('click',addFrame);
let moveImportRevision=0;
$('damage-move-file').addEventListener('change',()=>{moveImportRevision++;$('damage-move-feedback').textContent='Selected file; current moves unchanged until validated.';});
$('damage-move-import').addEventListener('click',async()=>{
 const job=++moveImportRevision;const feedback=$('damage-move-feedback');
 try{
  const file=$('damage-move-file').files?.[0];if(!file||file.size>64000)throw Error('Select a JSON file up to 64 kB.');
  const p=parseMoveProfile(await file.text());if(job!==moveImportRevision)return;
  frames.replaceChildren();for(const move of p.moves){addFrame();const row=frames.lastElementChild;const set=(k,v)=>row.querySelector('[data-frame-field="'+k+'"]').value=String(v);
   set('label',move.label);set('frames',move.frames);set('hits',move.hitMotionValues.length);set('mv',move.hitMotionValues[0]);set('hitMvs',move.hitMotionValues.join(','));set('hitBuildups',move.hitBuildups?.join(',')??'');}
  $('damage-frame-fps').value=p.fps;$('damage-move-source').value=p.source;invalidateFrames();invalidateTimeline();
  feedback.textContent='Applied '+p.moves.length+' user-supplied moves. Source not independently authenticated.';
 }catch(e){if(job===moveImportRevision)feedback.textContent='Import rejected: '+e.message;}
});
$('damage-move-export').addEventListener('click',()=>{
 const feedback=$('damage-move-feedback');
 try{
  const decimals=raw=>{const tokens=raw.split(',').map(x=>x.trim());if(tokens.some(x=>!x||!/^\d+(?:\.\d{1,3})?$/.test(x)))throw Error('Use explicit nonnegative motion and buildup values.');return tokens.map(Number);};
  const moves=[...frames.children].map(row=>{const v=k=>row.querySelector('[data-frame-field="'+k+'"]').value.trim();const hits=Number(v('hits'));if(!Number.isInteger(hits)||hits<1||hits>100||!v('frames')||!v('mv'))throw Error('Complete move values.');
   const hitMotionValues=v('hitMvs')?decimals(v('hitMvs')):Array(hits).fill(Number(v('mv')));if(hitMotionValues.length!==hits)throw Error('Hit count does not match motion values.');
   return {label:v('label'),frames:Number(v('frames')),hitMotionValues,...(v('hitBuildups')?{hitBuildups:decimals(v('hitBuildups'))}:{})};});
  const profile=parseMoveProfile(JSON.stringify({schemaVersion:1,source:$('damage-move-source').value,fps:Number($('damage-frame-fps').value),moves}));
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(profile,null,2)],{type:'application/json'}));a.href=url;a.download='elden-ring-move-profile.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);feedback.textContent='Exported current move profile, not certified game data.';
 }catch(e){feedback.textContent=e.message;}
});
$('damage-frame-preset').addEventListener('click',()=>{
 const message=$('damage-preset-message');
 try{
  const raw=$('damage-preset-base-status').value.trim();
  if(!/^\d+$/.test(raw))throw Error('Enter a real integer base buildup, not a blank or guessed weapon value.');
  const p=buildRepeatingThrustMove({
   weaponGroup:$('damage-preset-weapon').value,
   baseStatusBuildup:Number(raw)
  });
  frames.replaceChildren();
  addFrame();
  const first=frames.firstElementChild;
  const assign=(field,value)=>{first.querySelector('[data-frame-field="'+field+'"]').value=String(value);};
  assign('label',p.label);assign('hits',p.hits);assign('mv',p.hitMotionValues[0]);
  assign('hitMvs',p.hitMotionValues.join(', '));
  assign('hitBuildups',p.hitBuildups.join(', '));
  assign('frames',''); // never fabricate animation or recovery duration
  $('damage-physical-type').value=p.physicalType;
  invalidateFrames();
  invalidateTimeline();
  message.dataset.state='ready';
  message.textContent='Applied '+p.label+': MV '+p.hitMotionValues.join('/')+
   '%; per-hit buildup '+p.hitBuildups.join('/')+
   '. Enter measured animation/recovery frames before calculating DPS. '+p.sourceStatus;
 }catch(error){
  message.dataset.state='error';
  message.textContent='Preset not applied: '+String(error.message).slice(0,250);
 }
});
$('damage-v117-apply-move').addEventListener('click',()=>{
 const status=$('damage-v117-apply-move-status');
 try{
  const [str,dex]=$('damage-v117-scene').value.split(',').map(Number);
  const m=makeObservedUchigatanaActionQuickStart({
   str,dex,actionIndex:Number($('damage-v117-move-choice').value)
  });
  frames.replaceChildren();addFrame();
  const group=frames.firstElementChild;
  const set=(name,value)=>{group.querySelector('[data-frame-field="'+name+'"]').value=String(value);};
  set('label',m.label);set('mv',m.motionValue);set('hits',m.hits);
  set('hitMvs',m.hitMotionValues.join(','));
  set('hitBuildups','');set('frames','');
  invalidateFrames();invalidateTimeline();
  status.dataset.state='ready';
  status.textContent='Copied source action '+m.label+' · '+m.motionValue+
   '% motion. Reference hit '+m.sourceHitDamage+
   ' belongs ONLY to the exact two-session Wretch STR15/DEX20 Standard Uchigatana +25 scene.'+
   ' Weapon AR, enemy defense, buffs and attack type were NOT changed. '+
   'Frame count and status buildup remain blank; they must be supplied before sequence/proc calculations. '+
   'Do not treat estimated damage or DPS from a different scene as the observed reference result.';
 }catch(error){
  status.dataset.state='error';status.textContent='Move not applied: '+String(error.message).slice(0,240);
 }
});
frames.addEventListener('input',invalidateFrames);
for(const parent of [attackRow,tbody])parent.addEventListener('input',invalidateFrames);
for(const id of ['damage-physical-type','damage-buff','damage-post-buff','damage-frame-fps']){
 $(id).addEventListener('input',invalidateFrames);
 $(id).addEventListener('change',invalidateFrames);
}
$('damage-frame-calculate').addEventListener('click',()=>{
 try{
  const input=config();
  const moves=[...frames.children].map(e=>{
   const v=key=>e.querySelector('[data-frame-field="'+key+'"]').value;
   const raw=v('hitMvs').trim();
   const result={label:v('label'),motionValue:Number(v('mv')),
    hits:Number(v('hits')),frames:Number(v('frames'))};
   if(raw){
    // Never silently discard empty or malformed segments, and never coerce
    // blank values to zero. The engine validates count, range and finiteness.
    const parts=raw.split(',').map(x=>x.trim());
    if(parts.some(x=>!/^\d+(?:\.\d+)?$/.test(x)))
     throw Error('Per-hit motion values must be comma-separated nonnegative numbers.');
    result.hitMotionValues=parts.map(Number);
   }
   return result;
  });
  // A blank frame is INVALID, not Number('') -> zero as an accidental value.
  if([...frames.querySelectorAll('[data-frame-field="frames"]')].some(e=>!e.value.trim()))
   throw Error('Enter a real animation/recovery frame count for every move; zero/blank timing is unsupported.');
  const calculated=calculateManualMoveSequence({
   attack:input.attack,enemy:input.enemy,physicalType:input.physicalType,
   damageMultiplier:Number(input.damageMultiplier),
   afterNegationMultiplier:Number(input.afterNegationMultiplier),
   framesPerSecond:Number($('damage-frame-fps').value),moves
  });
  $('damage-frame-total').textContent=fmt(calculated.damagePerSequence);
  $('damage-frame-dps').textContent=fmt(calculated.damagePerSecond);
  $('damage-frame-count').textContent=String(calculated.totalFrames);
  $('damage-frame-status').textContent=calculated.status+
   ' · '+calculated.perMove.map(x=>x.label+' '+fmt(x.sequenceDamage)).join('; ')+
   '. '+calculated.caveat;
  $('damage-frame-status').dataset.state='ready';
 }catch(error){
  for(const id of ['damage-frame-total','damage-frame-dps','damage-frame-count'])
   $(id).textContent='—';
  $('damage-frame-status').textContent='Calculation rejected: '+String(error.message).slice(0,250);
  $('damage-frame-status').dataset.state='error';
 }
});
addFrame();

{
 const tbody=$('damage-v117-four-move-real-rows');
 const note=$('damage-v117-four-move-status');
 if(tbody&&note){
  try{
   const actual=compareV117FourUchiActionHits();
   tbody.replaceChildren();
   for(const x of actual.cases){
    const tr=make('tr',tbody);
    for(const val of [x.name,String(x.mv),String(x.site),String(x.local),x.status==='EXACT_SOURCE_SCENE_NUMERIC_MATCH'?'MATCH':'MISMATCH']){
     make('td',tr).textContent=val;
    }
   }
   note.textContent=actual.status+'. '+actual.note;
   note.dataset.state='ready';
  }catch(error){
   note.dataset.state='error';
   note.textContent='Cannot independently reproduce public attack rows: '+error.message;
  }
 }
}


// The numerical audit is deliberately separate from mutable player attack
// inputs. Only the four original twice-observed public source hits are compared;
// no arbitrary build, enemy target or DPS is silently advertised as validated.
// Read-only provenance ledger: three separate public-source browser
// observations. It is not an additional damage model and never mutates
// the user's current attack/defense form. No browser network calls.
function renderSourceReactivityLedger(){
 const root=$('damage-reactivity-rows'),status=$('damage-reactivity-status');
 root.replaceChildren();
 try{
  const report=getV117SourceDamageReactivityEvidence();
  for(const scenario of report.rows){
   const tr=make('tr',root);
   const name=make('th',tr);
   name.scope='row';name.textContent=scenario.label;
   make('td',tr).textContent=scenario.input;
   for(const hit of scenario.values)make('td',tr).textContent=String(hit);
   const evidence=make('td',tr);
   const proof=make('a',evidence);
   proof.href=scenario.sourceUrl;
   proof.target='_blank';
   proof.rel='noopener noreferrer';
   proof.textContent='Two-browser source log';
  }
  $('damage-reactivity-caveat').textContent=report.caveat;
  status.dataset.state='unverified';
  status.textContent='Three documented SOURCE WEBSITE contexts; all four displayed hit values stayed unchanged in these readings. Two new controlled scenarios were each captured in two fresh browsers. Source input reactivity, raw negation units and actual in-game damage remain UNVERIFIED.';
 }catch(error){
  root.replaceChildren();
  status.dataset.state='error';
  status.textContent='Source-site evidence withheld: '+error.message;
 }
}
renderSourceReactivityLedger();

let roundingAuditReady=false;
const invalidateRoundingAudit=()=>{
 if(!roundingAuditReady)return;
 $('damage-rounding-results').hidden=true;
 $('damage-rounding-rows').replaceChildren();
 $('damage-rounding-source-count').textContent='—';
 $('damage-rounding-continuous-count').textContent='—';
 $('damage-rounding-staged-count').textContent='—';
 $('damage-rounding-status').textContent='Physical/Slash defense selection changed. Run the audit again; stale reference matches were cleared.';
 $('damage-rounding-status').dataset.state='unverified';
};
for(const id of ['damage-rounding-display-defense','damage-rounding-slash-defense'])
 $(id).addEventListener('change',invalidateRoundingAudit);
$('damage-rounding-run').addEventListener('click',()=>{
 const status=$('damage-rounding-status');
 $('damage-rounding-results').hidden=true;
 $('damage-rounding-rows').replaceChildren();
 try{
  const profile=auditV117FourActionRounding({
   displayedPhysicalDefense:Number($('damage-rounding-display-defense').value),
   modelSlashDefense:Number($('damage-rounding-slash-defense').value)
  });
  const target=$('damage-rounding-rows');
  for(const row of profile.rows){
   const tr=make('tr',target);
   if(profile.sourceComparable&&row.stagedDeltaVsSite!==0)
    tr.className='damage-rounding-unresolved';
   for(const [i,txt] of [
    row.action,row.motionValue,row.attackBeforeDefense,
    row.stagedIntegerAttack,
    row.publishedSiteHit===null?'— (not observed)':row.publishedSiteHit,
    row.manualModelDisplayedInteger,row.stagedModelDisplayedInteger,
    row.stagedDeltaVsSite===null?'— (no site match)':(row.stagedDeltaVsSite>0?'+':'')+row.stagedDeltaVsSite
   ].entries()){
    const cell=make(i===0?'th':'td',tr);
    if(i===0)cell.scope='row';
    cell.textContent=String(txt);
   }
  }
  $('damage-rounding-source-count').textContent=String(profile.numberOfRecordedActions);
  $('damage-rounding-continuous-count').textContent=profile.sourceComparable?
   profile.continuousRoundedMatches+'/'+profile.numberOfRecordedActions:'N/A · not observed';
  $('damage-rounding-staged-count').textContent=profile.sourceComparable?
   profile.stagedRoundedMatches+'/'+profile.numberOfRecordedActions:'N/A · not observed';
  $('damage-rounding-scene').textContent='Original site scene: Wretch STR '+
   profile.scene.str+' / DEX '+profile.scene.dex+' · '+profile.scene.weapon+
   ' '+profile.scene.affinity+' +'+profile.scene.upgrade+' · physical AR '+
   profile.scene.ar+' · Default enemy · NG. No animation-frame or current-game hit proof.';
  $('damage-rounding-routing').textContent='LOCAL attack type: Slash → selected Slash defense '+
   profile.modelSlashDefense+'. Source GENERIC Physical Defense readout: '+
   profile.displayedPhysicalDefense+'. These are DIFFERENT enemy input fields. '+
   (profile.hasFreshSlash150SiteObservation?
    'New source site proof: two fresh Chromium first-result tables with generic Physical100 and VS Slash150 both displayed the same 294/298/389/526 hits. A displayed source difference is NOT current-game damage validation.':
    profile.sourceComparable?
    'Archived source website Slash100 scenario: four stored observed hit integers; these are not in-game goldens.':
    'Generic Physical150 AND Slash150 were never observed together in a fresh site result; comparison withheld.');
  $('damage-rounding-note').textContent=profile.note;
  $('damage-rounding-proof').href=profile.evidenceLink;
  $('damage-rounding-r1-proof').href=profile.separateR1EvidenceLink;
  $('damage-rounding-results').hidden=false;
  roundingAuditReady=true;
  status.dataset.state=profile.sourceComparable?'ready':'unverified';
  status.textContent=profile.hasFreshSlash150SiteObservation?
   'NEW PUBLIC-SITE NUMERIC EVIDENCE: Two independent, fresh v1.17 source first-result tables with VS Slash150 show 294/298/389/526. Our staged local model matches '+profile.stagedRoundedMatches+
   '/4 displayed integers in this restricted scenario. SITE DISPLAY DOES NOT EQUAL IN-GAME DAMAGE CERTIFICATION.':
   profile.sourceComparable?
   'ARCHIVED SOURCE-SITE baseline: continuous '+profile.continuousRoundedMatches+
   '/4, staged '+profile.stagedRoundedMatches+
   '/4 at Slash100 / generic Physical '+profile.displayedPhysicalDefense+
   '. Source website evidence only, not client game validation.':
   'NO EQUIVALENT WEBSITE SAMPLE: generic Physical150 and Slash150 were never observed together in the fresh source table; the site comparison is withheld.';
 }catch(error){
  status.dataset.state='error';
  status.textContent='Numerical audit blocked: '+error.message;
 }
});

// Separate, opted-in first-proc timeline; never treat a threshold prediction
// as a nearby, player-confirmed event for status-triggered equipment buffs.
const timelineSection=$('damage-first-proc-timeline');
const invalidateTimeline=()=>{
 for(const id of ['damage-timeline-total','damage-timeline-dps','damage-timeline-first','damage-timeline-procs'])
  $(id).textContent='—';
 $('damage-timeline-rows').replaceChildren();
 $('damage-timeline-status').dataset.state='unverified';
 $('damage-timeline-status').textContent='Inputs changed. Recalculate the experimental first-proc scenario.';
 document.dispatchEvent(new CustomEvent('damage:timeline-cleared'));
};
// Only an explicit click copies a named community boss's NG/solo BLEED
// threshold/correction ID. Existing enemy defense, negation and weapon AR
// remain untouched, because those values are not certified by this snapshot.
const bossReferenceSelect=$('damage-boss-bleed-select');
for(const entry of BOSS_BLEED_REFERENCES){
 const option=make('option',bossReferenceSelect);
 option.value=entry.id;
 option.textContent=entry.name+' · '+entry.encounter+
  ' · '+entry.phase+' · NG solo · initial Blood Loss '+entry.baseBloodThreshold;
}
// A boss selected in the Enemy step is only a preview. The actual copied
// status fields are never silently marked as sourced when manually changed.
let appliedBossThresholds=null;
const bossSourceMessage=$('damage-boss-bleed-message');
const forgetBossAttribution=(message)=>{
 appliedBossThresholds=null;
 bossSourceMessage.dataset.state='unverified';
 bossSourceMessage.textContent=message;
};
const bossFieldMatchesApplied=()=>appliedBossThresholds!==null&&
 $('damage-timeline-type').value==='blood'&&
 $('damage-timeline-threshold').value===appliedBossThresholds.threshold&&
 $('damage-timeline-blood-correction').value===appliedBossThresholds.correction&&
 $('damage-timeline-start').value==='0'&&
 !$('damage-timeline-immune').checked;
const renderBossSelectionPreview=()=>{
 const id=bossReferenceSelect.value;
 const preview=$('damage-boss-bleed-preview');
 if(!id){
  preview.hidden=true;
  return;
 }
 try{
  const source=resolveBossBleedReference(id,{journey:'NG',cooperators:0});
  $('damage-boss-bleed-preview-name').textContent=source.name+' · '+source.phase+
   ' · '+source.encounter+' · first journey (NG) solo';
  $('damage-boss-bleed-preview-first').textContent=String(source.threshold);
  $('damage-boss-bleed-preview-next').textContent=
   source.sourceReportedThresholds.slice(1).join(' / ');
  $('damage-boss-bleed-preview-correction').textContent=source.bloodResistanceCorrectionId;
  $('damage-boss-bleed-source-link').href=source.source;
  preview.hidden=false;
 }catch(error){
  preview.hidden=true;
  bossSourceMessage.dataset.state='error';
  bossSourceMessage.textContent='No supported source for this selected encounter: '+String(error.message);
 }
};
bossReferenceSelect.addEventListener('change',()=>{
 resetBossHitQuick('Boss changed. Enter or confirm effective buildup, then recalculate the first Blood Loss hit estimate.');
 forgetBossAttribution('Boss selection changed. No new status values applied. Any previously copied thresholds remain as manual inputs until you click Apply.');
 renderBossSelectionPreview();
});
for(const inputId of ['damage-timeline-type','damage-timeline-threshold',
 'damage-timeline-blood-correction','damage-timeline-start','damage-timeline-immune']){
 for(const eventName of ['input','change'])$(inputId).addEventListener(eventName,()=>{
  if(appliedBossThresholds&&!bossFieldMatchesApplied())
   forgetBossAttribution('Boss source attribution cleared because status inputs changed. Previously copied numbers now count as manually edited; select and apply the Boss again to restore the source context.');
 });
}
renderBossSelectionPreview();

// The curated source is *base weapon passive*, not effective landed-hit
// buildup. Absolutely no silent default or automatic status calculation.
const bloodWeaponSelect=$('damage-weapon-blood-source-select');
const bloodWeaponPreview=$('damage-weapon-blood-source-preview');
const bloodWeaponConfirmation=$('damage-weapon-blood-source-confirm');
const bloodWeaponCopy=$('damage-weapon-blood-source-copy');
const bloodWeaponStatus=$('damage-weapon-blood-source-status');
let sourceCopiedHit=null;
for(const weapon of SOURCED_WEAPON_BASE_BLOOD){
 const option=make('option',bloodWeaponSelect);
 option.value=weapon.id;
 option.textContent=weapon.name+' · cited innate base '+weapon.baseBloodBuildup;
}
function renderSourcedBaseWeapon(){
 const field=$('damage-boss-hit-buildup');
 // Source A's explicitly copied number must never masquerade as source B's
 // per-hit effective value. Preserve unrelated manually edited input.
 if(sourceCopiedHit&&field.value===sourceCopiedHit.value){
  field.value='';
  field.dispatchEvent(new Event('input',{bubbles:true}));
 }
 sourceCopiedHit=null;
 bloodWeaponConfirmation.checked=false;
 bloodWeaponCopy.disabled=true;
 const id=bloodWeaponSelect.value;
 if(!id){
  bloodWeaponPreview.hidden=true;
  bloodWeaponStatus.textContent='No source weapon selected. Enter an actual effective per-hit buildup manually.';
  return;
 }
 try{
  const ref=resolveSourcedWeaponBaseBlood(id);
  $('damage-weapon-blood-source-name').textContent=ref.name;
  $('damage-weapon-blood-source-value').textContent=String(ref.baseBloodBuildup);
  $('damage-weapon-blood-source-link').href=ref.source;
  bloodWeaponPreview.hidden=false;
  bloodWeaponStatus.textContent=ref.name+' has an individually cited community innate base value. '+
   'It has NOT been copied. Your weapon affinity, enhancement, Arcane and move-specific effects are unknown.';
 }catch(error){
  bloodWeaponPreview.hidden=true;
  bloodWeaponStatus.textContent='Invalid weapon source choice: '+error.message;
 }
}
bloodWeaponSelect.addEventListener('change',renderSourcedBaseWeapon);
$('damage-boss-hit-buildup').addEventListener('input',()=>{
 if(sourceCopiedHit&&$('damage-boss-hit-buildup').value!==sourceCopiedHit.value)
  sourceCopiedHit=null;
});
bloodWeaponConfirmation.addEventListener('change',()=>{
 bloodWeaponCopy.disabled=!bloodWeaponConfirmation.checked||!bloodWeaponSelect.value||
  bloodWeaponPreview.hidden;
});
bloodWeaponCopy.addEventListener('click',()=>{
 try{
  if(!bloodWeaponConfirmation.checked||bloodWeaponCopy.disabled)
   throw Error('Explicit confirmation of effective buildup is required.');
  const ref=resolveSourcedWeaponBaseBlood(bloodWeaponSelect.value);
  const field=$('damage-boss-hit-buildup');
  field.value=String(ref.baseBloodBuildup);
  field.dispatchEvent(new Event('input',{bubbles:true}));
  sourceCopiedHit={id:ref.id,value:field.value};
  bloodWeaponConfirmation.checked=false;
  bloodWeaponCopy.disabled=true;
  bloodWeaponStatus.textContent='Copied '+ref.baseBloodBuildup+' as YOUR confirmed effective'+
   ' hit buildup from '+ref.name+' community base reference. No Boss estimate'+
   ' was run automatically. This is not proof of patch-, affinity- or move-specific accuracy.';
 }catch(error){
  bloodWeaponStatus.textContent='Base weapon reference not copied: '+String(error.message);
 }
});
// A returned AR link is untrusted metadata. It may suggest the matching
// source row but cannot fill effective buildup or enable the copy button.
const suggestedBloodRef=suggestSourcedWeaponBaseBlood(linkedArContext?.weapon);
if(suggestedBloodRef){
 bloodWeaponSelect.value=suggestedBloodRef;
 renderSourcedBaseWeapon();
 bloodWeaponStatus.textContent='Weapon name suggested from an editable AR link.'+
  ' Check the original community source and actual weapon/move buildup.'+
  ' No base status is imported or considered verified from the link.';
}else renderSourcedBaseWeapon();

// Read-only first-proc preview: no animation frames, hypothetical post-proc
// buffs or named Boss defenses are inferred. The per-hit buildup comes from
// the player and is never automatically borrowed from weapon base AR.
// A separate no-frame repeated-pattern model. Zero inferred enemy damage,
// no automatic skill qualification, and no untrusted AR/status auto-import.
const patternInput=$('damage-boss-pattern-input');
const patternUses=$('damage-boss-pattern-uses');
const patternSkillConfirm=$('damage-boss-pattern-skill-confirm');
const patternSkillButton=$('damage-boss-pattern-skill');
const patternResult=$('damage-boss-pattern-result');
const patternMessage=$('damage-boss-pattern-feedback');
let patternFromSuggestedSkill=null;
function invalidatePattern(message='Pattern changed. Explicitly recalculate the first-proc preview.'){
 patternResult.hidden=true;
 $('damage-boss-pattern-first').textContent='—';
 $('damage-boss-pattern-detail').textContent='';
 $('damage-boss-pattern-rows').replaceChildren();
 patternMessage.dataset.state='unverified';
 patternMessage.textContent=message;
}
patternInput.addEventListener('input',()=>{
 patternFromSuggestedSkill=null;
 invalidatePattern();
});
patternUses.addEventListener('input',()=>invalidatePattern());
patternSkillConfirm.addEventListener('change',()=>{
 patternSkillButton.disabled=!patternSkillConfirm.checked;
});
patternSkillButton.addEventListener('click',()=>{
 invalidatePattern();
 try{
  if(!patternSkillConfirm.checked||patternSkillButton.disabled)
   throw Error('Explicit actual-skill confirmation required.');
  const proposed=proposeRepeatingThrustPattern({
   confirmedSkill:true,
   manualEffectiveBaseBuildup:$('damage-boss-hit-buildup').value.trim()
  });
  patternInput.value=proposed.hitPattern;
  patternFromSuggestedSkill={
   effectiveBase:$('damage-boss-hit-buildup').value.trim(),
   pattern:proposed.hitPattern
  };
  patternSkillConfirm.checked=false;
  patternSkillButton.disabled=true;
  patternMessage.dataset.state='unverified';
  patternMessage.textContent='Community 4-hit Repeating Thrust pattern '+
   proposed.hitPattern+' was suggested from your declared effective base.'+
   ' It is NOT a game-client match. Verify every hit before pressing Calculate.'+
   ' Other skill timing, eligibility, status-triggered buffs and damage are unknown.';
 }catch(error){
  patternMessage.dataset.state='error';
  patternMessage.textContent='No community skill pattern applied: '+String(error.message).slice(0,240);
 }
});
$('damage-boss-pattern-calculate').addEventListener('click',()=>{
 invalidatePattern();
 try{
  if(patternFromSuggestedSkill&&(
   patternInput.value.trim()!==patternFromSuggestedSkill.pattern||
   $('damage-boss-hit-buildup').value.trim()!==patternFromSuggestedSkill.effectiveBase))
   throw Error('The skill base or pattern changed since source suggestion; explicitly confirm again or enter the actual hit pattern manually.');
  const result=estimateBossVariableBloodHits({
   bossId:bossReferenceSelect.value,
   hitPattern:patternInput.value.trim(),
   attackUses:Number(patternUses.value)
  });
  const first=result.firstProcHit;
  $('damage-boss-pattern-first').textContent=first===null?
   'Not reached in the specified attacks':
   'Attack '+result.firstProcAttack+' · landed hit '+result.firstProcHitWithinAttack;
  $('damage-boss-pattern-detail').textContent=result.boss+' · NG solo · first Blood Loss threshold '+result.threshold+
   ' · '+result.pattern.join(' / ')+' buildup per hit · simulated up to '+
   result.attackUses+' attacks ('+result.maxLandedHits+' hits). First threshold only;'+
   ' no decay, animation frames, new status resistance or game-client parity.';
  for(const hit of result.rows){
   const tr=make('tr',$('damage-boss-pattern-rows'));
   for(const value of [hit.attack,hit.hitInAttack,
    fmt(hit.landedBuildup),
    fmt(hit.totalBeforeProc)+(hit.triggered?' · 1st proc':'')])
    make('td',tr).textContent=String(value);
  }
  patternResult.hidden=false;
  patternMessage.dataset.state='ready';
  patternMessage.textContent='Manual per-hit preview calculated. Its values are conditional player inputs'+
   ' and a community Boss threshold, NOT source-approved skill or current-client damage.';
 }catch(error){
  patternMessage.dataset.state='error';
  patternMessage.textContent='Pattern preview rejected: '+String(error.message).slice(0,260);
 }
});
// Boss is an independent input used by both same-buildup and variable-hit
// previews. Changing it invalidates the calculated value, not manual data.
bossReferenceSelect.addEventListener('change',()=>invalidatePattern('Boss changed. Recalculate the first-proc per-hit scenario.'));

let currentBossHitQuick=null;
let currentBossHitInput=null;
const bossHitOutput=$('damage-boss-hit-result');
const bossHitFeedback=$('damage-boss-hit-feedback');
function resetBossHitQuick(message='Inputs changed. Run the no-decay estimate again.'){
 currentBossHitQuick=null;
 currentBossHitInput=null;
 bossHitOutput.hidden=true;
 $('damage-boss-hit-count').textContent='—';
 $('damage-boss-hit-context').textContent='';
 $('damage-boss-hit-limits').textContent='';
 $('damage-boss-hit-send').disabled=true;
 bossHitFeedback.dataset.state='unverified';
 bossHitFeedback.textContent=message;
}
$('damage-boss-hit-buildup').addEventListener('input',()=>{
 resetBossHitQuick();
 if(patternFromSuggestedSkill&&
  $('damage-boss-hit-buildup').value.trim()!==patternFromSuggestedSkill.effectiveBase)
  invalidatePattern('Effective skill base changed. Reconfirm the skill pattern before calculating.');
});
$('damage-boss-hit-buildup').addEventListener('change',()=>resetBossHitQuick());
$('damage-boss-hit-calculate').addEventListener('click',()=>{
 resetBossHitQuick();
 try{
  const result=estimateBossFirstBloodHits({
   bossId:bossReferenceSelect.value,
   effectiveBuildup:$('damage-boss-hit-buildup').value.trim()
  });
  currentBossHitQuick=result;
  currentBossHitInput=$('damage-boss-hit-buildup').value.trim();
  const within=result.firstProcWithin100Hits!==null;
  $('damage-boss-hit-count').textContent=within?
   String(result.firstProcWithin100Hits):'Over 100';
  $('damage-boss-hit-context').textContent=within?
   'landed hits to cross the first threshold in this no-decay model':
   'landed hits; no first proc during the 100-hit simulation';
  $('damage-boss-hit-limits').textContent=
   result.bossName+' · '+result.phase+' · NG solo community threshold '+result.threshold+
   ' · entered effective buildup '+result.effectiveBuildup+' per landed hit.'+
   ' Theoretical no-decay minimum: '+result.theoreticalNoDecayHits+
   ' hits. Real combat can take more hits from status decay; multi-hit skills'+
   ' require actual per-hit buildup values. Not in-game verified.';
  bossHitOutput.hidden=false;
  $('damage-boss-hit-send').disabled=false;
  bossHitFeedback.dataset.state='ready';
  bossHitFeedback.textContent='Calculated from an existing attributed community Boss threshold and YOUR'+
   ' effective per-hit buildup; no animation frames, status procs after the'+
   ' first, damage burst or enemy damage defenses were inferred.';
 }catch(error){
  bossHitFeedback.dataset.state='error';
  bossHitFeedback.textContent='First Blood Loss estimate not available: '+
   String(error.message).slice(0,240);
 }
});
$('damage-boss-hit-send').addEventListener('click',()=>{
 if(!currentBossHitQuick||currentBossHitQuick.bossId!==bossReferenceSelect.value||
  $('damage-boss-hit-buildup').value.trim()!==currentBossHitInput){
  resetBossHitQuick('The Boss or effective buildup changed; recalculate before sending.');
  return;
 }
 const q=currentBossHitQuick;
 // Only the separately labelled simple FIRST-proc estimator is updated.
 // Keep multi-hit timeline, enemy defense/negation, AR and frames unchanged.
 $('damage-status-type').value='blood';
 $('damage-status-per-hit').value=String(q.effectiveBuildup);
 $('damage-status-threshold').value=String(q.threshold);
 $('damage-status-starting').value='0';
 $('damage-status-max-hits').value='100';
 $('damage-status-sequence').value='';
 $('damage-status-immune').checked=false;
 renderFirstStatus();
 $('damage-status-buildup').scrollIntoView({behavior:'auto',block:'start'});
 bossHitFeedback.dataset.state='ready';
 bossHitFeedback.textContent='Sent this Boss threshold and your effective buildup to the'+
  ' detailed first-status estimator (100-hit horizon; no decay).'+
  ' The separate multi-hit damage timeline, AR, enemy defenses and frames remain unchanged.';
});
$('damage-boss-bleed-apply').addEventListener('click',()=>{
 const msg=$('damage-boss-bleed-message');
 try{
  const raw=bossReferenceSelect.value;
  if(!raw)throw Error('Select a supported NG solo boss encounter.');
  const boss=resolveBossBleedReference(raw,{journey:'NG',cooperators:0});
  $('damage-timeline-type').value='blood';
  $('damage-timeline-threshold').value=String(boss.threshold);
  $('damage-timeline-blood-correction').value=boss.bloodResistanceCorrectionId;
  $('damage-timeline-start').value='0';
  $('damage-timeline-immune').checked=false;
  invalidateTimeline();
  appliedBossThresholds={threshold:String(boss.threshold),
   correction:boss.bloodResistanceCorrectionId};
  msg.dataset.state='ready';
  msg.textContent=boss.name+' ('+boss.phase+') · community NG solo source. '+
   'Blood Loss base '+boss.threshold+'; reported threshold series '+
   boss.sourceReportedThresholds.join(' / ')+
   '; correction ID '+boss.bloodResistanceCorrectionId+
   '. Starting buildup reset to 0 and immunity cleared. '+
   'Enemy defense, damage negation, weapon AR, motion values and frames are NOT changed. '+
   'Independent current-regulation game validation is still missing.';
 }catch(error){
  msg.dataset.state='error';
  msg.textContent='Boss reference not applied: '+String(error.message).slice(0,250);
 }
});
const parseTimelineHits=(raw,label)=>{
 const tokens=raw.split(',').map(x=>x.trim());
 if(!raw.trim()||tokens.some(x=>!/^(?:\d+(?:\.\d{1,3})?|\.\d{1,3})$/.test(x)))
  throw Error(label+' requires explicit comma-separated values with at most 3 decimals.');
 return tokens.map(Number);
};
$('damage-timeline-calculate').addEventListener('click',()=>{
 try{
  const base=config(),numberField=id=>{
   const raw=$(id).value.trim();
   if(!/^(?:\d+(?:\.\d{1,3})?|\.\d{1,3})$/.test(raw))
    throw Error(id+' needs a finite decimal with up to 3 places.');
   return Number(raw);
  };
  const moves=[...frames.children].map(node=>{
   const value=k=>node.querySelector('[data-frame-field="'+k+'"]').value.trim();
   const label=value('label'),mv=value('mv'),hits=value('hits'),count=value('frames');
   if(!mv||!hits||!count)throw Error('Motion value, hit count and frames are required.');
   const move={label,motionValue:Number(mv),hits:Number(hits),frames:Number(count),
    hitBuildups:parseTimelineHits(value('hitBuildups'),'Per-hit buildup')};
   if(value('hitMvs'))move.hitMotionValues=parseTimelineHits(value('hitMvs'),'Per-hit motion values');
   return move;
  });
  const scenario={
   attack:base.attack,enemy:base.enemy,physicalType:base.physicalType,
   damageMultiplier:numberField('damage-buff'),
   afterNegationMultiplier:numberField('damage-post-buff'),
   framesPerSecond:Number($('damage-frame-fps').value),moves,
   status:$('damage-timeline-type').value,
   threshold:numberField('damage-timeline-threshold'),
   startingBuildup:numberField('damage-timeline-start'),
   immune:$('damage-timeline-immune').checked,
   afterProcAttackMultiplier:numberField('damage-timeline-post-attack'),
   afterProcTakenMultiplier:numberField('damage-timeline-post-taken'),
   procBurstDamage:numberField('damage-timeline-burst'),
   bloodResistanceCorrectionId:$('damage-timeline-blood-correction').value||null
  };
  const r=calculateFirstProcHitTimeline(scenario);
  $('damage-timeline-total').textContent=fmt(r.damagePerSequence);
  $('damage-timeline-dps').textContent=fmt(r.estimatedDps);
  $('damage-timeline-first').textContent=r.firstProcHit===null?'Not reached':String(r.firstProcHit);
  $('damage-timeline-procs').textContent=String(r.procCount);
  const output=$('damage-timeline-rows');output.replaceChildren();
  for(const hit of r.rows){
   const tr=make('tr',output);
   for(const value of [hit.label+' #'+hit.hitInMove,
    fmt(hit.motionValue),fmt(hit.buildup),
    hit.buildupAfter===null?'Not modeled':fmt(hit.buildupAfter),
    fmt(hit.thresholdAtHit),hit.phase.replaceAll('_',' ').toLowerCase(),
    fmt(hit.appliedAttackMultiplier),fmt(hit.appliedTakenMultiplier),
    fmt(hit.damagePerHit),hit.procBurstDamage?fmt(hit.procBurstDamage):'—',
    fmt(hit.totalWithBurst)])
    make('td',tr).textContent=value;
  }
  $('damage-timeline-status').dataset.state='ready';
  $('damage-timeline-status').textContent=r.status+' · '+r.caveat;
  document.dispatchEvent(new CustomEvent('damage:timeline-calculated',{detail:{scenario}}));
 }catch(error){
  invalidateTimeline();
  $('damage-timeline-status').dataset.state='error';
  $('damage-timeline-status').textContent='Timeline rejected: '+String(error.message).slice(0,350);
 }
});
timelineSection.addEventListener('input',invalidateTimeline);
timelineSection.addEventListener('change',invalidateTimeline);
frames.addEventListener('input',invalidateTimeline);
frames.addEventListener('click',invalidateTimeline);
for(const parent of [attackRow,tbody])parent.addEventListener('input',invalidateTimeline);
for(const key of ['damage-physical-type','damage-buff','damage-post-buff','damage-frame-fps']){
 $(key).addEventListener('input',invalidateTimeline);
 $(key).addEventListener('change',invalidateTimeline);
}


// Source-scoped deep-link hydration runs LAST, after every Boss/status
// listener and guard is registered. It makes a selection only; NEVER applies
// Boss thresholds, weapon status, manual damage or a first-proc result.
// URL strings remain editable and do not confer evidence authenticity.
const fromArBossRoute=readBossBloodRoute(location.search);
if(fromArBossRoute){
 bossReferenceSelect.value=fromArBossRoute;
 bossReferenceSelect.dispatchEvent(new Event('change',{bubbles:true}));
 const selection=$('damage-boss-route-feedback');
 const matched=BOSS_BLEED_REFERENCES.find(x=>x.id===fromArBossRoute);
 const provenance=linkedArContext?
  ('Linked weapon input: '+linkedArContext.weapon+' · '+linkedArContext.variant+
   ' · +'+linkedArContext.upgrade+' · '+linkedArContext.grip+
   ' · STR/DEX/INT/FAI/ARC '+linkedArContext.stats.join('/')+'. '):
  'No validated AR source context accompanies this editable URL. ';
 selection.hidden=false;
 selection.textContent='Selected '+matched.name+' ('+matched.phase+') from an editable browser link. '+
  provenance+'This is only a community NG-solo Blood Loss threshold PREVIEW: it has not'+
  ' been applied to the multi-hit timeline, actual effective hit buildup remains'+
  ' blank, and weapon affinity/Arcane/skill status effects are NOT inferred.'+
  ' Choose a sourced innate base value only if appropriate, confirm actual effective'+
  ' buildup, then explicitly calculate.';
}
