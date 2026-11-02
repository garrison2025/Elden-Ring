import {evaluateStatusProcTriggeredEffects,PROC_HEAD_OPTIONS,PROC_TALISMAN_OPTIONS} from './damage-proc-trigger-effects.mjs';
import {evaluateConsecutiveAttackBonus,CONSECUTIVE_ATTACK_TIERS} from './damage-successive-attack.mjs';
/** Source-attributed situational *damage multiplier preview* for Elden Ring.
 * Separate from the core manual defense formula and NOT independent site parity.
 * Equipment only activates under explicitly supplied user input conditions.
 * Pinned per-item knowledge pages; no item images, descriptions or vendor API.
 *
 * Effect multipliers here apply to an ALREADY computed community-model result.
 * The game can use more nuanced attack-type, buff-category, intermediate-rounding,
 * projectile-specific and PvP rules. Do not publish these as exact game hit values.
 */
export const SPECIAL_HEAD_EFFECTS=PROC_HEAD_OPTIONS;
export const SPECIAL_TALISMAN_EFFECTS=Object.freeze([
 ...PROC_TALISMAN_OPTIONS.map(x=>Object.freeze({...x,procTriggered:true,rule:'Nearby confirmed status proc and elapsed seconds (manual)'})),
 ...CONSECUTIVE_ATTACK_TIERS.filter(x=>x.id!=='thorny').map(x=>Object.freeze({id:x.id,name:x.name,consecutive:true,rule:'Explicit active consecutive-hit tier (manual)',source:x.source})),
 Object.freeze({id:'claw',name:'Claw Talisman',pve:1.15,pvp:1.075,
  rule:'jump melee light/heavy',source:'https://eldenring.wiki.gg/wiki/Claw_Talisman'}),
 Object.freeze({id:'axe',name:'Axe Talisman',pve:1.10,pvp:1.10,
  rule:'fully charged heavy melee only; excludes skill charge and projectiles',
  source:'https://eldenring.wiki.gg/wiki/Axe_Talisman'}),
 Object.freeze({id:'alexander',name:'Shard of Alexander',pve:1.15,pvp:1.15,
  rule:'direct skill hit only',source:'https://eldenring.wiki.gg/wiki/Shard_of_Alexander'}),
 Object.freeze({id:'warrior',name:'Warrior Jar Shard',pve:1.10,pvp:1.10,
  rule:'direct skill hit only',source:'https://eldenring.wiki.gg/wiki/Warrior_Jar_Shard'}),
 Object.freeze({id:'two-handed',name:'Two-Handed Sword Talisman',pve:1.15,pvp:1.10,
  rule:'actual 2H melee stance, not paired weapon stance, projectiles or skills',
  source:'https://eldenring.wiki.gg/wiki/Two-Handed_Sword_Talisman'}),
 Object.freeze({id:'ritual',name:'Ritual Sword Talisman',pve:1.10,pvp:1.10,
  rule:'HP at maximum when damage is dealt',
  source:'https://eldenring.wiki.gg/wiki/Ritual_Sword_Talisman'}),
 Object.freeze({id:'godfrey',name:'Godfrey Icon',pve:1.15,pvp:1.15,
  rule:'actual charged eligible spell or skill only; 3 confirmed spells modeled',
  source:'https://eldenring.wiki.gg/wiki/Godfrey_Icon'})
]);
export const SPECIAL_CHEST_EFFECTS=Object.freeze([
 Object.freeze({id:'raptor',name:"Raptor's Black Feathers",pve:1.10,pvp:1.05,
  rule:'jump melee attacks only',
  source:'https://eldenring.wiki.gg/wiki/Raptor%27s_Set'}),
 Object.freeze({id:'gravebird',name:"Gravebird's Blackquill Armor",pve:1.10,pvp:1.05,
  rule:'jump melee attacks only; replaces Raptor chestpiece',
  source:'https://eldenring.wiki.gg/wiki/Gravebird_Set'})
]);
export const SPECIAL_AURA_BUFFS=Object.freeze([
 Object.freeze({id:'vow-incantation',name:'Golden Vow · incantation',
  pve:1.15,pvp:1.075,channels:Object.freeze(['physical','magic','fire','lightning','holy']),
  durationSeconds:80,group:'aura',source:'https://eldenring.wiki.gg/wiki/Golden_Vow',
  rule:'Active Golden Vow incantation aura; not the weaker Golden Vow weapon skill.'}),
 Object.freeze({id:'vow-skill',name:'Golden Vow · Ash of War skill',
  pve:1.115,pvp:1.025,channels:Object.freeze(['physical','magic','fire','lightning','holy']),
  durationSeconds:45,group:'aura',source:'https://eldenring.wiki.gg/wiki/Skill%3A_Golden_Vow',
  rule:'Active Golden Vow weapon skill aura, NOT the incantation.'})
]);
export const SPECIAL_BODY_BUFFS=Object.freeze([
 Object.freeze({id:'flame-grant',name:'Flame, Grant Me Strength',
  pve:1.20,pvp:1.15,channels:Object.freeze(['physical','fire']),
  durationSeconds:30,group:'body',source:'https://eldenring.wiki.gg/wiki/Fire',
  rule:'Active body buff; only Physical and Fire damage components increase.'}),
 Object.freeze({id:'exalted-flesh',name:'Exalted Flesh',
  pve:1.20,pvp:1.15,channels:Object.freeze(['physical']),
  durationSeconds:30,group:'body',source:'https://eldenring.wiki.gg/wiki/Buff',
  rule:'Active body buff; only Physical damage component increases. Does not stack with Flame, Grant Me Strength.'})
]);
const AURA=Object.freeze(Object.fromEntries(SPECIAL_AURA_BUFFS.map(x=>[x.id,x])));
const BODY=Object.freeze(Object.fromEntries(SPECIAL_BODY_BUFFS.map(x=>[x.id,x])));
const CHANNELS=Object.freeze(['physical','magic','fire','lightning','holy']);
const TAL=Object.freeze(Object.fromEntries(SPECIAL_TALISMAN_EFFECTS.map(x=>[x.id,x])));
const CHEST=Object.freeze(Object.fromEntries(SPECIAL_CHEST_EFFECTS.map(x=>[x.id,x])));
export const VERIFIED_GODFREY_SORCERIES=Object.freeze(['Comet','Magic Glintblade','Night Comet']);
export const SPECIAL_ATTACK_KINDS=Object.freeze([
 'normal','jump','charged-heavy','skill','sorcery','incantation'
]);
const okay=(value,label)=>{if(typeof value!=='boolean')throw new TypeError(label+' must be a boolean');};
const stop=(reason)=>({kind:'unverified',reason});
function eligibility(e,c){
 switch(e.id){
  case 'claw':
  case 'raptor':
  case 'gravebird':return c.attackKind==='jump'?'active':null;
  case 'axe':
   if(c.attackKind!=='charged-heavy')return null;
   if(c.pvp&&c.holyDamage)return stop('Holy PvP charged-heavy Axe Talisman has a documented exception; no universal boost is asserted.');
   return 'active';
  case 'alexander':
  case 'warrior':return c.attackKind==='skill'?'active':null;
  case 'two-handed':
   if(!c.twoHanded)return null;
   if(!['normal','jump','charged-heavy'].includes(c.attackKind))return null;
   if(c.pairedStance)return null;
   return 'active';
  case 'ritual':return c.fullHp?'active':null;
  case 'godfrey':
   if(!c.charged||!['skill','sorcery','incantation'].includes(c.attackKind))return null;
   if(c.attackKind!=='sorcery')return stop('Godfrey Icon charged skill/incantation eligibility depends on its exact move; not guessed.');
   if(!VERIFIED_GODFREY_SORCERIES.includes(c.spellName))
    return stop('Godfrey Icon effect for this spell has not been mapped; select an explicitly supported charged sorcery.');
   return 'active';
 }
 throw new Error('No rule for '+e.id);
}
export function calculateSituationalEquipmentEffects({
 talismans=[],chestArmor='',headArmor='',auraBuff='',bodyBuff='',attackKind='normal',pvp=false,
 poisonedHandInActiveSlot=false,bloodProcConfirmed=false,poisonOrRotProcConfirmed=false,
 bloodSecondsElapsed=null,poisonSecondsElapsed=null,
 consecutiveTier=0,thornyActive=false,arIncludesMillicentDexBonus=false,
 twoHanded=false,pairedStance=false,charged=false,fullHp=false,
 spellName='',holyDamage=false
}={}){
 if(!Array.isArray(talismans)||talismans.length>4||
  talismans.some(x=>typeof x!=='string'||!Object.hasOwn(TAL,x))||
  new Set(talismans).size!==talismans.length)
  throw new RangeError('Select at most four different supported talismans.');
 if(typeof chestArmor!=='string'||(chestArmor!==''&&!Object.hasOwn(CHEST,chestArmor)))
  throw new RangeError('Select at most one supported chest armor.');
 if(typeof auraBuff!=='string'||(auraBuff!==''&&!Object.hasOwn(AURA,auraBuff)))
  throw new RangeError('Choose one supported aura buff at most.');
 if(typeof bodyBuff!=='string'||(bodyBuff!==''&&!Object.hasOwn(BODY,bodyBuff)))
  throw new RangeError('Choose one supported body buff at most.');
 if(!SPECIAL_ATTACK_KINDS.includes(attackKind))throw new RangeError('Unsupported attack category.');
 for(const [n,v] of Object.entries({pvp,twoHanded,pairedStance,charged,fullHp,holyDamage,thornyActive,arIncludesMillicentDexBonus}))okay(v,n);
 if(typeof spellName!=='string'||spellName.length>70)throw new RangeError('Invalid spell name.');
 if(talismans.includes('alexander')&&talismans.includes('warrior'))
  throw new RangeError('Shard of Alexander and Warrior Jar Shard cannot be equipped together.');
 if(talismans.includes('winged')&&talismans.includes('rotten-winged'))
  throw new RangeError('Winged and Rotten Winged Sword Insignias cannot be equipped together.');
 const equipped=[...talismans.map(id=>TAL[id]),...(chestArmor?[CHEST[chestArmor]]:[])];
 const active=[],inactive=[],unverified=[];
 const context={attackKind,pvp,twoHanded,pairedStance,charged,fullHp,spellName,holyDamage};
 let factor=1;
 for(const entry of equipped){
  if(entry.consecutive||entry.procTriggered)continue; // Separate stack-tier and timed proc engines.
  const state=eligibility(entry,context);
  const observed={id:entry.id,name:entry.name,rule:entry.rule,source:entry.source,
   multiplier:pvp?entry.pvp:entry.pve};
  if(state==='active'){
   factor*=observed.multiplier;
   active.push(observed);
  }else if(state?.kind==='unverified')unverified.push({...observed,reason:state.reason});
  else inactive.push({...observed,reason:'The declared attack/HP/stance context does not satisfy this item’s activation condition.'});
 }
 const successive=evaluateConsecutiveAttackBonus({
  talismans:talismans.filter(id=>TAL[id]?.consecutive),
  tier:consecutiveTier,thornyActive,arIncludesMillicentDexBonus
 });
 factor*=successive.multiplier;
 active.push(...successive.active);inactive.push(...successive.inactive);
 unverified.push(...successive.unverified);
 const triggered=evaluateStatusProcTriggeredEffects({
  talismans:talismans.filter(id=>TAL[id]?.procTriggered),
  headArmor,poisonedHandInActiveSlot,bloodProcConfirmed,poisonOrRotProcConfirmed,
  bloodSecondsElapsed,poisonSecondsElapsed,pvp
 });
 factor*=triggered.multiplier;
 active.push(...triggered.active);inactive.push(...triggered.inactive);
 const a=auraBuff?AURA[auraBuff]:null,b=bodyBuff?BODY[bodyBuff]:null;
 for(const buff of [a,b]){
  if(!buff)continue;
  const multiple=pvp?buff.pvp:buff.pve;
  active.push({id:buff.id,name:buff.name,source:buff.source,
   rule:buff.rule,multiplier:multiple,channels:buff.channels,
   group:buff.group,durationSeconds:buff.durationSeconds});
 }
 const universal=factor*(a?(pvp?a.pvp:a.pve):1);
 const channelMultipliers=Object.freeze(Object.fromEntries(CHANNELS.map(channel=>[
  channel,Math.round(universal*(b&&b.channels.includes(channel)?(pvp?b.pvp:b.pve):1)*1e8)/1e8
 ])));
 return{
  status:unverified.length?'PARTIAL_UNKNOWN_SPECIAL_MECHANIC':'SOURCE_DOCUMENTED_CONDITIONAL_MULTIPLIERS',
  knownMultiplier:Math.round(universal*1e8)/1e8,
  channelMultipliers,hasChannelSpecificBuff:!!b,
  auraBuff,bodyBuff,successive,triggered,
  active,inactive,unverified,
  context:Object.freeze({...context}),
  generalGameParity:false,
  note:'Source-documented conditional multipliers. Status-proc triggers require a real user-confirmed event and time within documented 20/30s limits; the status threshold estimator NEVER activates them. Source attack-power stages are a what-if factor after the community model, not a certified game-client or Tarnished.dev hit.'
 };
}
/** Keep the existing independent damage formula unchanged. A partial/unsupported
 * effect must NOT yield a misleading all-effects-applied final damage number.
 */
