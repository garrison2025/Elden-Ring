import {ENEMY_TYPES,calculateManualDamage} from './damage-reference-model.mjs';
const fail=m=>{throw new RangeError(m)};
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const text=(s,label,max)=>{if(typeof s!=='string'||!s.trim()||s.length>max||/[\u0000-\u001f\u007f]/.test(s))fail('Invalid '+label);return s.trim();};
const decimal=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max&&Math.abs(n*1000-Math.round(n*1000))<1e-7;
export function validateEnemyProfiles(root){
 if(!plain(root)||root.schemaVersion!==1||!Array.isArray(root.profiles)||root.profiles.length<1||root.profiles.length>200)
  fail('Expected schemaVersion 1 and 1–200 enemy profiles.');
 const ids=new Set();
 return root.profiles.map(p=>{
  if(!plain(p)||!plain(p.enemy)||Object.keys(p.enemy).length!==ENEMY_TYPES.length)fail('Every enemy needs eight explicit defense/negation channels.');
  const id=text(p.id,'profile ID',80);
  if(ids.has(id))fail('Duplicate profile ID');ids.add(id);
  const enemy={};
  for(const key of ENEMY_TYPES){
   const v=p.enemy[key];
   if(!plain(v)||!decimal(v.defense,0,100000)||!decimal(v.negation,-100,100))
    fail('Missing or invalid '+key+' defense/negation for '+id);
   enemy[key]={defense:v.defense,negation:v.negation};
  }
  return {id,name:text(p.name,'enemy name',100),phase:text(p.phase,'encounter phase',80),
   journey:text(p.journey,'journey',40),source:text(p.source,'source reference',300),
   enemy,gameClientVerified:false};
 });
}
export function parseEnemyProfiles(raw){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>500000)fail('Profile JSON exceeds 500 kB.');
 let data;try{data=JSON.parse(raw);}catch{fail('Profile file is not valid JSON.');}
 if(plain(data)&&Array.isArray(data.bosses)&&plain(data.meta)){
  // Format compatibility only: the supplied file is not authenticated.
  // The source format explicitly defines one physical defense for all four
  // physical styles. Status, tempo, HP and other fields are not imported.
  if(data.meta.cycle!=='New Game (journey 1)'||data.meta.bossCount!==data.bosses.length||data.bosses.length<1||data.bosses.length>200)
   fail('Expected an NG community boss file with matching encounter count.');
  const profiles=data.bosses.map(b=>{
   if(!plain(b)||!plain(b.defense)||!plain(b.negation))fail('Boss row lacks defense or negation.');
   const phaseMatch=typeof b.name==='string'?b.name.match(/\((Phases? [^)]+)\)/i):null;
   const enemy=Object.fromEntries(ENEMY_TYPES.map(k=>{
    const physical=['physical','strike','slash','pierce'].includes(k);
    return [k,{defense:b.defense[physical?'physical':k],negation:b.negation[k==='physical'?'standard':k]}];
   }));
   return {id:b.id,name:b.label,phase:phaseMatch?phaseMatch[1]:'Not separately specified',journey:'NG',
    source:'User-imported community format; reported reference: '+text(b.wiki,'reported reference',180)+'; patch unverified',enemy};
  });
  return validateEnemyProfiles({schemaVersion:1,profiles});
 }
 return validateEnemyProfiles(data);
}
/** Equal nominal 100% motion AR, one channel at a time. Compares defenses
 * AND negation using the existing manual formula; never infers weapon DPS. */
export function analyzeEnemyWeakness(profile,attackRating=500){
 const p=validateEnemyProfiles({schemaVersion:1,profiles:[profile]})[0];
 if(!decimal(attackRating,1,10000))fail('Enter a positive comparison AR, up to 10000.');
 const rows=ENEMY_TYPES.map(key=>{
  const physical=['physical','strike','slash','pierce'].includes(key);
  const attack={physical:0,magic:0,fire:0,lightning:0,holy:0};
  attack[physical?'physical':key]=attackRating;
  const result=calculateManualDamage({attack,physicalType:physical?key:'physical',enemy:p.enemy});
  return {channel:key,defense:p.enemy[key].defense,negation:p.enemy[key].negation,modeledHit:result.damagePerHit};
 }).sort((a,b)=>b.modeledHit-a.modeledHit||ENEMY_TYPES.indexOf(a.channel)-ENEMY_TYPES.indexOf(b.channel));
 return {rows,attackRating,gameClientVerified:false,note:'Equal single-channel AR comparison only, 100 motion value, no buffs. Profile is user-supplied and not authenticated; attack speed, actual moves and status effects are excluded.'};
}
