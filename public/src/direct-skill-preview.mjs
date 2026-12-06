import {calculateManualDamage} from './damage-reference-model.mjs';
import {buildRepeatingThrustMove} from './damage-sourced-status-presets.mjs';
// Individually sourced numeric facts (not game client goldens). Direct
// weapon-contact attacks only, sufficient FP, weapon requirements met.
const rows=[
 {id:'sword-dance-light',name:'Sword Dance · light / twinblade',mv:[120,120,150],status:[.75,1,1],fp:[6,6],groups:[2,3],physical:'primary',source:'Sword_Dance'},
 {id:'sword-dance-great',name:'Sword Dance · great weapon',mv:[130,130,150],status:[.75,1,1],fp:[6,6],groups:[2,3],physical:'primary',source:'Sword_Dance'},
 {id:'sword-dance-pole',name:'Sword Dance · polearm',mv:[120,120,155],status:[.75,1,1],fp:[6,6],groups:[2,3],physical:'primary',source:'Sword_Dance'},
 {id:'impaling-thrust',name:'Impaling Thrust',mv:[187],status:null,fp:[9],groups:[1],physical:'pierce',source:'Impaling_Thrust'},
 {id:'piercing-fang',name:'Piercing Fang',mv:[212],status:null,fp:[16],groups:[1],physical:'pierce',source:'Piercing_Fang'},
 ...['standard','dagger'].map(group=>{const p=buildRepeatingThrustMove({weaponGroup:group,baseStatusBuildup:100});return {id:'repeating-'+group,name:p.label,mv:p.hitMotionValues,status:p.hitBuildups.map(x=>x/100),fp:[7],groups:[4],physical:'pierce',source:'Repeating_Thrust'};})
];
export const DIRECT_SKILL_PATTERNS=Object.freeze(rows.map(r=>Object.freeze({...r,mv:Object.freeze(r.mv),status:r.status?Object.freeze(r.status):null,fp:Object.freeze(r.fp),groups:Object.freeze(r.groups)})));
const fail=m=>{throw new RangeError(m)};
const decimal=(n,lo,hi,label)=>{if(typeof n!=='number'||!Number.isFinite(n)||n<lo||n>hi||Math.abs(n*1000-Math.round(n*1000))>1e-7)fail('Invalid '+label);return n;};
const round=n=>Math.round(n*1e6)/1e6;
export function previewDirectSkill(base,{id,inputs=1,landed,baseBuildup=0,elapsedSeconds=null,confirmed=false}={}){
 const r=DIRECT_SKILL_PATTERNS.find(x=>x.id===id);
 if(!r||confirmed!==true)fail('Confirm exact skill variant, sufficient FP and weapon eligibility.');
 if(!Number.isInteger(inputs)||inputs<1||inputs>r.groups.length)fail('Invalid skill input count.');
 const count=r.groups[inputs-1],cost=r.fp.slice(0,inputs).reduce((a,b)=>a+b,0);
 if(!Array.isArray(landed)||landed.length!==count||landed.some(v=>typeof v!=='boolean'))fail('Mark every hit as landed or missed.');
 decimal(baseBuildup,0,10000,'effective base buildup');
 if(elapsedSeconds!==null)decimal(elapsedSeconds,.001,3600,'measured elapsed seconds');
 const physicalType=r.physical==='primary'?base.physicalType:r.physical;
 const resultRows=r.mv.slice(0,count).map((mv,i)=>{
  const damage=landed[i]?calculateManualDamage({...base,physicalType,motionValue:mv,attacksPerSecond:1}).damagePerHit:0;
  return {hit:i+1,mv,landed:landed[i],damage,buildup:r.status?round(landed[i]?baseBuildup*r.status[i]:0):null};
 });
 const damage=round(resultRows.reduce((s,v)=>s+v.damage,0));
 return {name:r.name,physicalType,rows:resultRows,damage,fp:cost,damagePerFp:round(damage/cost),
 buildup:r.status?round(resultRows.reduce((s,v)=>s+v.buildup,0)):null,dps:elapsedSeconds===null?null:round(damage/elapsedSeconds),
 source:'https://eldenring.wiki.gg/wiki/'+r.source,gameClientVerified:false,
 note:'Direct contact, unguarded PvE target, user-confirmed compatibility and full FP. Separate defense per landed hit; no guard penetration, counter bonus, PvP, skill buff, stance, projectile, or game rounding inferred. Timing only when entered; unavailable status multiplier stays unknown.'};
}
