/**
 * Lightweight, first-proc-only BLOOD quick estimate.
 *
 * Reuses the already attributed community NG/solo boss Blood Loss thresholds
 * and existing first-status threshold estimator. User must enter EFFECTIVE
 * buildup per actual landed hit, not a guessed weapon nominal stat.
 *
 * No animation frames, physical enemy defense, repeated procs, resistance
 * corrections, or game-client parity are claimed or computed.
 */
import {resolveBossBleedReference} from './damage-boss-bleed-references.mjs';
import {estimateFirstStatusProc} from './damage-status-buildup.mjs';

export function estimateBossFirstBloodHits({bossId,effectiveBuildup}={}){
 // Strict source scope: only the two manually reviewed community snapshots.
 const boss=resolveBossBleedReference(bossId,{journey:'NG',cooperators:0});
 // The lower-bound model assumes identical EFFECTIVE buildup on each landed
 // hit; actual multi-hit Ashes of War require the full per-hit sequence input.
 const estimate=estimateFirstStatusProc({
  status:'blood',perHit:effectiveBuildup,targetThreshold:boss.threshold,
  startingBuildup:0,maxHits:100,immune:false
 });
 return{
  referenceStatus:boss.evidence,
  source:boss.source,
  gameClientVerified:false,
  bossId:boss.id,bossName:boss.name,phase:boss.phase,
  mode:'NG_SOLO_FIRST_BLOOD_LOSS__NO_DECAY_CONSTANT_EFFECTIVE_HITS',
  threshold:boss.threshold,effectiveBuildup:estimate.perHit,
  theoreticalNoDecayHits:estimate.noDecayLowerBoundHits,
  firstProcWithin100Hits:estimate.firstProcHit,
  hitLimit:100,firstProcHitModelVerified:false,
  caveat:'Theoretical no-decay FIRST Blood Loss threshold crossing only. The effective buildup per actual landed hit is manually entered; real weapon affinity, Arcane scaling, per-hit skill status multipliers, status decay, immunities and enemy state are not automatically known. Real timed combat may require more hits. Community NG solo boss reference; no Regulation 1.17.3 game-client verification, burst damage, DPS or subsequent procs.'
 };
}
