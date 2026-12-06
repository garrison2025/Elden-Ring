import {SPECIAL_TALISMAN_EFFECTS,SPECIAL_CHEST_EFFECTS,SPECIAL_HEAD_EFFECTS} from './damage-special-effects.mjs';
import {exactV117MixedTalismanRuneTear} from './v117-mixed-talisman-rune-tear.mjs';
import {exactV117ActivationState} from './v117-build-activation-reference.mjs';
import {calculateV117BuildTalismanAttributeComposition} from './v117-build-talisman-composition.mjs';
import {V117_EXACT_TALISMAN_COMBOS} from './v117-talisman-combos-direct.mjs';
import {
 LOADOUT_WEAPON_SLOTS,LOADOUT_ARMOR_SLOTS,emptyBuildLoadout,
 validateBuildLoadout,evaluateBuildLoadout,encodeBuildLoadout,decodeBuildLoadout
} from './build-loadout.mjs';
import {validateCommunityCatalog} from './community-weapons.mjs';
import {CLASSES,validateStats} from './core.mjs';
import {reviewEquippedWeapons} from './build-equipped-weapon-review.mjs';
import {normalizeWeaponSettings,makeBuildWeaponSettingsUrl} from './build-weapon-settings.mjs';
import {compareBuildAttributeScenarios} from './build-inline-ar.mjs';
import {downloadV117Source,readPinnedV117LocalFile} from './upstream-regulation-v117.mjs';
import {summarizeBuildEffects} from './build-effect-summary.mjs';
import {buildKnownEffectLinks} from './build-effect-handoff.mjs';
import {makeWeaponCompareCandidatesUrl} from './weapon-compare-candidate-handoff.mjs';
import {createBuildEquipDraftUrl} from './build-equip-draft-handoff.mjs';
import {loadPinnedArmorSource,findExactArmor} from './armor-source-optin.mjs';
import {summarizeEquippedArmorMetrics} from './build-armor-metrics.mjs';
import {previewDirectV117ArmorAttributeEffect} from './build-verified-armor-attribute-effect.mjs';
import {previewV117SelectedBuildEffects} from './v117-selected-build-effects.mjs';
import {exactV117RunePhysickSelectedAttributes,previewSelectedRunePhysickArithmetic} from './v117-rune-physick-selected-combo.mjs';
import {observedV117TalismanPair} from './v117-selected-pair-preview.mjs';
import {previewV117ExactTalismanCombination} from './v117-multi-talisman-reference.mjs';
import {SOURCED_TALISMAN_NAMES,addObservedTalismanToBuildSlot} from './talisman-compare-build-picker.mjs';
const byId=id=>document.getElementById(id);
const status=(message,error=false)=>{
 const el=byId('build-loadout-status');el.textContent=message;el.dataset.state=error?'error':'ready';
};
const make=(tag,props={},parent)=>{
 const el=document.createElement(tag);
 for(const [k,v] of Object.entries(props)){
  if(k==='text')el.textContent=v;
  else if(k==='className')el.className=v;
  else if(k==='value')el.value=v;
  else el.setAttribute(k,v);
 }
 if(parent)parent.append(el);
 return el;
};
const field=(parent,label,type='text',attrs={})=>{
 const holder=make('label',{className:'field'},parent);
 make('span',{text:label},holder);
 return make('input',{type,maxlength:'100',...attrs},holder);
};
const state=()=>({
 schemaVersion:1,
 weaponSlots:weaponEntries.map(r=>{const raw=r.upgrade.value.trim();if(raw&&!/^(?:[0-9]|1[0-9]|2[0-5])$/.test(raw))throw new RangeError('Weapon upgrade must be a whole number 0–25.');const settings=normalizeWeaponSettings({variant:r.variant.value,upgrade:raw?Number(raw):null,twoHanded:r.grip.checked},r.select.value);return {id:r.select.value,manualWeight:r.weight.value.trim(),...(settings?{settings}:{})};}),
 armorSlots:armorEntries.map(r=>({name:r.name.value,weight:r.weight.value.trim(),
  weightSource:['community','site-observed'].includes(r.weight.dataset.source)?r.weight.dataset.source:'manual'})),
 talismans:talismanEntries.map(x=>x.value),
 spells:spellEntries.map(x=>x.value),
 crystalTears:tearEntries.map(x=>x.value),
 greatRune:byId('build-loadout-rune').value,
 maxEquipLoad:byId('build-loadout-maximum').value.trim()
});
let catalog=null,weaponEntries=[],armorEntries=[],talismanEntries=[],spellEntries=[],tearEntries=[];
let active=false,latestResult=null,armorReference=null;
const savedKey='buildlab:equipment-loadout:v1';
const topStats=()=>{
 const cls=CLASSES.find(c=>c.name===byId('origin')?.value);
 if(!cls||cls.dlc&&!byId('build-tarnished-pack')?.checked)
  throw new RangeError('Choose an available starting class.');
 const values=[...document.querySelectorAll('#stat-grid [data-stat]')].map(x=>x.value);
 return validateStats(values,cls);
};
const contentOpts=()=>({
 allowSote:byId('build-sote')?.checked===true,
 allowTarnishedPack:byId('build-tarnished-pack')?.checked===true
});
function render(){
 if(!active||!catalog)return;
 clearInlineAr();
 const result=byId('build-loadout-results');result.replaceChildren();
 latestResult=null;
 try{
  const evaluated=evaluateBuildLoadout(state(),catalog,{...contentOpts(),armorReference:armorReference?.armors??null});
  latestResult=evaluated;
  const unwearable=evaluated.compatibility.status==='UNWEARABLE';
  const heading=make('h3',{text:unwearable?
   'Unwearable talisman selection — exact equip load withheld':
   evaluated.exactTotal===null?'Partial loadout — exact equip load withheld':
   'Equipped weight: '+evaluated.exactTotal.toFixed(3)},result);
  heading.dataset.quality=evaluated.exactTotal===null?'partial':'local';
  make('p',{text:(unwearable?'Raw source-weight sum (NOT an equipped load): ':
   'Known weight subtotal: ')+evaluated.knownWeight.toFixed(3)+
   '. '+evaluated.items.length+' occupied weight-bearing slots; '+
   evaluated.unknowns.length+' unresolved weight or equipability issues.'},result);
  if(unwearable){
   const panel=make('section',{className:'build-armor-metric-panel',
    id:'build-talisman-compatibility'},result);
   make('h4',{text:'Talisman compatibility blocks this build'},panel);
   for(const conflict of evaluated.compatibility.conflicts){
    make('p',{text:conflict.names.join(' + ')+' · '+conflict.evidence+
     ' — '+conflict.note},panel);
   }
   make('p',{text:'The selected individual weights can be listed for provenance, but no equipped weight, roll tier, combined stats or numerical source-parity result is certified.'},panel);
  }
  if(evaluated.tier){
   make('p',{text:'Roll tier: '+evaluated.tier.tier+' ('+
    evaluated.tier.percent.toFixed(2)+'% of user-entered maximum). '+
    'This is a load calculation only, not a claim about real source item values.'},result);
  }else if(evaluated.exactTotal===null){
   make('p',{text:unwearable?
    'Roll tier UNSUPPORTED: talisman selection is not equipable. Remove the conflicting item(s).':
    'Roll tier UNSUPPORTED until every occupied weight-bearing slot has a known, non-disputed weight.'},result);
  }else make('p',{text:'Enter your actual maximum equip load to calculate a tier.'},result);
  if(evaluated.unknowns.length){
   const ul=make('ul',{},result);
   for(const u of evaluated.unknowns.slice(0,10))
    make('li',{text:u.slot+': '+u.name+' — '+u.reason},ul);
  }
  if(evaluated.items.length){
   const table=make('table',{className:'loadout-equipment-table'},result);
   const header=make('tr',{},make('thead',{},table));
   for(const key of ['Slot','Item','Weight','Value provenance'])make('th',{text:key,scope:'col'},header);
   const tb=make('tbody',{},table);
   for(const item of evaluated.items){
    const tr=make('tr',{},tb);
    for(const v of [item.slot,item.name,item.weight===null?'UNKNOWN':String(item.weight),item.provenance])
     make('td',{text:v},tr);
   }
  }
  // The separate opt-in armor roster can also populate Build's armor-only
  // negations/resistances/poise; unknown entries never turn into zero.
  // Link an actually evaluated, fully known EQUIPPED weight to the
  // independent Equip Load / Endurance workflow. A shortlist, incomplete
  // slots, unknown source weight or unwearable talismans NEVER passes a
  // fabricated total. Destination requires explicit user acceptance.
  if(evaluated.exactTotal!==null&&!unwearable&&evaluated.items.length>0){
   const panel=make('section',{
    className:'build-armor-metric-panel',id:'build-equip-load-draft-handoff'
   },result);
   make('h3',{text:'Continue · roll thresholds and Endurance target'},panel);
   try{
    const url=createBuildEquipDraftUrl(location.href,evaluated.exactTotal,
     evaluated.state.maxEquipLoad);
    const a=make('a',{href:url},panel);
    a.textContent='Review this equipped-weight draft in Equip Load →';
    make('p',{text:'Transfers the '+evaluated.exactTotal.toFixed(3)+
     ' calculated equipped weight'+(evaluated.state.maxEquipLoad?
      ' and your entered max load '+evaluated.state.maxEquipLoad:' (max load not entered)')+
     '. This is a source-labelled DRAFT. Manual, pinned community, and public-site weights are not certified current-game equipment. The next page will NOT populate the actual-value checker until you explicitly accept it, and the Endurance finder is only an estimate.'},panel);
   }catch(error){
    make('p',{text:'Draft transfer withheld: '+error.message+
     '. Please check the equipped weight and maximum load in your game.'},panel);
   }
  }else{
   make('p',{text:'Equip Load transfer unavailable: this Build has an unknown item weight or an unwearable equipment combination. Supply valid weights and compatible equipped slots; do not infer an exact total from the known subtotal.'},result);
  }
  // One-click transfer of EQUIPPED special items ONLY; no attack type,
  // buff activation, motion, fake AR, or enemy values silently inferred.
  const specialByName=new Map(SPECIAL_TALISMAN_EFFECTS.map(x=>[x.name,x.id]));
  const chestByName=new Map(SPECIAL_CHEST_EFFECTS.map(x=>[x.name,x.id]));
  const headByName=new Map(SPECIAL_HEAD_EFFECTS.map(x=>[x.name,x.id]));
  const knownTal= [...new Set(evaluated.state.talismans.filter(x=>specialByName.has(x)).map(x=>specialByName.get(x)))];
  const chest=chestByName.get(evaluated.state.armorSlots[1]?.name)||'';
  const head=headByName.get(evaluated.state.armorSlots[0]?.name)||'';
  if(!unwearable&&(knownTal.length||chest||head)){
   const link=new URL('../damage-calculator/',location.href);
   if(knownTal.length)link.searchParams.set('special',knownTal.join(','));
   if(chest)link.searchParams.set('sarmor',chest);
   if(head)link.searchParams.set('shead',head);
   const el=make('section',{className:'build-armor-metric-panel',
    id:'build-special-combat-handoff'},result);
   make('h3',{text:'Continue · situational combat effects'},el);
   const a=make('a',{href:link.toString()},el);
   a.textContent='Open Damage special effects with equipped items';
   make('p',{text:'Transfers '+knownTal.length+' modeled talisman(s)'+
    (chest?' and '+evaluated.state.armorSlots[1].name:'')+
    (head?' and '+evaluated.state.armorSlots[0].name:'')+
    '. Choose actual attack, HP/stance, and status proc/time conditions there. Selecting a bleed/poison talisman or head armor NEVER assumes a status proc has occurred. Enter AR and enemy defenses yourself; other effects are not automatically applied.'},el);
  }
  const armorStats=summarizeEquippedArmorMetrics(evaluated.state,armorReference?.armors??null);
  if(armorStats.equipped>0){
   const panel=make('section',{className:'build-armor-metric-panel',
    id:'build-armor-metric-summary'},result);
   make('h3',{text:'Equipped armor reference · 13 source metrics'},panel);
   if(!armorStats.sourceLoaded){
    make('p',{text:'Load the optional 568-piece pinned armor reference above to calculate '+
     'armor-only Poise, resistance and damage negation. Selected names alone do not prove game values.'},panel);
   }else{
    make('p',{text:armorStats.matched+' of '+armorStats.equipped+
     ' equipped armor names uniquely matched to the pinned community source. '+
     'Missing or malformed source fields remain UNKNOWN; these totals exclude weapon, '+
     'talisman, Rune, Physick and active-effect modifiers.'},panel);
    if(armorStats.missingNames.length)
     make('p',{text:'Unmatched equipped armor: '+armorStats.missingNames.join(' · ')},panel);
    const wrap=make('div',{className:'table-wrap'},panel);
    const table=make('table',{className:'loadout-equipment-table'},wrap);
    const head=make('tr',{},make('thead',{},table));
    for(const col of ['Armor-only metric','Result','Data coverage'])
     make('th',{text:col,scope:'col'},head);
    const body=make('tbody',{},table);
    for(const field of Object.values(armorStats.metrics)){
     const row=make('tr',{},body);
     for(const label of [field.label,
      field.value===null?'UNKNOWN':
       field.kind==='negation'?field.value.toFixed(2)+'%':String(field.value)+' points',
      field.known+'/'+field.total+' matching pieces'])
      make('td',{text:label},row);
    }
    make('p',{text:'Armor-source model only. Negation percentages combine multiplicatively '+
     'from rounded community fields; poise and resistance points add. '+
     'Not a separate Tarnished.dev v1.17 same-input numeric validation.'},panel);
   }
  }
  // Only the independently twice-observed Circlet of Light +INT/FAI/ARC effect.
  // NEVER feed these isolated preview stats into level, AR, spell or defense
  // math until those combined scenarios have real-site evidence.
  const effect=previewDirectV117ArmorAttributeEffect(topStats(),evaluated.state,armorReference?.armors??null);
  if(effect.status!=='no-proven-effect'){
   const box=make('section',{className:'build-armor-metric-panel',
    id:'build-direct-effect-result'},result);
   make('h3',{text:'Directly checked armor attribute effect · v1.17'},box);
   if(effect.preview){
    make('p',{text:'Base -> standalone item effect: '+
     ['VIG','MND','END','STR','DEX','INT','FAI','ARC'].map((k,i)=>
      k+' '+topStats()[i]+' → '+effect.preview[i]).join(' · ')},box);
   }
   make('p',{text:effect.status+': '+effect.note},box);
  }
  const effectSelection=previewV117SelectedBuildEffects(topStats(),evaluated.state,{
    origin:byId('origin')?.value??'unverified'
  });
  if(effectSelection.items.length){
   const panel=make('section',{className:'build-armor-metric-panel',
     id:'build-v117-isolated-effect-results'},result);
   make('h3',{text:'Independently checked selected-item effects · public v1.17'},panel);
   for(const one of effectSelection.items){
    const row=make('div',{className:'build-loadout-effect-row'},panel);
    make('h4',{text:one.name+' · '+one.kind+' · '+one.status},row);
    if(one.values)make('p',{text:effectSelection.labels.map((k,i)=>k+' '+topStats()[i]+' → '+one.values[i]).join(' · ')},row);
    if(one.siteObserved){
     const ref=one.siteObserved;
     make('p',{text:'Actual single-talisman Wretch10 · HP '+ref.vitals.HP+
      ' · FP '+ref.vitals.FP+' · Stamina '+ref.vitals.Stamina+
      ' · Discovery '+ref.vitals.Discovery+
      ' · Max Equip Load '+ref.maxEquipLoad.toFixed(1)+
      ' · Weight '+ref.weight.toFixed(1)},row);
     const neg=['physical','strike','slash','pierce','magic','fire','lightning','holy'];
     make('p',{text:'Actual displayed damage negation: '+
      neg.map(k=>k+' '+ref.defensiveFields[k]+'%').join(' · ')},row);
    }
    make('p',{text:one.note},row);
   }
   make('p',{text:effectSelection.note},panel);
  }
  const activeRune=byId('build-v117-rune-active')?.checked===true;
  const activePhysick=byId('build-v117-physick-active')?.checked===true;
  const effects=summarizeBuildEffects(topStats(),evaluated.state,{origin:byId('origin').value,
   allowTarnishedPack:contentOpts().allowTarnishedPack,runeActive:activeRune,physickActive:activePhysick,
   armorReference:armorReference?.armors??null});
  renderInlineAr(evaluated,effects);
  if(effects.entries.length||effects.unknown.length||effects.inactive.length||effects.conflicts.length){
   const panel=make('section',{className:'build-armor-metric-panel',id:'build-effect-summary'},result);
   make('h3',{text:'Equipment & active effects · attribute summary'},panel);
   make('p',{text:effects.status==='exact-reference'?'Exact reference-site attribute scene (not game-client certified).':effects.status==='incompatible'?'Incompatible talismans: combined attributes withheld.':effects.status==='cap-unresolved'?'Attribute cap unresolved: combined values withheld.':'Known attribute effects only · not a complete equipped build.'},panel);
   if(effects.scenario){
    const wrap=make('div',{className:'table-wrap',tabindex:'0','aria-label':'Base and known bonus attributes'},panel);
    const table=make('table',{className:'datatable'},wrap),head=make('tr',{},make('thead',{},table));
    for(const name of ['Attribute','Base','Known bonus','Scenario subtotal'])make('th',{text:name,scope:'col'},head);
    const body=make('tbody',{},table);
    effects.labels.forEach((k,i)=>{const tr=make('tr',{},body);for(const v of [k,effects.base[i],effects.bonuses[i],effects.scenario[i]])make('td',{text:String(v)},tr);});
   }
   const items=make('ul',{},panel);
   for(const e of effects.entries)make('li',{text:e.name+' · '+e.evidence+' · '+(e.delta.map((n,i)=>n?effects.labels[i]+' +'+n:'').filter(Boolean).join(', ')||'No attribute delta in this reference; non-attribute effects separate')},items);
   for(const e of effects.inactive)make('li',{text:e.name+' · OFF, no bonus applied'},items);
   for(const e of effects.unknown)make('li',{text:e.name+' · unresolved: '+e.reason},items);
   make('p',{text:effects.note??'Resolve conflicting items before calculating any combined attribute scenario.'},panel);
   const names=evaluated.state.weaponSlots.filter(s=>s.id).map(s=>catalog?.weapons.find(w=>w.id===s.id)?.name).filter(Boolean);
   const handoff=buildKnownEffectLinks(effects,names);
   if(handoff){
    const box=make('div',{className:'workbench-actions',id:'build-known-effect-links'},panel);
    make('a',{className:'btn alt',href:handoff.spellUrl,referrerpolicy:'no-referrer',text:'Use preview attributes in spell calculator →'},box);
    for(const w of handoff.weapons)make('a',{className:'btn alt',href:w.href,referrerpolicy:'no-referrer',text:'Preview AR: '+w.name+' →'},box);
    make('p',{className:'note',text:handoff.note},panel);
   }
  }
  const activeSite=exactV117ActivationState(topStats(),evaluated.state,{
   origin:byId('origin')?.value??'unverified',
   runeActive:activeRune,physickActive:activePhysick
  });
  if(activeSite.status==='EXACT_V117_ACTIVATION_STATE_MATCH'){
   const p=make('section',{className:'build-armor-metric-panel',
    id:'build-v117-active-rune-physick'},result);
   make('h3',{text:'Actual v1.17 reference activation · two independent Chrome reads'},p);
   make('p',{text:'Great Rune '+(activeRune?'ON':'OFF')+' · Physick '+(activePhysick?'ON':'OFF')},p);
   make('p',{text:['VIG','MND','END','STR','DEX','INT','FAI','ARC']
    .map((key,i)=>key+' '+activeSite.final[i]).join(' · ')},p);
   make('p',{text:'Reference HP '+activeSite.scene.hp+' · FP '+activeSite.scene.fp+
    ' · Stamina '+activeSite.scene.stamina+' · Max Equip Load '+activeSite.scene.maxLoad.toFixed(1)+
    ' · Physical Defense '+activeSite.scene.physicalDefense+
    ' · Magic Defense '+activeSite.scene.magicDefense},p);
   make('p',{text:activeSite.note+
    ' These are explicitly activated reference preview values; they are NOT silently applied to the Build optimizer or equipment AR.'},p);
  }else if(evaluated.state.greatRune&&evaluated.state.crystalTears.some(Boolean)){
   const p=make('section',{className:'build-armor-metric-panel'},result);
   make('p',{text:'Rune/Physick numeric parity not established for these exact inputs: '+activeSite.note},p);
  }
  const mixed=exactV117MixedTalismanRuneTear(topStats(),evaluated.state,{
   origin:byId('origin')?.value??'unknown',
   runeActive:activeRune,physickActive:activePhysick
  });
  if(mixed.status==='EXACT_V117_MIXED_THREE_CATEGORY_STATS_MATCH'){
   const panel=make('section',{className:'build-armor-metric-panel',
    id:'build-v117-mixed-talisman-rune-tear'},result);
   make('h3',{text:'Directly verified 3-category v1.17 equipment effects · 2 browsers'},panel);
   make('p',{text:"Starscourge Heirloom + Godrick's Rune "+
    (activeRune?'ON':'OFF')+' + INT-knot Physick '+(activePhysick?'ON':'OFF')},panel);
   make('p',{text:['VIG','MND','END','STR','DEX','INT','FAI','ARC']
    .map((k,i)=>k+' '+mixed.final[i]).join(' · ')},panel);
   const x=mixed.source;
   make('p',{text:'Site HP '+x.hp+' · FP '+x.fp+' · Stamina '+x.stamina+
    ' · Max Load '+x.maxLoad.toFixed(1)+' · Weight '+x.equippedWeight.toFixed(1)+
    ' · Physical Defense '+x.physicalDefense+' · Magic Defense '+x.magicDefense},panel);
   make('p',{text:mixed.note},panel);
  }
  const directPair=observedV117TalismanPair(topStats(),evaluated.state,{
   origin:byId('origin')?.value??'unverified'
  });
  if(directPair.status==='direct-site-same-input-selected-pair'){
   const x=directPair.record;
   const p=make('section',{className:'build-armor-metric-panel',
    id:'build-v117-verified-pair'},result);
   make('h3',{text:'Directly measured two-talisman Build · public v1.17'},p);
   make('p',{text:x.combo.join(' + ')+' · direct-site-same-input-selected-pair'},p);
   make('p',{text:'Full observed attributes: '+
    ['VIG','MND','END','STR','DEX','INT','FAI','ARC'].map((k,i)=>
     k+' '+x.stats[i]).join(' · ')},p);
   make('p',{text:'Observed HP '+x.vitals.HP+' · FP '+x.vitals.FP+
    ' · Stamina '+x.vitals.Stamina+' · Discovery '+x.vitals.Discovery+
    ' · Max Equip Load '+x.maxEquipLoad.toFixed(1)+
    ' · Equipped pair weight '+x.weight.toFixed(1)},p);
   make('p',{text:'Actual combined damage negation: '+
    ['physical','strike','slash','pierce','magic','fire','lightning','holy']
     .map(k=>k+' '+x.metrics[k]+'%').join(' · ')},p);
   make('p',{text:directPair.note},p);
  }
  const composition=calculateV117BuildTalismanAttributeComposition(
   topStats(),evaluated.state.talismans,{
    origin:byId('origin')?.value??'unverified',
    hasOtherEquipment:evaluated.state.weaponSlots.some(x=>x.id)||
     evaluated.state.armorSlots.some(x=>x.name)||evaluated.state.spells.some(Boolean),
    activeOtherEffects:evaluated.state.crystalTears.some(Boolean)||!!evaluated.state.greatRune
   });
  if(composition.status!=='NO_TALISMANS'){
   const panel=make('section',{className:'build-armor-metric-panel',
    id:'build-v117-independent-talisman-stats'},result);
   make('h3',{text:'Independently computed talisman attribute bonuses'},panel);
   make('p',{text:composition.status},panel);
   if(composition.final){
    make('p',{text:'Computed final eight attributes: '+
     composition.labels.map((label,i)=>label+' '+topStats()[i]+' + '+
      composition.bonuses[i]+' = '+composition.final[i]).join(' · ')},panel);
   }else{
    make('p',{text:'No combined attributes published. Incompatible, unknown or over-cap effects cannot be treated as zeros.'},panel);
   }
   if(composition.computedVitals){
    const vit=composition.computedVitals;
    make('p',{text:'Independently computed equipment stats: HP '+vit.HP+
     ' · FP '+vit.FP+' · Stamina '+vit.Stamina+' · Discovery '+vit.Discovery+
     ' · max load '+vit.maxEquipLoad.toFixed(1)+' · equipped talisman weight '+vit.weight.toFixed(1)+
     ' · all-type damage negation '+vit.damageNegation+'%'},panel);
    make('p',{text:composition.reference?.matched?
     'All seven computed fields above agree with the identical two-browser Wretch10 reference combination.':
     'These percentages and vitals are inferred from isolated reference effects and the independently measured naked base curves. They are not certified for an arbitrary combined Build.'},panel);
   }
   make('p',{text:composition.reference?.matched?
    'The calculated eight final attributes match the actual two-browser Tarnished.dev v1.17 combined Wretch10 result in this exact selected order. '+
    'Other measured HP/defenses/negations are displayed separately, not inferred.':
    'This is an arithmetic composition of individually observed attribute deltas, NOT a full same-input website Build verification. '+
    'Combined HP, max load, negation, attack and defense are NOT derived.'},panel);
  }
  const multi=previewV117ExactTalismanCombination(topStats(),evaluated.state,{
   origin:byId('origin')?.value??'unverified'
  });
  if(multi.status==='direct-site-same-input-combination'&&!directPair.record){
   const p=multi.observation;
   const panel=make('section',{className:'build-armor-metric-panel',
    id:'build-v117-combined-talisman-reference'},result);
   make('h3',{text:'Directly observed multitalisman reference · public v1.17'},panel);
   make('p',{text:p.names.join(' + ')},panel);
   make('p',{text:'Actual Wretch10 final attributes: '+
    ['VIG','MND','END','STR','DEX','INT','FAI','ARC'].map((k,i)=>k+' '+p.stats[i]).join(' · ')},panel);
   make('p',{text:'Actual HP '+p.vitals.HP+' · FP '+p.vitals.FP+
    ' · Stamina '+p.vitals.Stamina+' · Discovery '+p.vitals.Discovery+
    ' · Weight '+p.weight.toFixed(1)+' · Maximum Equip Load '+p.maxEquipLoad.toFixed(1)},panel);
   make('p',{text:'Actual per-type damage negation: '+
    ['physical','strike','slash','pierce','magic','fire','lightning','holy']
     .map(k=>k+' '+p.negation[k]+'%').join(' · ')},panel);
   make('p',{text:'Actual physical/magic defense '+p.vitals['Physical Defense']+
    ' / '+p.vitals['Magic Defense']+'; Immunity '+p.vitals.Immunity+
    ', Robustness '+p.vitals.Robustness+', Focus '+p.vitals.Focus+
    ', Vitality '+p.vitals.Vitality},panel);
   make('p',{text:multi.note},panel);
  }else if(multi.status==='source-exclusivity-observed'){
   const panel=make('section',{className:'build-armor-metric-panel',
    id:'build-v117-combined-talisman-exclusion'},result);
   make('h3',{text:'Reference-site equipped-item restriction'},panel);
   make('p',{text:multi.note},panel);
  }else if(evaluated.state.talismans.filter(Boolean).length>=2&&
   directPair.status!=='direct-site-same-input-selected-pair'){
   const panel=make('section',{className:'build-armor-metric-panel',
    id:'build-v117-combined-talisman-unverified'},result);
   make('h3',{text:'Combined talisman effects not source-verified for these inputs'},panel);
   make('p',{text:multi.status+': '+multi.note},panel);
   make('p',{text:'Individual effect previews are not combined HP, defense, discovery, stamina or damage-negation predictions. An equipment-weight subtotal is not a source-proven full Build.'},panel);
  }
  const opts=contentOpts();
  const selected=state().weaponSlots.filter(x=>x.id);
  if(selected.length){
   const box=make('div',{className:'build-loadout-ar-links'},result);
   make('p',{text:'Selected weapons: open optional v1.17 reference AR using current Build stats (separate source opt-in required).'},box);
   try{
    const base=topStats(),stats=base.slice(3);
    const review=reviewEquippedWeapons(evaluated.state,catalog,base,{
     origin:byId('origin').value,...opts,armorReference:armorReference?.armors??null});
    const panel=make('section',{className:'build-armor-metric-panel',id:'build-equipped-weapon-review'},box);
    make('h3',{text:'Equipped weapon readiness · base attributes'},panel);
    make('p',{text:review.rows.length+' occupied weapon slots · '+review.knownCount+' with known requirements · '+review.oneHandEligible+' meet 1H · '+review.twoHandEligible+' meet 2H source assumptions.'},panel);
    const wrap=make('div',{className:'table-wrap',tabindex:'0','aria-label':'Equipped weapon readiness'},panel);
    const table=make('table',{className:'datatable'},wrap);
    const head=make('tr',{},make('thead',{},table));
    for(const label of ['Slot','Weapon','1H requirements','2H requirements','Weight'])make('th',{text:label,scope:'col'},head);
    const body=make('tbody',{},table);
    const requirement=(r,grip)=>!r.known?(r.sourceDisputed?'DISPUTED':'UNKNOWN'):
     r[grip+'Points']===0?'Met':r[grip+'Missing'].map(x=>x.stat+' +'+x.points).join(', ');
    for(const row of review.rows){
     const tr=make('tr',{},body);
     for(const value of [row.slot,row.name,requirement(row,'oneHand'),requirement(row,'twoHand'),row.weight===null?'UNKNOWN':String(row.weight)])
      make('td',{text:value},tr);
    }
    make('p',{text:review.note},panel);
    if(review.comparisonUrl){
     make('a',{id:'build-equipped-compare',href:review.comparisonUrl,className:'btn alt',text:'Compare equipped weapons →',referrerpolicy:'no-referrer'},panel);
    }else if(review.compareSelectionRequired){
     make('p',{text:'Choose two to four distinct equipped weapons for one comparison. No slots are silently dropped.'},panel);
     const picks=review.uniqueNames.map(name=>{
      const label=make('label',{className:'field'},panel);
      const check=make('input',{type:'checkbox'},label);make('span',{text:name},label);
      return {name,check};
     });
     const link=make('a',{id:'build-equipped-compare',className:'btn alt',text:'Compare selected weapons →',referrerpolicy:'no-referrer'},panel);
     link.hidden=true;
     const feedback=make('p',{role:'status','aria-live':'polite',text:'Select 2–4 weapons.'},panel);
     const update=()=>{
      const names=picks.filter(x=>x.check.checked).map(x=>x.name);
      if(names.length<2||names.length>4){link.hidden=true;link.removeAttribute('href');feedback.textContent='Select 2–4 weapons.';return;}
      link.href=makeWeaponCompareCandidatesUrl(names,stats);link.hidden=false;
      feedback.textContent=names.length+' weapons selected. Confirm source variants after opening.';
     };
     for(const pick of picks)pick.check.addEventListener('change',event=>{event.stopPropagation();update();});
     for(const pick of picks)pick.check.addEventListener('input',event=>event.stopPropagation());
    }
    for(const slot of selected){
     const weapon=catalog.weapons.find(w=>w.id===slot.id);
     if(!weapon||weapon.expansion==='Shadow of the Erdtree'&&!opts.allowSote||
      weapon.expansion==='Tarnished Pack'&&!opts.allowTarnishedPack)continue;
     const href=makeBuildWeaponSettingsUrl(weapon.name,stats,slot.settings);
     const description=slot.settings?' · '+[slot.settings.variant||'Choose affinity',slot.settings.upgrade===null?'Choose upgrade':'+'+slot.settings.upgrade,slot.settings.twoHanded?'2H':'1H'].join(' · '):'';
     const link=make('a',{href,className:'btn alt',text:'AR: '+weapon.name+description},box);
     link.referrerPolicy='no-referrer';
    }
   }catch{
    make('p',{text:'Correct your eight Build attributes before creating AR links.'},box);
   }
  }
  make('p',{text:evaluated.warnings.join(' ')},result);
  status('Loadout evaluated locally. '+(evaluated.unknowns.length?
   'Unknown weights remain excluded from exact totals.':'All occupied equipment slots have explicit or source-reported weights.'));
 }catch(error){
  clearInlineAr();
  if(inlineSource&&!inlineLoading)byId('build-inline-ar-status').textContent='Invalid loadout: '+error.message;
  status('Loadout blocked: '+error.message,true);
  make('p',{text:'No equipped-weight result was published. '+error.message},result);
 }
}
let inlineSource=null,inlineRevision=0,inlineController=null,inlineLoading=false;
const clearInlineAr=()=>{for(const id of ['build-inline-ar-results','build-inline-effects-results'])byId(id).hidden=true;for(const id of ['build-inline-ar-rows','build-inline-effects-rows'])byId(id).replaceChildren();byId('build-inline-effects-status').textContent='';};
function renderInlineAr(evaluated,effects){
 if(!inlineSource)return;
 const status=byId('build-inline-ar-status');
 try{
  const comparison=compareBuildAttributeScenarios(inlineSource,evaluated.state,catalog,topStats().slice(3),effects);
  const rows=comparison.base;
  const body=byId('build-inline-ar-rows');
  for(const row of rows){
   const tr=make('tr',{},body);
   const verdict=row.status==='calculated'?(row.defaulted?'Default affinity and/or +0 used. ':'')+'Nominal source AR. '+row.scopeFlags.join(' · '):
    row.status==='requirements-unmet'?'Requirements unmet: '+row.missing.map(x=>typeof x==='string'?x:JSON.stringify(x)).join(', '):row.reason;
   for(const v of [row.slot,row.weapon,row.variant??'—',row.upgrade===null?'—':'+'+row.upgrade,row.grip,row.total??'—',...['physical','magic','fire','lightning','holy'].map(k=>row.components?.[k]??'—'),verdict])make('td',{text:String(v)},tr);
  }
  byId('build-inline-ar-results').hidden=!rows.length;
  const target=byId('build-inline-effects-rows');
  const formatCatalysts=r=>r?.catalysts?.length?r.catalysts.map(c=>c.label+': '+(c.scaling===null?'Unavailable ('+c.reason+')':String(c.scaling))).join(' · '):'—';
  for(const pair of comparison.rows){
   const b=pair.base,p=pair.preview;
   if(!p&&!b.catalysts.length)continue;
   const tr=make('tr',{},target);
   const delta=b.total!==null&&p?.total!=null?(p.total-b.total):null;
   for(const v of [b.slot,b.weapon,b.total??'Unavailable',p?p.total??'Unavailable':'—',delta===null?'—':(delta>0?'+':'')+delta,formatCatalysts(b),formatCatalysts(p),p?.status==='requirements-unmet'?'Preview requirements unmet':p?.status==='unavailable'?p.reason:p?'Known attributes only':'Base catalyst scaling only'])make('td',{text:String(v)},tr);
  }
  byId('build-inline-effects-results').hidden=!target.children.length;
  if(target.children.length)byId('build-inline-effects-status').textContent=(comparison.preview?'Known-attribute preview STR/DEX/INT/FAI/ARC: '+comparison.attributes.join(' / ')+'. '+effects.unknown.length+' unresolved equipment or effect entries. ':'No changed known combat attributes; base scaling only. ')+comparison.note;
  status.textContent=rows.length?rows.filter(x=>x.status==='calculated').length+'/'+rows.length+' equipped slots calculated from pinned v1.17 parameters. Base allocated attributes only; no passive, buff, skill, spell or actual enemy damage. Missing choices use source default and/or +0 explicitly. No current-game certification.':'Source ready. Choose equipment to see AR.';
 }catch(e){clearInlineAr();status.textContent='Calculation unavailable: '+e.message;}
}
async function loadInlineAr(loader){
 const job=++inlineRevision;inlineController?.abort();inlineController=new AbortController();
 inlineSource=null;inlineLoading=true;clearInlineAr();
 const btn=byId('build-inline-ar-load'),status=byId('build-inline-ar-status');
 btn.disabled=true;status.textContent='Loading the requested v1.17 reference source…';
 try{
  const response=await loader(inlineController.signal);
  if(job!==inlineRevision)return;
  inlineSource=JSON.parse(response.text);inlineLoading=false;btn.disabled=false;render();
 }catch(e){if(job!==inlineRevision)return;inlineLoading=false;btn.disabled=false;status.textContent='Source unavailable: '+e.message;}
}
byId('build-inline-ar-load').addEventListener('click',()=>loadInlineAr(signal=>downloadV117Source(fetch,{signal})));
byId('build-inline-ar-file').addEventListener('change',()=>{const file=byId('build-inline-ar-file').files?.[0];if(file)loadInlineAr(()=>readPinnedV117LocalFile(file));});
byId('build-inline-ar-clear').addEventListener('click',()=>{inlineRevision++;inlineController?.abort();inlineSource=null;inlineLoading=false;clearInlineAr();byId('build-inline-ar-load').disabled=false;byId('build-inline-ar-file').value='';byId('build-inline-ar-status').textContent='Reference removed from this session.';});
function fill(stateInput){
 const v=validateBuildLoadout(stateInput);
 // Before writing ANY equipped slot, verify source IDs and DLC availability.
 // Incompatible talismans/unknown weights remain explicitly PARTIAL and are
 // not silently interpreted as a valid equip-load number.
 evaluateBuildLoadout(v,catalog,{...contentOpts(),armorReference:armorReference?.armors??null});
 for(let i=0;i<6;i++){
  const id=v.weaponSlots[i].id;
  if(id&&!catalog.weapons.some(w=>w.id===id))
   throw new RangeError('Imported weapon ID is not in the current catalog: '+id);
 }
 weaponEntries.forEach((r,i)=>{const slot=v.weaponSlots[i];r.select.value=slot.id;r.weight.value=slot.manualWeight;r.variant.value=slot.settings?.variant??'';r.upgrade.value=slot.settings?.upgrade??'';r.grip.checked=slot.settings?.twoHanded===true;});
 armorEntries.forEach((r,i)=>{
  r.name.value=v.armorSlots[i].name;r.weight.value=v.armorSlots[i].weight;
  r.weight.dataset.source=v.armorSlots[i].weightSource;
 });
 talismanEntries.forEach((x,i)=>{x.value=v.talismans[i];});
 spellEntries.forEach((x,i)=>{x.value=v.spells[i];});
 tearEntries.forEach((x,i)=>{x.value=v.crystalTears[i];});
 byId('build-loadout-rune').value=v.greatRune;
 // Draft schema stores item selections, not active transient effects. Never
 // carry prior activation switches into a newly imported/restored loadout.
 byId('build-v117-rune-active').checked=false;
 byId('build-v117-physick-active').checked=false;
 byId('build-loadout-maximum').value=v.maxEquipLoad;
 render();
}
function createInputs(){
 const weapons=byId('build-loadout-weapons'),armor=byId('build-loadout-armor');
 const sorted=[...catalog.weapons].sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
 for(const slot of LOADOUT_WEAPON_SLOTS){
  const box=make('div',{className:'build-loadout-item'},weapons);
  const label=make('label',{className:'field'},box);
  make('span',{text:slot},label);
  const select=make('select',{},label);
  make('option',{value:'',text:'— Empty slot —'},select);
  for(const w of sorted){
   const label=w.name+(w.expansion?' · '+w.expansion:'')+
    (w.weight===null?' · weight UNKNOWN':'');
   make('option',{value:w.id,text:label},select);
  }
  const w=field(box,'Optional in-game weight override','number',{
   placeholder:'Only if source weight is unknown/disputed',
   min:'0',max:'999',step:'0.001',inputmode:'decimal'
  });
  // A user changing the weapon must not inherit an in-game manual weight
  // override entered for a different weapon. Programmatic validated imports
  // still restore both the selected ID and its explicitly saved override.
  const settings=make('details',{className:'build-weapon-settings'},box);
  make('summary',{text:'Optional affinity, upgrade & grip'},settings);
  const variant=field(settings,'Exact source variant (optional)','text',{placeholder:'e.g. Keen Uchigatana',maxlength:'110'});
  const upgrade=field(settings,'Requested upgrade (+0–25)','text',{placeholder:'Leave blank to choose later',inputmode:'numeric',maxlength:'2'});
  const gripLabel=make('label',{className:'ar-check'},settings);
  const grip=make('input',{type:'checkbox'},gripLabel);make('span',{text:'Two-handed preview'},gripLabel);
  make('p',{className:'note',text:'Requests only. The AR tool must confirm the exact variant and supported upgrade from its loaded source; no compatibility or effective AR is assumed.'},settings);
  select.addEventListener('change',()=>{w.value='';variant.value='';upgrade.value='';grip.checked=false;});
  weaponEntries.push({select,weight:w,variant,upgrade,grip});
 }
 for(const slot of LOADOUT_ARMOR_SLOTS){
  const box=make('div',{className:'build-loadout-item'},armor);
  const name=field(box,slot+' armor name', 'text',{placeholder:'Enter equipped item name'});
  const weight=field(box,'In-game item weight','number',{
   placeholder:'Unknown until provided',min:'0',max:'999',step:'0.001',inputmode:'decimal'
  });
  weight.dataset.source='manual';
  name.addEventListener('input',()=>{
   // An entered weight belongs to its old item name, whether it was
   // manually typed or loaded from an opt-in historical source.
   weight.value='';weight.dataset.source='manual';
   const match=findExactArmor(armorReference?.armors,slot,name.value);
   if(match&&weight.value.trim()===''){
    weight.value=String(match.weight);weight.dataset.source='community';
   }
  });
  weight.addEventListener('input',()=>{weight.dataset.source='manual';});
  armorEntries.push({name,weight});
 }
 const talismans=byId('build-loadout-talismans');
 for(let i=0;i<4;i++)talismanEntries.push(field(talismans,'Talisman '+(i+1),'text',{
  placeholder:'Exact name; 1 isolated reference effect is supported'
 }));
 // Opt-in, non-destructive picker. The source table is already bundled in
 // first-party JavaScript as 14 observed Wretch-10 single-item scenes.
 const selectorPanel=make('div',{className:'build-armor-metric-panel',id:'build-talisman-source-picker'},talismans);
 make('h4',{text:'Equip one of 14 independently observed talismans'},selectorPanel);
 make('p',{text:'Pick an item for the first empty talisman slot. Duplicate items and incompatible variants are rejected. Other equipment, class and stats are not modified. Isolated public v1.17 values are NOT stacked or promoted to current-game damage.'},selectorPanel);
 const chooserLabel=make('label',{className:'field'},selectorPanel);
 make('span',{text:'Select observed talisman'},chooserLabel);
 const chooser=make('select',{'id':'build-talisman-observed-select','aria-label':'Choose a source-observed talisman'},chooserLabel);
 make('option',{value:'',text:'— Select a source-observed talisman —'},chooser);
 for(const name of SOURCED_TALISMAN_NAMES)make('option',{value:name,text:name},chooser);
 const chooseButton=make('button',{type:'button',className:'btn alt',
  id:'build-talisman-observed-add',text:'Equip in first empty talisman slot'},selectorPanel);
 const feedback=make('p',{id:'build-talisman-observed-status',className:'note',
  role:'status','aria-live':'polite',text:'No selection applied. One-at-a-time talisman values remain source-reference only.'},selectorPanel);
 const researchLink=make('a',{href:'../talismans/',target:'_blank',rel:'noopener noreferrer',
  text:'Compare 14 independent talisman scenarios in another tab'},selectorPanel);
 researchLink.className='btn alt';
 chooseButton.addEventListener('click',()=>{
  try{
   if(!active)throw new RangeError('Open the equipment planner first.');
   topStats(); // never apply to an invalid character allocation.
   const selected=addObservedTalismanToBuildSlot(state(),chooser.value);
   fill(selected.state);
   feedback.textContent='Added '+selected.sourceName+' to talisman slot '+(selected.slotIndex+1)+
    '. '+selected.warning;
   status('Talisman slot '+(selected.slotIndex+1)+' updated; all other equipment is preserved.');
  }catch(error){
   feedback.textContent='Not equipped: '+String(error?.message??error).slice(0,280);
   status('Talisman addition blocked; no changes applied.',true);
  }
 });

 // These are five ACTUAL whole-Build multi-talisman source observations.
 // The preset deliberately clears the previous equipment and character state.
 const presetPanel=make('div',{className:'build-armor-metric-panel'},talismans);
 make('p',{text:'Live reference-backed Build scenarios (Wretch 10×8, no other equipment):'},presetPanel);
 const preset=make('select',{'aria-label':'Choose a twice-observed reference talisman combination'},presetPanel);
 make('option',{value:'',text:'Select one of 5 directly measured talisman combinations'},preset);
 for(const row of V117_EXACT_TALISMAN_COMBOS){
  make('option',{value:String(row.index),text:row.names.join(' + ')},preset);
 }
 const apply=make('button',{type:'button',className:'btn alt',
  text:'Load selected reference Build (replaces current stats and all gear)'},presetPanel);
 apply.addEventListener('click',()=>{
  const selected=V117_EXACT_TALISMAN_COMBOS.find(x=>String(x.index)===preset.value);
  if(!selected){
   status('Choose an observed reference Build from the list first.',true);return;
  }
  if(!active)return;
  // fill does not reset base attributes; do both explicitly to avoid any
  // invalid claim that an effect observed at Wretch10 applies elsewhere.
  const fresh=emptyBuildLoadout();
  fresh.talismans=selected.names.concat(Array(4-selected.names.length).fill(''));
  fresh.maxEquipLoad=String(selected.maxEquipLoad);
  fill(fresh);
  const origin=byId('origin');
  if(origin){origin.value='Wretch';origin.dispatchEvent(new Event('change',{bubbles:true}));}
  const statInputs=[...document.querySelectorAll('#stat-grid [data-stat]')];
  if(statInputs.length!==8){
   status('Reference preset blocked: the eight original attribute inputs are missing.',true);return;
  }
  for(const input of statInputs)input.value='10';
  statInputs[0].dispatchEvent(new Event('input',{bubbles:true}));
  render();
  status('Loaded exact twice-observed Wretch10 '+selected.names.join(' + ')+
   ' scene. Previous equipment and stats were replaced. Max equip load '+selected.maxEquipLoad.toFixed(1)+' comes from the site displayed value (rounded to one decimal, not an exact hidden cap). No general stacking is inferred.');
 });
 const effects=byId('build-loadout-activations');
 for(let i=0;i<2;i++)tearEntries.push(field(effects,'Crystal Tear '+(i+1),'text',{
  placeholder:'Exact name; verified selection preview only'
 }));
 const rune=field(effects,'Equipped Great Rune','text',{
  id:'build-loadout-rune',placeholder:'Exact name; not automatically activated in the game'
 });
 field(effects,'Activate Great Rune · reference-site preview','checkbox',{
  id:'build-v117-rune-active'
 });
 field(effects,'Activate Physick · reference-site preview','checkbox',{
  id:'build-v117-physick-active'
 });
 const spells=byId('build-loadout-spells');
 for(let i=0;i<10;i++)spellEntries.push(field(spells,'Spell '+(i+1),'text',{
  placeholder:'Name only; no spell scaling assumed'
 }));
 // Changing the selected item requires the user to explicitly activate it again.
 rune.addEventListener('input',()=>{byId('build-v117-rune-active').checked=false;});
 rune.addEventListener('change',()=>{byId('build-v117-rune-active').checked=false;});
 for(const tear of tearEntries){
  tear.addEventListener('input',()=>{byId('build-v117-physick-active').checked=false;});
  tear.addEventListener('change',()=>{byId('build-v117-physick-active').checked=false;});
 }
 const container=byId('build-loadout-container');
 container.addEventListener('input',render);
 container.addEventListener('change',render);
 byId('build-sote')?.addEventListener('change',render);
 byId('build-tarnished-pack')?.addEventListener('change',render);
 // Character controller emits this for every render, including origin changes,
 // reset, presets, restore and imported drafts that do not emit input events.
 document.addEventListener('buildlab:character-rendered',render);
 void rune;
}
byId('build-loadout-load-armor').addEventListener('click',async()=>{
 if(!active){status('Open equipment planner before downloading armor data.',true);return;}
 const button=byId('build-loadout-load-armor'),p=byId('build-loadout-armor-source-status');
 button.disabled=true;p.textContent='Reading pinned public armor reference on your request…';
 try{
  const source=await loadPinnedArmorSource(fetch);
  armorReference=source;
  const categorySlots=['Head','Chest','Arms','Legs'];
  for(let i=0;i<4;i++){
   const ref=armorEntries[i];
   const list=document.createElement('datalist');list.id='build-loadout-armor-options-'+i;
   for(const item of source.armors.filter(a=>a.slot===categorySlots[i])){
    const option=document.createElement('option');option.value=item.name;list.append(option);
   }
   ref.name.parentElement.append(list);
   ref.name.setAttribute('list',list.id);
   const found=findExactArmor(source.armors,categorySlots[i],ref.name.value);
   if(found&&ref.weight.value.trim()==='' ){
    ref.weight.value=String(found.weight);ref.weight.dataset.source='community';
   }
  }
  p.textContent=source.count+' pinned armor items loaded. '+(source.directTarnishedV117ArmorCount??0)+' exact-item weight and Poise pairs directly match Tarnished.dev v1.17; '+(source.siteTwelveMetricArmorCount??0)+' stat-stable pieces additionally use 12 site-verified armor negation and resistance fields. Remaining special effects and contextual cases are not verified.';
  button.hidden=true;
  render();
 }catch(error){
  p.textContent='Armor reference unavailable: '+error.message+'. You can still enter your own item weights.';
  button.disabled=false;armorReference=null;render();
 }
});
const activate=async()=>{
 if(active)return;
 byId('build-loadout-start').disabled=true;
 status('Reading bundled weapon names and source-reported weights…');
 try{
  const response=await fetch('../data/community-weapon-catalog.json',{cache:'default'});
  if(!response.ok)throw Error('HTTP '+response.status);
  catalog=validateCommunityCatalog(await response.json());
  createInputs();active=true;
  byId('build-loadout-container').hidden=false;
  byId('build-loadout-start').hidden=true;
  const query=new URLSearchParams(location.search).get('loadout');
  if(query){try{fill(decodeBuildLoadout(query));}
   catch(e){fill(emptyBuildLoadout());status('Shared equipment not restored: '+e.message,true);}}
  else fill(emptyBuildLoadout());
 }catch(error){byId('build-loadout-start').disabled=false;status('Cannot load equipment: '+error.message,true);}
};
byId('build-loadout-start').addEventListener('click',activate);
byId('build-loadout-calculate').addEventListener('click',render);
byId('build-loadout-clear').addEventListener('click',()=>{if(active)fill(emptyBuildLoadout());});
byId('build-loadout-save').addEventListener('click',()=>{
 try{if(!active)throw Error('Open the equipment planner first.');
  const normalized=encodeBuildLoadout(state());
  localStorage.setItem(savedKey,normalized);status('Equipment saved in this browser only.');
 }catch(e){status('Cannot save equipment: '+e.message,true);}
});
byId('build-loadout-restore').addEventListener('click',()=>{
 try{if(!active)throw Error('Open the equipment planner first.');
  const raw=localStorage.getItem(savedKey);
  if(!raw)throw Error('No locally saved equipment yet.');
  fill(decodeBuildLoadout(raw));status('Locally saved equipment restored.');
 }catch(e){status('Cannot restore equipment: '+e.message,true);}
});
byId('build-loadout-export').addEventListener('click',()=>{
 try{
  if(!active)throw Error('Open the equipment planner first.');
  const data=encodeBuildLoadout(state());
  const url=URL.createObjectURL(new Blob([data+'\n'],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='elden-ring-build-equipment.json';
  document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
  status('JSON exported. This file contains selected names, IDs and weights; no external game parameter file is included.');
 }catch(e){status('Cannot export equipment: '+e.message,true);}
});
byId('build-loadout-import').addEventListener('change',async()=>{
 const file=byId('build-loadout-import').files?.[0];
 if(!file)return;
 try{
  if(!active)throw Error('Open the equipment planner first.');
  if(file.size>20000)throw Error('Maximum equipment JSON file size is 20 KB.');
  fill(decodeBuildLoadout(await file.text()));status('Local equipment JSON imported.');
 }catch(e){status('Cannot import equipment: '+e.message,true);}
});
byId('build-loadout-share').addEventListener('click',async()=>{
 try{
  if(!active)throw Error('Open the equipment planner first.');
  const u=new URL(location.pathname,location.origin);
  u.searchParams.set('origin',byId('origin').value);
  const stats=topStats();
  u.searchParams.set('stats',stats.join(','));
  if(byId('build-tarnished-pack').checked)u.searchParams.set('tarnished','1');
  if(byId('build-sote').checked)u.searchParams.set('sote','1');
  u.searchParams.set('loadout',encodeBuildLoadout(state()));
  if(u.toString().length>8000)throw Error('Link too long; export JSON instead.');
  try{await navigator.clipboard.writeText(u.toString());
   status('Build and equipment URL copied. It includes selected stats and names; opening the link may expose them to the hosting provider.');}
  catch{status('Clipboard unavailable. Use exported JSON instead.',true);}
 }catch(e){status('Cannot create combined URL: '+e.message,true);}
});
if(new URLSearchParams(location.search).has('loadout'))activate();

// One-page integration API for the COMBINED offline character + equipment
// backup. No global mutable state, remote sync or new source data. The other
// Build module can validate BOTH snapshots before applying either one.
document.addEventListener('buildlab:equipment-draft-bridge-request',event=>{
 const accept=event.detail?.accept;
 if(typeof accept!=='function')return;
 accept(Object.freeze({
  isReady:()=>active&&Array.isArray(catalog?.weapons),
  ensureReady:async()=>{
   if(!active)await activate();
   if(!active||!Array.isArray(catalog?.weapons))
    throw new RangeError('Open the equipment planner and wait for bundled weapon names before loading the combined draft.');
  },
  read:()=>{
   if(!active)throw new RangeError('Open equipment planner first to export actual configured slots; empty gear is never guessed.');
   return validateBuildLoadout(state());
  },
  preflight:(input,options)=>{
   if(!active)throw new RangeError('Equipment planner is not ready.');
   if(!options||typeof options.allowSote!=='boolean'||typeof options.allowTarnishedPack!=='boolean')
    throw new RangeError('Explicit DLC switches are required for equipment preflight.');
   return evaluateBuildLoadout(input,catalog,{
    ...options,armorReference:armorReference?.armors??null
   }).state;
  },
  apply:input=>{
   if(!active)throw new RangeError('Equipment planner must be ready to restore chosen slots.');
   fill(input);
  }
 }));
});

