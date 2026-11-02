/**
 * Narrow, attributed explanatory breakpoints from Bandai Namco's public
 * 2023 Elden Ring advanced-stats guide.
 * These are guides for WHICH RETURN is being discussed, not a regulation
 * 1.17.3 weapon/skill curve or calculated HP/FP/damage at every attribute.
 */
export const SOFT_CAP_SOURCE='https://www.bandainamcoent.com/news/elden-ring-introduction-part-2-advanced-stats';
export const SOFT_CAP_GUIDE=Object.freeze([
 {key:'vigor-hp',stat:'Vigor',label:'HP',caps:[40,60],note:'The official example reports 1,450 HP at 40 VIG, 1,900 at 60 and 2,100 at 99. Exact intermediate HP is not modeled.'},
 {key:'mind-fp',stat:'Mind',label:'FP',caps:[60],note:'The publisher describes strong FP growth around 35–50 Mind and a clear slowdown beyond 60. Do not mistake a useful flask target for a universal damage cap.'},
 {key:'endurance-stamina',stat:'Endurance',label:'Stamina',caps:[50],note:'Stamina returns slow at about 50 END. This does not describe the equip load curve.'},
 {key:'endurance-load',stat:'Endurance',label:'Equip load',caps:[60],note:'Equip-load growth has a separate later breakpoint at about 60 END. Check your actual game-displayed max load in the equip calculator.'},
 {key:'strength-weapon',stat:'Strength',label:'Weapon scaling',caps:[20,55,80],note:'Approximate damage-stat guide. The benefit depends on the specific weapon, affinity and its actual scaling curve; two-handing has a separate effective-Strength rule.'},
 {key:'dexterity-weapon',stat:'Dexterity',label:'Weapon scaling',caps:[20,55,80],note:'Approximate damage-stat guide, not a promise of specific Attack Rating. Casting speed is a separate Dexterity effect.'},
 {key:'intelligence-weapon',stat:'Intelligence',label:'Weapon scaling',caps:[20,50,80],note:'Weapon scaling; not identical to the sorcery-scaling return of a particular staff.'},
 {key:'intelligence-spell',stat:'Intelligence',label:'Sorcery scaling',caps:[60,80],note:'General spell-tool scaling guide; staff choice, scaling stats and upgrade level determine actual result.'},
 {key:'faith-weapon',stat:'Faith',label:'Weapon scaling',caps:[20,50,80],note:'Weapon scaling; not identical to the incantation scaling of a selected seal.'},
 {key:'faith-spell',stat:'Faith',label:'Incantation scaling',caps:[60,80],note:'General casting-tool guide; individual seals and multi-stat scaling can behave differently.'},
 {key:'arcane-weapon',stat:'Arcane',label:'Weapon scaling',caps:[20,50,80],note:'Official broad weapon-scaling example. Do not apply this sequence automatically to Blood Loss or Poison buildup.'},
 {key:'arcane-spell',stat:'Arcane',label:'Spell-tool scaling',caps:[30,45],note:'This is the publisher’s Arcane casting-tool guide, not an Arcane status-buildup or item-discovery cap.'}
].map(row=>Object.freeze({...row,caps:Object.freeze(row.caps)})));
export function readSoftCapRow(key){
 return SOFT_CAP_GUIDE.find(row=>row.key===key)??null;
}
export function nextSoftCap(key,current){
 const row=readSoftCapRow(key);
 if(!row||typeof current!=='number'||!Number.isInteger(current)||current<1||current>99)
  throw new RangeError('Select a reference category and enter an integer attribute value from 1 to 99.');
 const next=row.caps.find(x=>x>current)??null;
 return Object.freeze({
  key,row,current,next,points:next===null?null:next-current,
  reached:row.caps.filter(x=>x<=current),
  hardLimit:99
 });
}
