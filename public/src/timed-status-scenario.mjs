import {STATUS_FAMILIES} from './damage-status-buildup.mjs';
const fail=m=>{throw new RangeError(m)};
const decimal=(n,lo,hi,label)=>{if(typeof n!=='number'||!Number.isFinite(n)||n<lo||n>hi||Math.abs(n*1000-Math.round(n*1000))>1e-7)fail('Invalid '+label);return n;};
const round=n=>Math.round(n*1e6)/1e6;
export function parseTimedStatusHits(raw){
 if(typeof raw!=='string'||raw.length>10000)fail('Provide at most 10,000 characters of time,buildup rows.');
 const lines=raw.trim().split(/\r?\n/);
 if(lines.length<1||lines.length>200)fail('Provide 1–200 hit rows.');
 return lines.map(line=>{
  const x=line.split(',').map(v=>v.trim());
  if(x.length!==2||x.some(v=>!/^\d+(?:\.\d{1,3})?$/.test(v)))fail('Use time,buildup with explicit nonnegative decimals.');
  return {time:Number(x[0]),buildup:Number(x[1])};
 });
}
// Explicit hypothetical linear decay. A gap begins at the previous landed
// hit, with optional user-entered grace period; not a game decay-rate table.
export function simulateTimedStatus({status='blood',hits,thresholds,startingBuildup=0,decayPerSecond=0,decayDelay=0,immune=false}={}){
 if(!STATUS_FAMILIES.some(x=>x.id===status)||typeof immune!=='boolean')fail('Select supported status and explicit immunity.');
 if(!Array.isArray(thresholds)||thresholds.length<1||thresholds.length>8)fail('Provide 1–8 explicit thresholds.');
 const limits=thresholds.map(x=>decimal(x,.001,100000,'threshold'));
 if(status!=='blood'&&limits.length!==1)fail('Only Blood Loss supports explicit repeat-proc threshold scenarios.');
 if(limits.some((x,i)=>i&&x<limits[i-1]))fail('Repeat thresholds must be nondecreasing.');
 decimal(startingBuildup,0,100000,'starting buildup');if(startingBuildup>=limits[0])fail('Starting buildup must be below first threshold.');
 decimal(decayPerSecond,0,10000,'decay per second');decimal(decayDelay,0,120,'decay grace period');
 if(!Array.isArray(hits)||hits.length<1||hits.length>200)fail('Provide 1–200 hit rows.');
 let previous=0,meter=startingBuildup,procs=0,firstProcTime=null,completed=false;
 const rows=[];
 for(const [i,h] of hits.entries()){
  if(!h||typeof h!=='object')fail('Malformed hit.');
  const time=decimal(h.time,0,3600,'hit time'),buildup=decimal(h.buildup,0,10000,'hit buildup');
  if(time<previous)fail('Hit times must be nondecreasing.');
  const gap=round(time-previous);previous=time;
  if(completed||immune){rows.push({hit:i+1,time,gap,buildup,decayed:null,before:null,after:null,threshold:null,proc:false,status:immune?'immune':'threshold sequence complete'});continue;}
  const loss=round(Math.min(meter,Math.max(0,gap-decayDelay)*decayPerSecond));
  const before=round(meter-loss),after=round(before+buildup),threshold=limits[procs];
  const triggered=after>=threshold;
  if(triggered){if(firstProcTime===null)firstProcTime=time;procs++;meter=0;completed=procs===limits.length;}else meter=after;
  rows.push({hit:i+1,time,gap,buildup,decayed:loss,before,after,threshold,proc:triggered,status:triggered?'proc; reset to zero':'accumulating'});
 }
 return {rows,procs,firstProcTime,remainingBuildup:immune||completed?null:meter,completed,immune,gameClientVerified:false,
 note:'Hypothetical linear gap decay with user-entered delay, thresholds and landed hit times. Each proc resets meter; no overflow carries. Stops at the last supplied threshold. No actual game decay, buildup correction, proc HP damage, buff activation, status duration or enemy identity inferred.'};
}
