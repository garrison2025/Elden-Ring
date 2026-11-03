/**
 * Starting-class trade-off: lowest final character level versus the total
 * level-up runes a NEW character spends from that origin's starting level.
 * Uses only existing audited class vectors, class optimizer and rune formula.
 * These are different optimization objectives, not a weapon/build ranking.
 */
import {CLASSES,optimizeClasses,runeRange} from './core.mjs';

export const CLASS_RUNE_PRESETS=Object.freeze([
 Object.freeze({id:'strength',label:'Strength example',stats:Object.freeze([40,12,25,35,15,9,9,7])}),
 Object.freeze({id:'dexterity',label:'Dexterity example',stats:Object.freeze([40,15,25,12,35,9,9,7])}),
 Object.freeze({id:'sorcery',label:'Sorcery example',stats:Object.freeze([35,25,20,8,12,40,8,7])}),
 Object.freeze({id:'faith-arcane',label:'Faith / Arcane starter trade-off',stats:Object.freeze([10,11,8,10,5,5,13,15])})
]);

export function compareClassRunePaths(target,{allowExtra=false,sortBy='level'}={}){
 if(sortBy!=='level'&&sortBy!=='runes')throw new RangeError('Unknown class comparison goal.');
 const byLevel=optimizeClasses(target,allowExtra);
 const lowestFinalLevel=byLevel[0].level;
 const rows=byLevel.map(item=>{
  const source=CLASSES.find(x=>x.name===item.className);
  if(!source)throw new Error('Starting class missing from reviewed source.');
  const levelUps=item.level-source.level;
  if(levelUps<0)throw new Error('Class cannot require negative level-ups.');
  return Object.freeze({
   ...item,startingLevel:source.level,levelUps,
   runeTotal:runeRange(source.level,item.level),
   extraFinalLevels:item.level-lowestFinalLevel
  });
 });
 const cheapest=rows.slice().sort((a,b)=>a.runeTotal-b.runeTotal||
  a.level-b.level||a.className.localeCompare(b.className))[0];
 const sorted=rows.slice().sort(sortBy==='level'?
  (a,b)=>a.level-b.level||a.runeTotal-b.runeTotal||a.className.localeCompare(b.className):
  (a,b)=>a.runeTotal-b.runeTotal||a.level-b.level||a.className.localeCompare(b.className));
 return Object.freeze({
  rows:Object.freeze(sorted),
  lowestFinalLevel,lowestRuneTotal:cheapest.runeTotal,
  lowestLevelOrigin:byLevel[0].className,lowestRuneOrigin:cheapest.className,
  goal:sortBy
 });
}

export function getClassRunePresetSummaries(){
 return CLASS_RUNE_PRESETS.map(preset=>{
  const result=compareClassRunePaths(preset.stats,{allowExtra:false});
  const levelWinner=result.rows[0];
  const runeWinner=result.rows.find(x=>x.className===result.lowestRuneOrigin);
  return Object.freeze({
   ...preset,minimumLevel:levelWinner.level,minimumLevelClass:levelWinner.className,
   minimumRunes:runeWinner.runeTotal,minimumRuneClass:runeWinner.className,
   runeWinnerLevel:runeWinner.level
  });
 });
}
