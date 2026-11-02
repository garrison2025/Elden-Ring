/**
 * Local-only UNREVIEWED player transcription of per-hit damage and proc events.
 * This can compare against the community formula; it NEVER authenticates real
 * gameplay, upgrades evidence to GOLDEN/VERIFIED or publishes any AR/enemy data.
 * Inputs are recomputed, not trusted from a UI event or saved comparison.
 */
import {calculateFirstProcHitTimeline} from './damage-first-proc-timeline.mjs';
import {validateLocalScreenshotFingerprint} from './ar-screenshot-fingerprint.mjs';

const fail=message=>{throw new RangeError(message)};
const platforms=new Set([
 'PC / Windows','PlayStation 4','PlayStation 5','Xbox One','Xbox Series X|S'
]);
const expectedGame=Object.freeze({app:'1.17.2',regulation:'1.17.3'});
const plain=x=>x&&typeof x==='object'&&!Array.isArray(x);
const strictDate=s=>{
 if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))fail('Date must be YYYY-MM-DD');
 const n=new Date(s+'T00:00:00Z');
 if(!Number.isFinite(n.getTime())||n.toISOString().slice(0,10)!==s||
  n.getUTCFullYear()<2022||n.getUTCFullYear()>2100||
  n.getTime()>Date.now()+86400000)fail('Observation date invalid or in the future');
 return s;
};
function integerList(x,name,{allowNone=false,min=0,max=1000000,length=null}={}){
 if(allowNone&&x==='none')return [];
 if(typeof x!=='string'||x.length<1||x.length>2400)fail(name+' must be an explicit comma-separated integer list');
 const parts=x.split(',').map(y=>y.trim());
 if(parts.some(y=>!/^(?:0|[1-9]\d*)$/.test(y)))fail(name+' needs nonnegative integers (no blanks, signs or exponents)');
 const values=parts.map(Number);
 if(values.some(v=>!Number.isSafeInteger(v)||v<min||v>max))fail(name+' contains out-of-range integers');
 if(length!==null&&values.length!==length)fail(name+' must have exactly '+length+' landed hits');
 return values;
}
export function makeUnreviewedHitEvidence({
 scenario,observedHitDamageCsv,observedProcHitsCsv,
 sampleId,appVersion,regulationVersion,platform,observedAt,
 titleScreenshot,gameplayScreenshot
}={}){
 if(!plain(scenario))fail('An actual in-page calculated scenario is required');
 // Calculate again, so client-provided output rows can never spoof model math.
 const predicted=calculateFirstProcHitTimeline(scenario);
 if(typeof sampleId!=='string'||! /^[A-Za-z0-9][A-Za-z0-9_-]{3,63}$/.test(sampleId))
  fail('Sample ID must have 4–64 safe letters/numbers/dashes/underscores');
 if(typeof appVersion!=='string'||! /^\d+\.\d+(?:\.\d+)?$/.test(appVersion)||
  typeof regulationVersion!=='string'||! /^\d+\.\d+(?:\.\d+)?$/.test(regulationVersion))
  fail('Provide game-screen App and Regulation versions (example 1.17.2 / 1.17.3)');
 if(!platforms.has(platform))fail('Choose an actual supported platform');
 const date=strictDate(observedAt);
 const damages=integerList(observedHitDamageCsv,'Observed per-hit total damage',
  {min:0,max:1000000,length:predicted.hitCount});
 const procs=integerList(observedProcHitsCsv,'Observed proc hit positions',
  {allowNone:true,min:1,max:predicted.hitCount});
 if(procs.length>predicted.hitCount||
  procs.some((v,i)=>i>0&&v<=procs[i-1]))
  fail('Proc hit positions must be strictly increasing, unique and in landed-hit order');
 const title=validateLocalScreenshotFingerprint(titleScreenshot);
 const gameplay=validateLocalScreenshotFingerprint(gameplayScreenshot);
 if(title.sha256===gameplay.sha256&&title.byteLength===gameplay.byteLength)
  fail('Version-screen and gameplay evidence screenshots cannot be identical');
 const versionMatch=appVersion===expectedGame.app&&regulationVersion===expectedGame.regulation;
 const rows=predicted.rows.map((hit,i)=>{
  const observed=damages[i],predictedTotal=hit.totalWithBurst;
  const absoluteDifference=Math.round(Math.abs(observed-predictedTotal)*1e6)/1e6;
  return Object.freeze({
   hit:i+1,move:hit.label,phase:hit.phase,
   predictedHitDamage:hit.damagePerHit,predictedProcBurst:hit.procBurstDamage,
   predictedTotalWithBurst:predictedTotal,
   observedTotalDamage:observed,
   observedMinusPredicted:Math.round((observed-predictedTotal)*1e6)/1e6,
   absoluteDifference,integerDisplayAligned:Math.round(predictedTotal)===observed
  });
 });
 const expectedProcs=predicted.procHits;
 const predictedSet=new Set(expectedProcs),observedSet=new Set(procs);
 const missed=expectedProcs.filter(x=>!observedSet.has(x));
 const unexpected=procs.filter(x=>!predictedSet.has(x));
 const perHitAligned=rows.filter(x=>x.integerDisplayAligned).length;
 const maxAbsoluteDifference=Math.max(...rows.map(x=>x.absoluteDifference));
 const independentComparison=Object.freeze({
  observedProcHitPositions:[...procs],
  predictedProcHitPositions:[...expectedProcs],
  missingPredictedProcPositions:missed,
  unexpectedObservedProcPositions:unexpected,
  procPositionsIdentical:missed.length===0&&unexpected.length===0,
  alignedAtRoundedIntegerDisplay:perHitAligned,
  comparedHitCount:rows.length,maxAbsoluteDifference,
  modelComparison:'UNCERTIFIED_COMMUNITY_FORMULA_DIFFERENCE_ONLY'
 });
 return{
  schemaVersion:1,recordType:'UNREVIEWED-PLAYER-COMBAT-TRANSCRIPTION',
  sampleId,appVersion,regulationVersion,expectedGame:{...expectedGame},
  gameVersionMatchesTarget:versionMatch,platform,observedAt:date,
  inputScenario:structuredClone(scenario),
  comparison:independentComparison,perHit:rows,
  screenshots:{titleScreen:title,gameplayFrame:gameplay},
  reviewStatus:'UNREVIEWED',independentlyReviewedScreenshotCount:0,
  screenshotReviewed:false,gameClientVerified:false,publicationApproved:false,
  note:'A user-transcribed attack series and two byte fingerprints can be checked for consistency but cannot prove game-client origin, input conditions, frame timing, status mechanics, in-game rounding, or independent review. Even exact numerical matches are NOT goldens or a certification.'
 };
}
