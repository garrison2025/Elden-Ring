import {CLASSES,validateStats} from './core.mjs';
import {validateBuildLoadout} from './build-loadout.mjs';
import {reviewTalismanLoadoutCompatibility} from './talisman-loadout-compatibility.mjs';
import {V117_ISOLATED_SELECTED_EFFECTS as ITEMS} from './v117-isolated-effect-goldens.mjs';
import {previewDirectV117ArmorAttributeEffect} from './build-verified-armor-attribute-effect.mjs';
import {exactV117ActivationState} from './v117-build-activation-reference.mjs';
import {exactV117MixedTalismanRuneTear} from './v117-mixed-talisman-rune-tear.mjs';
import {calculateV117BuildTalismanAttributeComposition} from './v117-build-talisman-composition.mjs';

const labels=Object.freeze(['VIG','MND','END','STR','DEX','INT','FAI','ARC']);
const same=(a,b)=>a.length===b.length&&a.every((n,i)=>n===b[i]);
const deltaOk=d=>Array.isArray(d)&&d.length===8&&d.every(n=>Number.isInteger(n)&&n>=0&&n<=20);
/** Explicitly scoped attribute scenario. Known deltas are a subtotal, never
 * a claim that unmodeled equipment has zero effects. Base allocation is immutable.
 */
export function summarizeBuildEffects(stats,loadout,{origin,allowTarnishedPack=false,
 runeActive=false,physickActive=false,armorReference=null}={}){
 const cls=CLASSES.find(c=>c.name===origin);
 if(!cls||cls.dlc&&!allowTarnishedPack||typeof runeActive!=='boolean'||typeof physickActive!=='boolean')
  throw new RangeError('Available starting class and explicit effect switches required.');
 const base=validateStats(stats,cls),state=validateBuildLoadout(loadout);
 const entries=[],unknown=[],inactive=[],bonuses=Array(8).fill(0);
 const add=(kind,name,delta,evidence)=>{
  if(!deltaOk(delta))throw new Error('Invalid isolated effect evidence.');
  entries.push({kind,name,delta:[...delta],evidence});
  delta.forEach((n,i)=>{bonuses[i]+=n;});
 };
 const miss=(kind,name,reason)=>unknown.push({kind,name,reason});
 const compatibility=reviewTalismanLoadoutCompatibility(state.talismans);
 if(compatibility.conflicts.length)return {status:'incompatible',labels,base,bonuses:null,
  scenario:null,entries,unknown,inactive,conflicts:compatibility.conflicts,exactReference:false};
 for(const name of state.talismans.filter(Boolean)){
  const row=ITEMS['talisman:'+name];
  if(row&&!row.checkboxMismatch&&deltaOk(row.delta))
   add('talisman',name,row.delta,'isolated v1.17 reference attributes only');
  else miss('talisman',name,'Attribute effects not established');
 }
 const armor=previewDirectV117ArmorAttributeEffect(base,state,armorReference);
 for(const slot of state.armorSlots.filter(x=>x.name)){
  if(slot.name==='Circlet of Light'&&slot===state.armorSlots[0]&&armor.preview)
   add('armor',slot.name,armor.bonuses,'isolated v1.17 source-identified armor effect');
  else miss('armor',slot.name,'Other armor attribute effects not modeled or identity/cap unresolved');
 }
 // Rune and tear deltas are grounded in the newer explicit switch-state
 // observations, not the superseded selected-only record.
 if(state.greatRune){
  if(!runeActive)inactive.push({kind:'rune',name:state.greatRune});
  else if(state.greatRune==="Godrick's Great Rune")
   add('rune',state.greatRune,Array(8).fill(5),'explicit v1.17 ON/OFF reference');
  else miss('rune',state.greatRune,'Active effect not established');
 }else if(runeActive)miss('rune','No rune selected','Activation without item identity');
 const tears=state.crystalTears.filter(Boolean);
 if(!physickActive)tears.forEach(name=>inactive.push({kind:'physick',name}));
 else if(!tears.length)miss('physick','No tear selected','Activation without item identity');
 else if(new Set(tears).size!==tears.length)miss('physick',tears.join(' + '),'Duplicate tear configuration not modeled');
 else for(const name of tears){
  if(name==='Intelligence-knot Crystal Tear')add('physick',name,[0,0,0,0,0,10,0,0],'explicit v1.17 ON/OFF reference');
  else miss('physick',name,'Active effect not established');
 }
 for(const slot of state.weaponSlots.filter(x=>x.id))miss('weapon',slot.id,'Weapon passives and active grip not modeled');
 for(const name of state.spells.filter(Boolean))miss('spell',name,'Spell effects and casting state not modeled');
 const scenario=base.map((n,i)=>n+bonuses[i]);
 const cap=scenario.some(n=>n>99);
 let exactReference=false;
 if(!unknown.length&&!cap){
  const opts={origin,runeActive,physickActive};
  const direct=exactV117ActivationState(base,state,opts),mixed=exactV117MixedTalismanRuneTear(base,state,opts);
  const tal=calculateV117BuildTalismanAttributeComposition(base,state.talismans,{
   origin,hasOtherEquipment:state.weaponSlots.some(x=>x.id)||state.armorSlots.some(x=>x.name)||state.spells.some(Boolean),
   activeOtherEffects:!!state.greatRune||state.crystalTears.some(Boolean)
  });
  const directValues=direct.final??mixed.final??(tal.reference?.matched?tal.final:null);
  if(directValues){
   if(!same(directValues,scenario))throw Error('Known effects contradict exact reference scene.');
   exactReference=true;
  }
 }
 return {status:cap?'cap-unresolved':exactReference?'exact-reference':unknown.length?'partial-known-effects':'known-effects-preview',
  labels,base,bonuses,scenario:cap?null:scenario,entries,unknown,inactive,
  conflicts:[],exactReference,gameClientVerified:false,
  note:'Attribute deltas only. Known subtotal excludes unresolved equipment effects, activation duration, damage multipliers and unverified stacking; not full effective stats. Base level and rune cost remain unchanged.'};
}
