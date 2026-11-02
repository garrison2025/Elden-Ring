/** Hypothetical first-proc multi-hit timeline; NO game-client parity.
 * Per-hit motion values AND buildup are supplied by the player. Crossing
 * changes subsequent hits only. No decay, repeated procs or resistance growth.
 */
import {calculateManualDamage} from './damage-reference-model.mjs';
import {STATUS_FAMILIES} from './damage-status-buildup.mjs';
import {getBloodCorrection} from './damage-sourced-status-presets.mjs';
const STATUS_IDS=new Set(STATUS_FAMILIES.map(x=>x.id));
const fail=s=>{throw new RangeError(s)};
const integer=(n,label,min,max)=>{
 if(!Number.isInteger(n)||n<min||n>max)fail(label+' must be an integer '+min+'–'+max);
 return n;
};
const number=(n,label,min,max)=>{
 if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max||
  Math.abs(n-Math.round(n*1000)/1000)>1e-9)
  fail(label+' must be a finite number '+min+'–'+max+' with up to 3 decimals');
 return n;
};
const round=n=>Math.round((n+Number.EPSILON)*1e6)/1e6;
export function calculateFirstProcHitTimeline({
 attack,enemy,physicalType='physical',moves,framesPerSecond=60,
 damageMultiplier=1,afterNegationMultiplier=1,
 status='blood',threshold,startingBuildup=0,immune=false,
 afterProcAttackMultiplier=1,afterProcTakenMultiplier=1,
 procBurstDamage=0,bloodResistanceCorrectionId=null
}={}){
 if(!STATUS_IDS.has(status))fail('Unsupported status family');
 if(typeof immune!=='boolean')fail('Immunity must be boolean');
 // Blood only: other statuses often cannot immediately repeat during their
 // active duration. A documented correction ID never proves enemy identity.
 const correction=bloodResistanceCorrectionId===null?null:getBloodCorrection(bloodResistanceCorrectionId);
 if(correction&&status!=='blood')
  fail('Repeat-proc correction supports Blood Loss only; other status durations are unmodeled');

 const limit=number(threshold,'First-proc target threshold',0.001,100000);
 const initial=number(startingBuildup,'Starting buildup',0,100000);
 if(initial>=limit)fail('Starting buildup must be less than the first-proc threshold');
 const extra=number(procBurstDamage,'User-entered proc burst damage',0,1000000);
 const afterAttack=number(afterProcAttackMultiplier,'Post-proc attack factor',0,5);
 const afterTaken=number(afterProcTakenMultiplier,'Post-proc taken factor',0,5);
 const baseAttack=number(damageMultiplier,'Pre-defense factor',0,5);
 const baseTaken=number(afterNegationMultiplier,'Post-negation factor',0,5);
 const fps=integer(framesPerSecond,'FPS',1,240);
 if(!Array.isArray(moves)||moves.length<1||moves.length>8)fail('Provide 1–8 moves');
 let meter=initial,firstProcHit=null,totalFrames=0,globalHit=0;
 let currentThreshold=limit;const procHits=[];
 let totalHitDamage=0,totalBurst=0;
 const rows=[],perMove=[];
 for(const [moveIndex,move] of moves.entries()){
  if(!move||typeof move!=='object'||Array.isArray(move))fail('Invalid move');
  if(typeof move.label!=='string'||!move.label.trim()||move.label.length>100)
   fail('Move label required (max 100 characters)');
  const hits=integer(move.hits,'Move hit count',1,100);
  const frames=integer(move.frames,'Move frames',1,10000);
  totalFrames+=frames;
  if(totalFrames>80000)fail('Sequence frame budget exceeded');
  const mvs=move.hitMotionValues===undefined?
   Array(hits).fill(number(move.motionValue,'Uniform motion value',0,500)):
   move.hitMotionValues;
  if(!Array.isArray(mvs)||mvs.length!==hits)
   fail('Motion values must match each landed hit');
  const values=mvs.map((v,i)=>number(v,'Hit '+(i+1)+' motion value',0,500));
  if(!Array.isArray(move.hitBuildups)||move.hitBuildups.length!==hits)
   fail('Explicit buildup values must match each landed hit (zero is allowed)');
  const buildups=move.hitBuildups.map((v,i)=>number(v,'Hit '+(i+1)+' buildup',0,10000));
  let moveHitDamage=0,moveBurst=0;
  for(let i=0;i<hits;i++){
   globalHit++;
   if(globalHit>200)fail('Maximum 200 hits per timeline');
   const wasTriggered=firstProcHit!==null;
   const damage=calculateManualDamage({attack,enemy,physicalType,
    motionValue:values[i],
    damageMultiplier:baseAttack,
    afterNegationMultiplier:baseTaken,
    scenarioPreDefenseFactor:wasTriggered?afterAttack:1,
    scenarioPostNegationFactor:wasTriggered?afterTaken:1,
    attacksPerSecond:1});
   let triggered=false;
   const buildupBefore=meter;
   let buildupAfter=null;
   if(!wasTriggered||correction){
    meter=round(meter+buildups[i]);
    buildupAfter=meter;
    if(!immune&&meter>=currentThreshold){
     triggered=true;
     if(firstProcHit===null)firstProcHit=globalHit;
     procHits.push(globalHit);
     if(correction){
      // Each increment is a REPLACEMENT against original base threshold,
      // not the sum of successive correction values.
      const index=Math.min(procHits.length-1,correction.length-1);
      currentThreshold=round(limit+correction[index]);
      meter=0; // no-decay, immediate blood-loss reset model
     }else meter=null;
    }
   }
   const eventBurst=triggered?extra:0;
   moveHitDamage+=damage.damagePerHit;
   moveBurst+=eventBurst;
   totalHitDamage+=damage.damagePerHit;
   totalBurst+=eventBurst;
   rows.push({moveIndex:moveIndex+1,label:move.label.trim(),hitInMove:i+1,
    globalHit,motionValue:values[i],buildup:buildups[i],
    buildupBefore,buildupAfter,thresholdAtHit:triggered&&correction?
     (procHits.length===1?limit:round(limit+correction[Math.min(procHits.length-2,correction.length-1)])):
     (correction?currentThreshold:limit),
    nextThreshold:correction?currentThreshold:null,
    phase:triggered?(wasTriggered?'REPEAT_TRIGGER_HIT':'TRIGGER_HIT'):
     wasTriggered?'AFTER_FIRST_PROC':'BEFORE_FIRST_PROC',
    triggered,damagePerHit:damage.damagePerHit,procBurstDamage:eventBurst,
    totalWithBurst:round(damage.damagePerHit+eventBurst),
    appliedAttackMultiplier:wasTriggered?afterAttack:1,
    appliedTakenMultiplier:wasTriggered?afterTaken:1});
  }
  perMove.push({label:move.label.trim(),frames,hits,hitDamage:round(moveHitDamage),
   procBurstDamage:round(moveBurst),totalDamage:round(moveHitDamage+moveBurst)});
 }
 const totalDamage=round(totalHitDamage+totalBurst);
 return{status:'EXPERIMENTAL_FIRST_PROC_TIMELINE',verification:'EXPERIMENTAL',
  statusFamily:status,immune,threshold:limit,startingBuildup:initial,
  firstProcHit,firstProcMove:firstProcHit===null?null:rows[firstProcHit-1].moveIndex,
  procHits,procCount:procHits.length,bloodResistanceCorrectionId:correction?bloodResistanceCorrectionId:null,
  nextBloodThreshold:correction?currentThreshold:null,
  totalFrames,framesPerSecond:fps,hitCount:globalHit,rows,perMove,
  totalHitDamage:round(totalHitDamage),totalProcBurstDamage:round(totalBurst),
  damagePerSequence:totalDamage,sequenceSeconds:round(totalFrames/fps),
  estimatedDps:round(totalDamage*fps/totalFrames),
  caveat:(correction?
   'Hypothetical repeated Blood Loss threshold crossings only, using a user-selected community correction ID. Corrections REPLACE the prior bonus on base resistance. All hit buildup/motion/frames/target initial resistance remain manually supplied; immediate meter reset, zero decay and identical manually entered burst per proc are assumptions. Target mapping, status timing, PvP and actual game damage are NOT verified.':
   'Hypothetical zero-decay FIRST proc only. Hit order is entered order, not proven animation timestamps. The triggering hit uses pre-proc damage factors; subsequent hits use explicitly entered hypothetical post-proc factors. Proc burst is user-supplied, not inferred. After the first proc, meter, resistance growth, repeated procs, expiry of timed buffs and actual game rounding are unknown.')+
   ' No in-game or Tarnished.dev parity is claimed.'};
}
