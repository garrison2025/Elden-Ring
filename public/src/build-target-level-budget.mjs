/**
 * Target-RL stat-point budget using only the existing class vectors and
 * level/rune formulas. No new game data or third-party API.
 *
 * A target is informational. This function never allocates attributes,
 * modifies a build, creates a save, or asserts a good combat build.
 */
import {CLASSES,buildLevel,requireLevel,runeRange,validateStats} from './core.mjs';
const fail=m=>{throw new RangeError(m)};
export const BUILD_TARGET_MILESTONES=Object.freeze([125,150,200]);
export function planBuildTargetLevel(origin,rawStats,targetLevel){
 if(!origin||!CLASSES.some(c=>c.name===origin.name&&c.level===origin.level&&
  c.stats.join(',')===origin.stats?.join(',')))
  fail('Select a recognized starting class to plan a target level.');
 const target=requireLevel(targetLevel);
 const stats=validateStats(rawStats,origin);
 const current=buildLevel(origin,stats);
 const allocated=current-origin.level;
 if(target<origin.level)return Object.freeze({
  status:'TARGET_BELOW_CLASS_START',className:origin.name,
  classStartLevel:origin.level,currentLevel:current,targetLevel:target,
  allocatedPoints:allocated,availableAtTarget:null,
  remainingPoints:null,pointsOverTarget:null,
  additionalRunes:null,linkable:false,
  note:'This target is below the selected starting class level. That origin cannot have the requested character level.'
 });
 const budget=target-origin.level;
 const delta=target-current;
 const underOrOn=delta>=0;
 return Object.freeze({
  status:underOrOn?(delta===0?'AT_TARGET':'POINTS_REMAIN'):'OVER_TARGET',
  className:origin.name,classStartLevel:origin.level,
  currentLevel:current,targetLevel:target,allocatedPoints:allocated,
  availableAtTarget:budget,
  remainingPoints:underOrOn?delta:0,
  pointsOverTarget:underOrOn?0:-delta,
  additionalRunes:underOrOn?runeRange(current,target):null,
  linkable:underOrOn,
  note:underOrOn?
   'Unspent points describe a future target level, not points you currently own or a respec refund. Rune cost covers only character level-ups from this planned level.':
   'This build exceeds the selected target. Reducing its attributes means a separate respec plan; rune level-up cost is not a respec cost.'
 });
}
export function getOriginalClassLevelBudgets(levels=BUILD_TARGET_MILESTONES){
 if(!Array.isArray(levels)||levels.length!==3||levels.some(x=>!Number.isInteger(x)||x<1||x>713)||
  new Set(levels).size!==3)fail('Need exactly three distinct target levels in 1–713.');
 return CLASSES.filter(c=>!c.dlc).map(c=>Object.freeze({
  className:c.name,startingLevel:c.level,
  points:Object.freeze(levels.map(t=>t<c.level?null:t-c.level))
 }));
}
