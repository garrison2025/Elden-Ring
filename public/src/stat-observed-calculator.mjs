/**
 * Narrow real-site v1.17 Stats Calculator. No guessed curve values.
 * Uses the existing 90-point Wretch, unbuffed/no-gear observations.
 * NOT a claim of Regulation 1.17.3 game-client verification.
 */
import {STATS,buildLevel,CLASSES} from './core.mjs';
import {verifiedV117BaseVitals,V117_BASE_CURVE_FIRST,V117_BASE_CURVE_LAST} from './v117-base-vitals-direct.mjs';
export const STAT_OBSERVATION_SOURCE='https://github.com/garrison2025/Elden-Ring/actions/runs/41281685407';
export const STAT_SUPPORTED_SCOPE=Object.freeze({
 reference:'Tarnished.dev public v1.17 browser observations',
 range:[V117_BASE_CURVE_FIRST,V117_BASE_CURVE_LAST],
 outputs:['HP','FP','Stamina','Max Equip Load (one-decimal display)'],
 excluded:['attributes 1–9 for VIG/MND/END','gear, runes, talismans, Physick and buffs','defense, resistance, poise, weapon AR and actual damage','independent current game-client verification']
});
const WRETCH=CLASSES.find(x=>x.name==='Wretch');
export function parseEightStats(raw){
 if(!Array.isArray(raw)||raw.length!==8)throw new RangeError('Enter all eight attributes.');
 return raw.map((s,i)=>{
  if(typeof s!=='number' && (typeof s!=='string'||!(/^\d{1,2}$/.test(s.trim()))))
   throw new RangeError(STATS[i]+' must be a whole number from 10 to 99 in this verified data scope.');
  const n=Number(s);
  if(!Number.isInteger(n)||n<10||n>99)
   throw new RangeError(STATS[i]+' must be 10–99 for the observed Wretch baseline. Values below 10 are not inferred.');
  return n;
 });
}
export function calculateObservedStats(raw){
 const stats=parseEightStats(raw);
 const vitals=verifiedV117BaseVitals(stats,{origin:'Wretch'});
 if(vitals.status==='unsupported-baseline')throw Error('Unsupported observed vital-stat baseline.');
 return Object.freeze({
  stats:Object.freeze(stats),level:buildLevel(WRETCH,stats),vitals,
  evidence:vitals.status==='direct-wretch-axis'?'DIRECT_ONE_AXIS':'COMPOSED_PER_AXIS_UNVERIFIED',
  source:STAT_OBSERVATION_SOURCE,
  scope:'Wretch starting class, no equipment or buffs; exact source-site UI readouts at VIG/MND/END 10–99. Mixed builds are a combination of independently observed per-stat curves.'
 });
}
export function compareObservedStats(before,after){
 const a=calculateObservedStats(before),b=calculateObservedStats(after);
 const fields=['hp','fp','stamina','maxEquipLoadDisplay'];
 return Object.freeze({
  before:a,after:b,
  attributeDeltas:Object.freeze(b.stats.map((n,i)=>n-a.stats[i])),
  levelDelta:b.level-a.level,
  changes:Object.freeze(Object.fromEntries(fields.map(key=>[key,Number((b.vitals[key]-a.vitals[key]).toFixed(key==='maxEquipLoadDisplay'?1:0))]))),
  status:a.evidence==='DIRECT_ONE_AXIS'&&b.evidence==='DIRECT_ONE_AXIS'?'SAMPLED_ONE_AXIS':'COMPOSED_PER_AXIS_UNVERIFIED'
 });
}
export function statStepPreview(raw,attributeIndex,step){
 const stats=parseEightStats(raw);
 if(!Number.isInteger(attributeIndex)||attributeIndex<0||attributeIndex>7)throw new RangeError('Unsupported stat.');
 if(![1,5,10].includes(step))throw new RangeError('Step must be 1, 5 or 10.');
 const next=stats.slice();next[attributeIndex]=Math.min(99,next[attributeIndex]+step);
 return compareObservedStats(stats,next);
}