export function previewSpecialDamage(base,effects){
 if(!base||typeof base.damagePerHit!=='number'||!Number.isFinite(base.damagePerHit)||
  typeof base.estimatedDps!=='number'||!Number.isFinite(base.estimatedDps)||
  !effects||typeof effects.knownMultiplier!=='number'||
  !Array.isArray(effects.unverified))
  throw new TypeError('Compute the base damage formula and validated special effects first.');
 const missing=effects.unverified.length>0;
 const mul=effects.knownMultiplier;
 const channelExpected=effects.hasChannelSpecificBuff===true;
 const parts=channelExpected?base.perType:null;
 const channelAvailable=!channelExpected||(Array.isArray(parts)&&parts.length===5&&
  CHANNELS.every(x=>parts.filter(p=>p.type===x&&Number.isFinite(p.afterNegation)).length===1));
 const unavailable=missing||!channelAvailable;
 const channelTotal=channelAvailable&&channelExpected?
  CHANNELS.reduce((sum,kind)=>sum+parts.find(p=>p.type===kind).afterNegation*
   effects.channelMultipliers[kind],0):null;
 const dmg=channelExpected?channelTotal:base.damagePerHit*mul;
 const ratio=base.damagePerHit>0?base.estimatedDps/base.damagePerHit:0;
 return{
  status:missing?'INCOMPLETE_SPECIAL_EFFECT_PREVIEW':
   !channelAvailable?'MISSING_BASE_DAMAGE_CHANNELS':'CONDITIONAL_COMMUNITY_ESTIMATE',
  baseDamage:base.damagePerHit,baseDps:base.estimatedDps,
  multiplier:mul,channelMultipliers:effects.channelMultipliers,
  damagePerHit:unavailable?null:Math.round(dmg*1e6)/1e6,
  estimatedDps:unavailable?null:Math.round(dmg*ratio*1e6)/1e6,
  caveat:missing?'Unsupported equipped effect blocks a fully adjusted number.':
   !channelAvailable?'No source-backed per-channel base amounts were available; per-type buff output withheld.':
   'Global effects and optional body buffs applied as a separate WHAT-IF layer to each post-negation community-model channel. Real game buff stages, rounding and animation timing are not validated here.'
 };
}
