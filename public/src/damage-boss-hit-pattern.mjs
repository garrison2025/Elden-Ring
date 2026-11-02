/**
 * Bounded, no-frame, manually defined variable status-buildup pattern.
 * The user supplies ACTUAL effective buildup for each LANDED hit; no
 * weapon group, affinity or FP availability is inferred.
 */
import {resolveBossBleedReference} from './damage-boss-bleed-references.mjs';
import {estimateFirstStatusProc} from './damage-status-buildup.mjs';
import {buildRepeatingThrustMove,STATUS_REFERENCE_SOURCES}
 from './damage-sourced-status-presets.mjs';
const fail=m=>{throw new RangeError(m);};
const numeric=/^(?:\d+(?:\.\d{1,3})?|\.\d{1,3})$/;

export function parseEffectiveHitPattern(input){
 if(typeof input!=='string'||input.length<1||input.length>100)
  fail('Enter 2–8 comma-separated effective Blood Loss values for landed hits.');
 const tokens=input.split(',');
 if(tokens.length<2||tokens.length>8)
  fail('Enter 2–8 landed hits per attack; no other attack pattern is inferred.');
 const numbers=tokens.map(t=>{
  const v=t.trim();
  if(!numeric.test(v))fail('Each landed hit needs a nonnegative number with at most 3 decimals.');
  const n=Number(v);
  if(!Number.isFinite(n)||n<0||n>10000)
   fail('Per-hit effective Blood Loss must be between 0 and 10000.');
  return n;
 });
 if(!numbers.some(x=>x>0))fail('At least one actual hit must have positive Blood Loss buildup.');
 return numbers;
}

export function estimateBossVariableBloodHits({bossId,hitPattern,attackUses=10}={}){
 const source=resolveBossBleedReference(bossId,{journey:'NG',cooperators:0});
 const pattern=parseEffectiveHitPattern(hitPattern);
 if(!Number.isInteger(attackUses)||attackUses<1||attackUses>10)
  fail('Only 1 to 10 complete attacks can be modeled.');
 const total=pattern.length*attackUses;
 if(total>80)fail('Maximum 80 landed hits in the bounded manual pattern.');
 const values=Array.from({length:attackUses},()=>pattern).flat();
 const result=estimateFirstStatusProc({
  status:'blood',perHit:'1',targetThreshold:source.threshold,
  startingBuildup:'0',hitSequence:values.join(','),maxHits:total
 });
 const first=result.firstProcHit;
 return{
  source:source.source,
  boss:source.name,bossId:source.id,threshold:source.threshold,
  phase:source.phase,
  sourceEvidence:source.evidence,
  status:'MANUAL_VARIABLE_HITS__COMMUNITY_NG_SOLO__NO_DECAY_FIRST_PROC',
  gameClientVerified:false,pattern:[...pattern],attackUses,
  maxLandedHits:total,firstProcHit:first,
  firstProcAttack:first===null?null:Math.ceil(first/pattern.length),
  firstProcHitWithinAttack:first===null?null:((first-1)%pattern.length)+1,
  rows:result.rows.map(row=>({
   attack:Math.ceil(row.hit/pattern.length),
   hitInAttack:((row.hit-1)%pattern.length)+1,
   landedBuildup:row.landedBuildup,
   totalBeforeProc:row.totalBeforeProc,
   triggered:row.triggered
  })),
  limitation:'Manual effective buildup per landed hit. The pattern is repeated as entered, regardless of real FP, attack compatibility, opponent availability or duration. The first Blood Loss threshold is community NG-solo sourced; buildup decay, subsequent procs and their changed resistances, frames, damage, skill eligibility and current-game parity are NOT modeled.'
 };
}
/** Optional COMMUNITY-source skill-factor suggestion, NEVER automatic
 * weapon eligibility or post-affinity status scaling.
 * Valid only when a user explicitly identifies the real Repeating Thrust.
 */
export function proposeRepeatingThrustPattern({confirmedSkill,manualEffectiveBaseBuildup}={}){
 if(confirmedSkill!==true)
  fail('Confirm the actual selected attack is Repeating Thrust before using community status factors.');
 if(typeof manualEffectiveBaseBuildup!=='string'||
  !/^(?:0|[1-9]\d{0,4})$/.test(manualEffectiveBaseBuildup))
  fail('Enter your own positive integer effective buildup before this skill’s hit multipliers.');
 const base=Number(manualEffectiveBaseBuildup);
 if(base<1||base>10000)fail('Effective skill base buildup must be 1–10000.');
 const move=buildRepeatingThrustMove({
  weaponGroup:'standard',baseStatusBuildup:base
 });
 return {
  hitPattern:move.hitBuildups.join(','),
  factors:[1,.5,.5,1],
  hitBuildups:[...move.hitBuildups],
  source:STATUS_REFERENCE_SOURCES.repeatingThrust,
  evidence:move.sourceStatus,
  gameClientVerified:false,
  warning:'Only a source-attributed 100%/50%/50%/100% four-hit community pattern. It is NOT an identification of your weapon, skill eligibility or current-game effective buildup. Community pages have conflicting total-status descriptions; game-client parity and frame timing are not established.'
 };
}
