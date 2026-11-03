/**
 * Source-scoped Endurance planning on the ALREADY-indexed Equip Load tool.
 * Reuses existing 90 original Tarnished.dev v1.17 Wretch no-buff single-axis
 * observations; NO new scraping, data imports or game-client validation.
 * Displayed max load has ONE DECIMAL, not the hidden exact game value:
 * use a 0.1 load-unit planning buffer to avoid claiming strict roll
 * thresholds from rounded source readouts. Not a guaranteed in-game tier.
 */
import {V117_WRETCH_NO_GEAR_CURVES,V117_BASE_CURVE_FIRST,
 V117_BASE_CURVE_LAST} from './v117-base-vitals-direct.mjs';
export const ENDURANCE_ROLL_TARGETS=Object.freeze({
 light:Object.freeze({name:'Light roll',strictFraction:0.3,numerator:3}),
 medium:Object.freeze({name:'Medium or lighter roll',strictFraction:0.7,numerator:7})
});
export const ENDURANCE_DISPLAY_BUFFER=0.1;
const invalid=m=>{throw new RangeError(m)};
function weightNumber(raw){
 if(typeof raw!=='string'&&typeof raw!=='number')
  invalid('Enter your actual equipped weight as a number.');
 const s=String(raw).trim();
 if(!/^(?:0|[1-9][0-9]{0,2})(?:\.[0-9]{1,2})?$/.test(s))
  invalid('Equipped weight must be a number from 0 to 999 with up to 2 decimals.');
 const n=Number(s);
 if(!Number.isFinite(n)||n<0||n>999)
  invalid('Equipped weight must be from 0 to 999.');
 return n;
}
export function findReferenceEnduranceForRoll(weightRaw,target='light'){
 const w=weightNumber(weightRaw);
 if(!Object.hasOwn(ENDURANCE_ROLL_TARGETS,target))
  invalid('Choose a light or medium equip load target.');
 const cfg=ENDURANCE_ROLL_TARGETS[target];
 const loads=V117_WRETCH_NO_GEAR_CURVES.maxEquipLoad;
 if(!Array.isArray(loads)||loads.length!==90||
  loads.some((n,i)=>!Number.isFinite(n)||n<0||(i>0&&n<loads[i-1])))
  invalid('Original sampled Endurance curve is incomplete; results withheld.');
 // Exact hundredths-versus-tenths comparison: avoid IEEE754 ambiguity
 // at equality (e.g. 14.43 is EXACTLY 30% of buffered 48.1).
 const weightHundredths=Math.round(w*100);
 const bufferedLoadTenths=i=>Math.round(loads[i]*10)-1;
 const valueAt=i=>({endurance:i+V117_BASE_CURVE_FIRST,
  displayedBaseMaxLoad:loads[i],
  planningMaxLoadAfterBuffer:bufferedLoadTenths(i)/10,
  planningLimit:cfg.numerator*bufferedLoadTenths(i)/100});
 const first=loads.findIndex((_,i)=>weightHundredths<cfg.numerator*bufferedLoadTenths(i));
 if(first<0){
  return Object.freeze({
   status:'NO_SAMPLED_ENDURANCE_MATCH',
   requestedWeight:w,target,thresholdPercent:cfg.strictFraction*100,
   requiredEndurance:null,candidate:null,previous:null,
   lastSample:valueAt(loads.length-1),
   sourceRange:[V117_BASE_CURVE_FIRST,V117_BASE_CURVE_LAST],
   assumption:'Wretch no-gear Endurance curve; no equip-load buffs or talismans',
   bufferLoadUnits:ENDURANCE_DISPLAY_BUFFER,
   observedClientGameRollTier:false,
   note:'The stored 10–99 reference Endurance curve cannot meet the requested roll target with the 0.1 displayed-load planning buffer. It does NOT prove an in-game character can never do so with equipment bonuses.'
  });
 }
 const candidate=valueAt(first);
 const previous=first===0?null:valueAt(first-1);
 return Object.freeze({
  status:'SOURCE_DISPLAY_PLANNING_ESTIMATE',
  requestedWeight:w,target,thresholdPercent:cfg.strictFraction*100,
  requiredEndurance:candidate.endurance,candidate,previous,
  sourceRange:[V117_BASE_CURVE_FIRST,V117_BASE_CURVE_LAST],
  assumption:'Wretch no-gear Endurance curve; no equip-load buffs or talismans',
  bufferLoadUnits:ENDURANCE_DISPLAY_BUFFER,
  observedClientGameRollTier:false,
  note:'Earliest Endurance from the 90 existing v1.17 Wretch source-site displayed max loads with an added 0.1 planning buffer. This is an estimate, NOT a guaranteed real in-game light/medium roll. Verify your actual max load and weight in the separate manual roll checker.'
 });
}
