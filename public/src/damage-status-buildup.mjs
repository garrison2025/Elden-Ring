/** No-decay FIRST status threshold estimator.
 * Actual enemies have distinct status resistances. Buildup decays, status
 * resistance changes after proc, and some targets are immune. We do not
 * invent these values or call a source-only estimate "game-client verified".
 *
 * Status families and mitigations:
 * https://eldenring.wiki.gg/wiki/Status_Effects
 * Post-proc resistance changes:
 * https://eldenring.wiki.gg/wiki/Resistance_Correction
 */
export const STATUS_FAMILIES=Object.freeze([
 Object.freeze({id:'blood',label:'Blood Loss',resistedBy:'Robustness'}),
 Object.freeze({id:'frost',label:'Frostbite',resistedBy:'Robustness'}),
 Object.freeze({id:'poison',label:'Poison',resistedBy:'Immunity'}),
 Object.freeze({id:'rot',label:'Scarlet Rot',resistedBy:'Immunity'}),
 Object.freeze({id:'sleep',label:'Sleep',resistedBy:'Focus'}),
 Object.freeze({id:'madness',label:'Madness',resistedBy:'Focus'})
]);
const STATUS_LOOKUP=Object.freeze(Object.fromEntries(STATUS_FAMILIES.map(s=>[s.id,s])));
const fail=msg=>{throw new RangeError(msg)};
function decimal(v,label,{min=0,max=100000}={}){
 if(typeof v!=='number'&&typeof v!=='string')fail(label+' must be a decimal.');
 if(typeof v==='string'&&!/^(?:\d+(?:\.\d{1,3})?|\.\d{1,3})$/.test(v.trim()))
  fail(label+' must have 0-3 decimal places.');
 const n=Number(v);
 if(!Number.isFinite(n)||n<min||n>max||Math.abs(n-Math.round(n*1000)/1000)>1e-9)
  fail(label+' must be between '+min+' and '+max+' with at most 3 decimals.');
 return n;
}
const round=v=>Math.round(v*1000)/1000;
export function estimateFirstStatusProc({
 status='blood',perHit='80',targetThreshold='200',startingBuildup='0',
 maxHits=20,immune=false,hitSequence=''
}={}){
 if(!Object.hasOwn(STATUS_LOOKUP,status))fail('Unsupported status effect.');
 if(typeof immune!=='boolean')fail('Immunity must be boolean.');
 if(!Number.isInteger(maxHits)||maxHits<1||maxHits>100)
  fail('Simulation must cover 1 to 100 landed status hits.');
 const threshold=decimal(targetThreshold,'Target status threshold',{min:0.001,max:100000});
 const starting=decimal(startingBuildup,'Current status buildup',{max:100000});
 if(starting>=threshold)fail('Current buildup must be below the target threshold; a completed proc resets the meter.');
 const per=decimal(perHit,'Effective buildup per landed hit',{min:0.001,max:10000});
 if(typeof hitSequence!=='string'||hitSequence.length>750)
  fail('Hit sequence must be at most 750 characters.');
 const source=hitSequence.trim();
 let sequence=null;
 if(source){
  const raw=source.split(',');
  if(raw.length>100||raw.some(x=>!x.trim()))
   fail('Provide between 1 and 100 comma-separated landed hit values.');
  sequence=raw.map(x=>decimal(x.trim(),'Hit buildup',{min:0,max:10000}));
 }
 const family=STATUS_LOOKUP[status];
 if(immune)return{
  status:'IMMUNE_NO_PROC',family,immune:true,threshold,starting,
  perHit:per,firstProcHit:null,simulationHits:0,rows:[],
  noDecayLowerBoundHits:null,
  caveat:'You marked the target as immune. No amount of positive buildup is asserted to trigger this status.'
 };
 const values=sequence??Array.from({length:maxHits},()=>per);
 let meter=starting,firstProcHit=null;
 const rows=[];
 for(let i=0;i<Math.min(maxHits,values.length);i++){
  meter=round(meter+values[i]);
  const triggered=meter>=threshold;
  rows.push({hit:i+1,landedBuildup:values[i],totalBeforeProc:meter,triggered});
  if(triggered){firstProcHit=i+1;break;}
 }
 const minHits=sequence?null:Math.ceil((threshold-starting)/per);
 return{
  status:firstProcHit!==null?'FIRST_PROC_WITHOUT_DECAY':'NOT_REACHED_IN_SCENARIO',
  family,immune:false,threshold,starting,perHit:per,
  sequenceMode:!!sequence,simulatedAvailableHits:values.length,
  simulationHits:rows.length,
  firstProcHit,rows,
  noDecayLowerBoundHits:minHits,
  caveat:'First threshold crossing ONLY, assuming no buildup decay between landed hits. Inputs are user supplied (not a named enemy, Arcane-scaling, weapon-affinity or versioned status source). Real timed decay can need MORE hits. After a proc the meter resets and target resistance may increase; proc HP damage, PvP and further procs are NOT computed.'
 };
}
