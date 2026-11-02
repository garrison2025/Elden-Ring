/**
 * Status-proc triggered short-lived ATTACK POWER buffs for Elden Ring.
 *
 * Unlike status buildup, a proc must ACTUALLY have happened nearby. User
 * explicitly confirms the event and seconds elapsed since latest proc.
 * Nothing is auto-activated from first-proc threshold estimates.
 *
 * References:
 * https://eldenring.wiki.gg/wiki/Lord_of_Blood%27s_Exultation
 * https://eldenring.wiki.gg/wiki/Blood
 * https://eldenring.wiki.gg/wiki/Poison
 * https://eldenring.wiki.gg/wiki/Poisoned_Hand
 */
export const PROC_TRIGGER_EQUIPMENT=Object.freeze([
 Object.freeze({id:'lord-blood',name:"Lord of Blood's Exultation",slot:'talisman',
  group:'blood',pve:1.20,pvp:1.12,durationSeconds:20,
  rule:'Blood Loss actually occurred within roughly 7m, on enemy/ally/self',
  source:'https://eldenring.wiki.gg/wiki/Lord_of_Blood%27s_Exultation'}),
 Object.freeze({id:'kindred-rot',name:"Kindred of Rot's Exultation",slot:'talisman',
  group:'poison',pve:1.20,pvp:1.20,durationSeconds:20,
  rule:'Poison or Scarlet Rot actually occurred within roughly 7m',
  source:'https://eldenring.wiki.gg/wiki/Poison'}),
 Object.freeze({id:'white-mask',name:'White Mask',slot:'head',
  group:'blood',pve:1.10,pvp:1.06,durationSeconds:20,
  rule:'Blood Loss actually occurred within roughly 7m',
  source:'https://eldenring.wiki.gg/wiki/Blood'}),
 Object.freeze({id:'mushroom-crown',name:'Mushroom Crown',slot:'head',
  group:'poison',pve:1.10,pvp:1.10,durationSeconds:20,
  rule:'Poison or Scarlet Rot actually occurred within roughly 7m',
  source:'https://eldenring.wiki.gg/wiki/Poison'}),
 Object.freeze({id:'poisoned-hand',name:'Poisoned Hand',slot:'active-weapon',
  group:'poison',pve:1.075,pvp:1.05,durationSeconds:30,
  rule:'Poison or Scarlet Rot within roughly 7m while Poisoned Hand is in an active weapon slot',
  source:'https://eldenring.wiki.gg/wiki/Poisoned_Hand'})
]);
const ENTRIES=Object.freeze(Object.fromEntries(PROC_TRIGGER_EQUIPMENT.map(e=>[e.id,e])));
export const PROC_HEAD_OPTIONS=Object.freeze(PROC_TRIGGER_EQUIPMENT.filter(e=>e.slot==='head'));
export const PROC_TALISMAN_OPTIONS=Object.freeze(PROC_TRIGGER_EQUIPMENT.filter(e=>e.slot==='talisman'));
function checkBool(v,label){if(typeof v!=='boolean')throw new TypeError(label+' must be boolean');}
function elapsedSeconds(v,label){
 if(v===null)return null;
 if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>300||Math.round(v*1000)/1000!==v)
  throw new RangeError(label+' must be null (not triggered) or 0–300 seconds (at most 3 decimal places).');
 return v;
}
/** Elapsed seconds are meaningful ONLY if corresponding recent proc event is
 * explicitly confirmed. 20.000 sec is considered expired, avoiding ambiguity.
 */
export function evaluateStatusProcTriggeredEffects({
 talismans=[],headArmor='',poisonedHandInActiveSlot=false,
 bloodProcConfirmed=false,poisonOrRotProcConfirmed=false,
 bloodSecondsElapsed=null,poisonSecondsElapsed=null,pvp=false
}={}){
 if(!Array.isArray(talismans)||talismans.length>4||
  talismans.some(x=>typeof x!=='string'||!['lord-blood','kindred-rot'].includes(x))||
  new Set(talismans).size!==talismans.length)
  throw new RangeError('Choose at most four distinct supported proc talismans.');
 if(typeof headArmor!=='string'||!['','white-mask','mushroom-crown'].includes(headArmor))
  throw new RangeError('Choose one supported headpiece.');
 for(const [key,v] of Object.entries({poisonedHandInActiveSlot,bloodProcConfirmed,
  poisonOrRotProcConfirmed,pvp}))checkBool(v,key);
 const blood=elapsedSeconds(bloodSecondsElapsed,'Blood proc elapsed');
 const poison=elapsedSeconds(poisonSecondsElapsed,'Poison/rot proc elapsed');
 if(bloodProcConfirmed&&blood===null)
  throw new RangeError('Confirmed Blood proc needs elapsed seconds.');
 if(poisonOrRotProcConfirmed&&poison===null)
  throw new RangeError('Confirmed Poison/Rot proc needs elapsed seconds.');
 if(!bloodProcConfirmed&&blood!==null)
  throw new RangeError('Blood proc seconds must not be supplied without an actual confirmed proc.');
 if(!poisonOrRotProcConfirmed&&poison!==null)
  throw new RangeError('Poison/Rot seconds must not be supplied without an actual confirmed proc.');
 const chosen=[...talismans,...(headArmor?[headArmor]:[]),
  ...(poisonedHandInActiveSlot?['poisoned-hand']:[])];
 let multiplier=1;
 const active=[],inactive=[];
 for(const id of chosen){
  const item=ENTRIES[id];
  const confirmed=item.group==='blood'?bloodProcConfirmed:poisonOrRotProcConfirmed;
  const elapsed=item.group==='blood'?blood:poison;
  const activated=confirmed&&elapsed<item.durationSeconds;
  const withStatus={id,name:item.name,source:item.source,slot:item.slot,
   rule:item.rule,group:item.group,durationSeconds:item.durationSeconds,
   pve:item.pve,pvp:item.pvp,multiplier:pvp?item.pvp:item.pve};
  if(activated){
   multiplier*=withStatus.multiplier;
   active.push({...withStatus,remainingSeconds:Math.round((item.durationSeconds-elapsed)*1000)/1000});
  }else{
   inactive.push({...withStatus,reason:!confirmed?
    'No nearby actual status proc confirmed; buildup alone never activates this item.':
    'Confirmed proc was too long ago: this item’s effect has expired.'});
  }
 }
 return{
  multiplier:Math.round(multiplier*1e8)/1e8,active,inactive,
  confirmedEvents:Object.freeze({
   blood:bloodProcConfirmed,poisonOrRot:poisonOrRotProcConfirmed,
   bloodSecondsElapsed:blood,poisonSecondsElapsed:poison
  }),
  gameClientParity:false,
  note:'ATTACK POWER what-if after the existing community damage model. Real game attack-stage ordering, hit rounding, event distance, and timed buff refresh are not measured; trigger confirmation must come from the user, not the status threshold estimator.'
 };
}
