/**
 * Pure same-level respec editing helpers. Only the eight character attributes
 * are modified; no starting class, rune cost, item consumption, or game state
 * is inferred. A failed edit always leaves the input arrays unchanged.
 */
import {STATS,validateStats,compareRespec} from './core.mjs';

function checkedIndex(index){
 if(!Number.isInteger(index)||index<0||index>=STATS.length)
  throw new RangeError('Choose one of the eight character attributes.');
 return index;
}
function checkedPair(origin,current,proposed){
 const before=validateStats(current,origin);
 const after=validateStats(proposed,origin);
 return {before,after,result:compareRespec(origin,before,after)};
}

/** Put the COMPLETE remaining/over-budget difference in exactly one stat. */
export function balanceRespecDifference(origin,current,proposed,statIndex){
 const index=checkedIndex(statIndex);
 const {before,after,result}=checkedPair(origin,current,proposed);
 const difference=result.remainingPoints;
 if(difference===0)throw new RangeError('The proposed attributes already use exactly the current level budget.');
 const nextValue=after[index]+difference;
 if(nextValue>99)
  throw new RangeError(STATS[index]+' cannot exceed 99. Choose another stat or adjust the distribution first.');
 if(nextValue<origin.stats[index])
  throw new RangeError(STATS[index]+' cannot go below the '+origin.name+' starting minimum of '+origin.stats[index]+'. Choose another stat.');
 const next=[...after];next[index]=nextValue;
 if(!compareRespec(origin,before,next).valid)throw new Error('Unable to preserve the same-level respec budget.');
 return next;
}

/** Transfer invested points between two proposed stats without changing total. */
export function moveRespecPoints(origin,current,proposed,sourceIndex,targetIndex,points){
 const source=checkedIndex(sourceIndex),target=checkedIndex(targetIndex);
 const {before,after,result}=checkedPair(origin,current,proposed);
 if(source===target)throw new RangeError('Choose two different attributes to move points.');
 if(!Number.isInteger(points)||points<1||points>99)
  throw new RangeError('Points to move must be a whole number from 1 to 99.');
 if(after[source]-points<origin.stats[source])
  throw new RangeError('Not enough available '+STATS[source]+' points above the '+origin.name+' starting minimum.');
 if(after[target]+points>99)
  throw new RangeError(STATS[target]+' cannot exceed 99.');
 const next=[...after];next[source]-=points;next[target]+=points;
 if(compareRespec(origin,before,next).remainingPoints!==result.remainingPoints)
  throw new Error('A point transfer must preserve the current level budget.');
 return next;
}
