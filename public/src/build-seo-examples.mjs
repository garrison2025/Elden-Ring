/**
 * Three intentionally illustrative, original eight-stat allocations.
 * Not recommended PvP builds, source-approved weapon synergies, or a
 * game-client validated performance tier list.
 *
 * The same code is imported at build time for crawlable HTML and at runtime
 * for the optional explicit "Try this" action. No parameterized SEO URLs.
 */
import {CLASSES,validateStats,buildLevel,runeRange} from './core.mjs';

export const BUILD_QUICK_EXAMPLE_ROWS=Object.freeze([
 Object.freeze({
  id:'wretch-11',origin:'Wretch',
  stats:Object.freeze([15,10,10,15,10,10,10,10]),
  label:'Wretch · 11',
  purpose:'Learn how a 10-point allocation changes character level.',
  explanation:'Raise Vigor and Strength by five points each from Wretch base values.'
 }),
 Object.freeze({
  id:'samurai-50',origin:'Samurai',
  stats:Object.freeze([30,11,21,12,30,9,8,8]),
  label:'Samurai · 50',
  purpose:'See how a level-50 allocation can split points between Vigor, Endurance and Dexterity.',
  explanation:'Above Samurai origin: +18 Vigor, +8 Endurance, and +15 Dexterity.'
 }),
 Object.freeze({
  id:'vagabond-150',origin:'Vagabond',
  stats:Object.freeze([60,20,35,50,39,9,9,7]),
  label:'Vagabond · 150',
  purpose:'Inspect a higher-level eight-stat spread without claiming that it is an optimal combat build.',
  explanation:'Above Vagabond origin: +45 Vigor, +10 Mind, +24 Endurance, +36 Strength, and +26 Dexterity.'
 })
]);
const invalid=msg=>{throw new Error(msg);};
export function getReviewedBuildExamples(){
 return BUILD_QUICK_EXAMPLE_ROWS.map(row=>{
  const cls=CLASSES.find(x=>x.name===row.origin&&!x.dlc);
  if(!cls)invalid('Original non-DLC class is missing for example '+row.id);
  const stats=validateStats([...row.stats],cls);
  const level=buildLevel(cls,stats);
  const expectedLevel=Number(row.label.match(/(\d+)$/)?.[1]);
  if(level!==expectedLevel)invalid('Incorrect example level for '+row.id);
  return Object.freeze({
   ...row,stats:Object.freeze(stats),
   level,
   startingLevel:cls.level,
   levelsGained:level-cls.level,
   runesFromOrigin:runeRange(cls.level,level),
   gameClientCombatVerified:false,
   isBestBuildRecommendation:false
  });
 });
}
export function getBuildExampleById(id){
 if(typeof id!=='string'||id.length>30)return null;
 return getReviewedBuildExamples().find(x=>x.id===id)??null;
}
