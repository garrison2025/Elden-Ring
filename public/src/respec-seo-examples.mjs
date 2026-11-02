/**
 * Original, reproducible examples for one distinct Respec task:
 * change eight attribute allocations WITHOUT buying additional levels.
 * Source: bundled base-game starting class values, not claimed game-client
 * damage / respec-item inventory.
 */
import {CLASSES,compareRespec,buildLevel} from './core.mjs';
const examples=[
 {id:'wretch-switch',name:'Wretch · level 11',origin:'Wretch',
  before:[15,10,10,15,10,10,10,10],
  after:[15,10,10,10,15,10,10,10],
  purpose:'Move five points from Strength to Dexterity. Your character stays level 11.'},
 {id:'samurai-trade',name:'Samurai · level 50',origin:'Samurai',
  before:[30,11,21,12,30,9,8,8],
  after:[30,11,13,20,30,9,8,8],
  purpose:'Trade eight Endurance points for Strength while keeping the same level-50 budget.'},
 {id:'samurai-over',name:'Samurai · invalid level 51',origin:'Samurai',
  before:[30,11,21,12,30,9,8,8],
  after:[30,11,13,20,31,9,8,8],
  purpose:'An extra Dexterity point would require level 51, so this is one point over budget.'}
];
export function getRespecExamples(){
 return examples.map(x=>{
  const cls=CLASSES.find(c=>c.name===x.origin&&!c.dlc);
  if(!cls)throw Error('Missing reviewed base-game origin '+x.origin);
  const outcome=compareRespec(cls,x.before,x.after);
  if(buildLevel(cls,x.before)!==(x.id==='wretch-switch'?11:50)||
     (x.id==='samurai-over'?!outcome.withinBudget:!outcome.valid))
   throw Error('Respec worked example no longer matches base source math: '+x.id);
  return Object.freeze({...x,before:Object.freeze([...x.before]),after:Object.freeze([...x.after]),
   currentLevel:outcome.currentLevel,plannedLevel:outcome.plannedLevel,
   remainingPoints:outcome.remainingPoints,valid:outcome.valid});
 });
}
export function findRespecExample(id){
 return typeof id==='string'?getRespecExamples().find(x=>x.id===id)??null:null;
}
