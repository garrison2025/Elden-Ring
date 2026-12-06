const fail=m=>{throw new RangeError(m)};
const number=(v,min,max,integer=false)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max&&(integer?Number.isInteger(v):Math.abs(v*1000-Math.round(v*1000))<1e-7);
export function parseMoveProfile(raw){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>64000)fail('Move JSON must be at most 64 kB.');
 let data;try{data=JSON.parse(raw)}catch{fail('Invalid JSON.');}
 if(!data||data.schemaVersion!==1||typeof data.source!=='string'||!data.source.trim()||data.source.length>300||!Array.isArray(data.moves)||data.moves.length<1||data.moves.length>8||!number(data.fps,1,240,true))fail('Expected schemaVersion 1, source, fps and 1–8 moves.');
 const moves=data.moves.map(m=>{
  if(!m||typeof m.label!=='string'||!m.label.trim()||m.label.length>100||!number(m.frames,1,10000,true)||!Array.isArray(m.hitMotionValues)||m.hitMotionValues.length<1||m.hitMotionValues.length>100||m.hitMotionValues.some(v=>!number(v,0,500)))fail('Invalid label, measured frames or per-hit motion values.');
  const status=m.hitBuildups;
  if(status!==undefined&&(!Array.isArray(status)||status.length!==m.hitMotionValues.length||status.some(v=>!number(v,0,10000))))fail('Status buildup must be explicitly given for each hit or omitted.');
  return {label:m.label,frames:m.frames,hitMotionValues:[...m.hitMotionValues],...(status===undefined?{}:{hitBuildups:[...status]})};
 });
 return {schemaVersion:1,source:data.source.trim(),fps:data.fps,moves,gameClientVerified:false};
}
