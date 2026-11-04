/**
 * Character → historical spell roster handoff.
 * Only original player attributes cross pages. No spell is auto-equipped, no
 * 1.17.3 FP/scaling is inferred, and external catalogs remain click-to-load.
 */
import {CLASSES,validateStats,buildLevel} from './core.mjs';
const fail=message=>{throw new RangeError(message);};
const originAndStats=(origin,raw,ownsTarnishedPack)=>{
 const cls=CLASSES.find(c=>c.name===origin);
 if(!cls||cls.dlc&&!ownsTarnishedPack)fail('Unknown or unavailable starting class');
 if(!Array.isArray(raw)||raw.length!==8||
  raw.some(n=>!Number.isInteger(n)||n<1||n>99))fail('Eight integer attributes from 1 to 99 required');
 const stats=validateStats([...raw],cls);
 const level=buildLevel(cls,stats);
 if(level>713)fail('Build level exceeds 713');
 return {origin:cls.name,stats,level};
};
export function makeBuildIncantationBrowseUrl(baseUrl,{origin,stats,ownsTarnishedPack=false,ownsSote=false}={}){
 if(typeof ownsTarnishedPack!=='boolean'||typeof ownsSote!=='boolean')
  fail('Explicit content flags required');
 const safe=originAndStats(origin,stats,ownsTarnishedPack);
 const url=new URL('../spells/',baseUrl);
 url.search='';url.hash='';
 url.searchParams.set('origin',safe.origin);
 url.searchParams.set('stats',safe.stats.join(','));
 if(ownsTarnishedPack)url.searchParams.set('tarnished','1');
 if(ownsSote)url.searchParams.set('sote','1');
 return url.toString();
}
export function parseBuildIncantationContext(search){
 if(typeof search!=='string'||search.length>230)
  return Object.freeze({status:'invalid',reason:'Oversized character link'});
 const p=new URLSearchParams(search);
 if(!p.has('origin')&&!p.has('stats'))return Object.freeze({status:'absent'});
 try{
  const keys=[...p.keys()];
  if(keys.length<2||keys.length>4||new Set(keys).size!==keys.length||
   keys.some(k=>!['origin','stats','tarnished','sote'].includes(k)))
   fail('Unexpected or duplicate character link fields');
  if(!p.has('origin')||!p.has('stats')||
   (p.has('tarnished')&&p.get('tarnished')!=='1')||
   (p.has('sote')&&p.get('sote')!=='1'))fail('Invalid character link settings');
  const parts=p.get('stats').split(',');
  if(parts.length!==8||parts.some(s=>!/^(?:[1-9]|[1-9][0-9])$/.test(s)))
   fail('Eight whole-number character attributes required');
  const ownsTarnishedPack=p.has('tarnished'),ownsSote=p.has('sote');
  const safe=originAndStats(p.get('origin'),parts.map(Number),ownsTarnishedPack);
  return Object.freeze({status:'valid',...safe,
   stats:Object.freeze(safe.stats),ownsTarnishedPack,ownsSote});
 }catch(error){
  return Object.freeze({status:'invalid',reason:String(error?.message??error).slice(0,130)});
 }
}
export function makeReturnToBuildUrl(baseUrl,context){
 if(context?.status!=='valid')fail('Cannot return an invalid Build context');
 const url=new URL('../build-planner/',baseUrl);
 url.search='';url.hash='';
 url.searchParams.set('origin',context.origin);
 url.searchParams.set('stats',context.stats.join(','));
 if(context.ownsTarnishedPack)url.searchParams.set('tarnished','1');
 if(context.ownsSote)url.searchParams.set('sote','1');
 return url.toString();
}
/** Filtering historical references is NOT present-game verification. */
export function filterHistoricalSpellRecords(rows,{
 query='',kind='',maxFp=null,maxSlots=null,minFaith=null,
 castableOnly=false,stats=null,knownFpOnly=false,conflictsOnly=false
}={}){
 if(!Array.isArray(rows)||!['','sorceries','incantations'].includes(kind))
  fail('Invalid source rows or family');
 if([maxFp,maxSlots,minFaith].some(v=>v!==null&&!Number.isInteger(v))||
  maxFp!==null&&(maxFp<0||maxFp>999)||
  maxSlots!==null&&(maxSlots<1||maxSlots>12)||
  minFaith!==null&&(minFaith<0||minFaith>99))
  fail('Invalid numeric filters');
 if(castableOnly&&(!Array.isArray(stats)||stats.length!==3||
  stats.some(v=>!Number.isInteger(v)||v<1||v>99)))
  fail('Valid INT, FAI and ARC are required to check spell requirements');
 const term=String(query).trim().toLowerCase();
 return rows.filter(x=>
  (!term||x.name.toLowerCase().includes(term))&&
  (!kind||x.kind===kind)&&
  (maxFp===null||(x.fp!==null&&x.fp<=maxFp))&&
  (maxSlots===null||(x.slots!==null&&x.slots<=maxSlots))&&
  (minFaith===null||(x.requirements!==null&&x.requirements.fai>=minFaith))&&
  (!knownFpOnly||x.fp!==null)&&
  (!conflictsOnly||x.currentReferenceFpConflict!==null)&&
  (!castableOnly||(x.requirements!==null&&stats[0]>=x.requirements.int&&
   stats[1]>=x.requirements.fai&&stats[2]>=x.requirements.arc))
 );
}
