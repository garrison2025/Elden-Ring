/** Source-attributed situational *damage multiplier preview* for Elden Ring.
 * Separate from the core manual defense formula and NOT independent site parity.
 * Equipment only activates under explicitly supplied user input conditions.
 * Pinned per-item knowledge pages; no item images, descriptions or vendor API.
 *
 * Effect multipliers here apply to an ALREADY computed community-model result.
 * The game can use more nuanced attack-type, buff-category, intermediate-rounding,
 * projectile-specific and PvP rules. Do not publish these as exact game hit values.
 */
export const SPECIAL_TALISMAN_EFFECTS=Object.freeze([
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
 talismans=[],chestArmor='',attackKind='normal',pvp=false,
 twoHanded=false,pairedStance=false,charged=false,fullHp=false,
 spellName='',holyDamage=false
}={}){
 if(!Array.isArray(talismans)||talismans.length>4||
  talismans.some(x=>typeof x!=='string'||!Object.hasOwn(TAL,x))||
  new Set(talismans).size!==talismans.length)
  throw new RangeError('Select at most four different supported talismans.');
 if(typeof chestArmor!=='string'||(chestArmor!==''&&!Object.hasOwn(CHEST,chestArmor)))
  throw new RangeError('Select at most one supported chest armor.');
 if(!SPECIAL_ATTACK_KINDS.includes(attackKind))throw new RangeError('Unsupported attack category.');
 for(const [n,v] of Object.entries({pvp,twoHanded,pairedStance,charged,fullHp,holyDamage}))okay(v,n);
 if(typeof spellName!=='string'||spellName.length>70)throw new RangeError('Invalid spell name.');
 if(talismans.includes('alexander')&&talismans.includes('warrior'))
  throw new RangeError('Shard of Alexander and Warrior Jar Shard cannot be equipped together.');
 const equipped=[...talismans.map(id=>TAL[id]),...(chestArmor?[CHEST[chestArmor]]:[])];
 const active=[],inactive=[],unverified=[];
 const context={attackKind,pvp,twoHanded,pairedStance,charged,fullHp,spellName,holyDamage};
 let factor=1;
 for(const entry of equipped){
  const state=eligibility(entry,context);
  const observed={id:entry.id,name:entry.name,rule:entry.rule,source:entry.source,
   multiplier:pvp?entry.pvp:entry.pve};
  if(state==='active'){
   factor*=observed.multiplier;
   active.push(observed);
  }else if(state?.kind==='unverified')unverified.push({...observed,reason:state.reason});
  else inactive.push({...observed,reason:'The declared attack/HP/stance context does not satisfy this item’s activation condition.'});
 }
 return{
  status:unverified.length?'PARTIAL_UNKNOWN_SPECIAL_MECHANIC':'SOURCE_DOCUMENTED_CONDITIONAL_MULTIPLIERS',
  knownMultiplier:Math.round(factor*1e8)/1e8,
  active,inactive,unverified,
  context:Object.freeze({...context}),
  generalGameParity:false,
  note:'Community-documented situational multipliers only. No active equipment is assumed from inventory selection, and this is NOT an independent Tarnished.dev or game-client same-input damage result.'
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
 return{
  status:missing?'INCOMPLETE_SPECIAL_EFFECT_PREVIEW':'CONDITIONAL_COMMUNITY_ESTIMATE',
  baseDamage:base.damagePerHit,baseDps:base.estimatedDps,
  multiplier:mul,
  damagePerHit:missing?null:Math.round(base.damagePerHit*mul*1e6)/1e6,
  estimatedDps:missing?null:Math.round(base.estimatedDps*mul*1e6)/1e6,
  caveat:missing?'Unsupported equipped effect blocks a fully adjusted number.':
   'Conditional multiplier is shown separately; actual game buff pipeline, intermediate rounding and animation timing are NOT validated by this preview.'
 };
}
