import {inspectPinnedV117Catalyst} from './v117-catalyst-scaling.mjs';
import {defenseMultiplier} from './damage-reference-model.mjs';
// Individually attributed community observations, not current-game goldens.
// For spells with secondary effects, only the stated hit is included.
export const INCANTATIONS=Object.freeze([
 {name:'Catch Flame',type:'fire',fp:10,req:[0,8,0],normal:225,source:'Catch_Flame'},
 {name:'Flame Sling',type:'fire',fp:11,req:[0,10,0],normal:202,charged:255,source:'Flame_Sling'},
 {name:'Lightning Spear',type:'lightning',fp:18,req:[0,17,0],normal:234,charged:293,source:'Lightning_Spear'},
 {name:'Stone of Gurranq',type:'physical',fp:15,req:[0,13,0],normal:245,source:'Stone_of_Gurranq'},
 {name:'Discus of Light',type:'holy',fp:3,req:[13,13,0],normal:150,source:'Discus_of_Light',note:'One passage only; return hit excluded.'},
 {name:'Fire Serpent',type:'fire',fp:11,req:[0,16,0],normal:168,charged:210,source:'Fire_Serpent',dlc:true}
].map(x=>Object.freeze({...x,req:Object.freeze(x.req)})));
const fail=m=>{throw new RangeError(m)};
const num=(n,min,max,label)=>{if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max)fail('Invalid '+label);return n;};
export function calculateIncantationPreview(root,{seal,stats5,reinforcement,spell,charged=false,defense=0,negation=0,fpBudget=150,allowDlc=false}={}){
 const s=INCANTATIONS.find(x=>x.name===spell);
 if(!s||typeof charged!=='boolean'||typeof allowDlc!=='boolean')fail('Choose a supported incantation.');
 if(s.dlc&&!allowDlc)fail('Explicitly enable DLC spell access.');
 const coeff=charged?s.charged:s.normal;
 if(!Number.isFinite(coeff))fail('No sourced charged coefficient.');
 if(!Array.isArray(stats5)||stats5.length!==5||stats5.some(x=>!Number.isInteger(x)||x<1||x>99))fail('Five whole attributes 1–99 required.');
 if(s.req.some((n,i)=>stats5[i+2]<n))fail('Spell requirements unmet.');
 num(defense,0,100000,'defense');num(negation,-100,100,'negation');
 if(!Number.isInteger(fpBudget)||fpBudget<0||fpBudget>10000)fail('Invalid FP budget.');
 const c=inspectPinnedV117Catalyst(root,{name:seal,family:'Sacred Seal',stats5,reinforcement});
 if(c.scaling===null)fail('Catalyst requirements unmet.');
 const raw=c.scaling*coeff/100;
 const damage=Math.round(raw*defenseMultiplier(raw,defense)*(1-negation/100));
 const casts=Math.floor(fpBudget/s.fp);
 return {spell,charged,type:s.type,coefficient:coeff,scaling:c.scaling,damage,fp:s.fp,damagePerFp:damage/s.fp,casts,totalDamage:casts*damage,source:'https://eldenring.wiki.gg/wiki/'+s.source,gameClientVerified:false,note:s.note??'Primary hit only; passive boosts, extra hits, status, buffs and game rounding not verified.'};
}
