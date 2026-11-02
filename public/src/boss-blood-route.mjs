/**
 * Exact-id Boss route handoff. Passes a CHOICE of already cited NG-solo
 * community encounter, never effective status buildup or enemy defense.
 * URL query metadata is untrusted; no automatic evidence certification.
 */
import {BOSS_BLEED_REFERENCES} from './damage-boss-bleed-references.mjs';
export const BOSS_BLOOD_ROUTE_PARAM='boss_ngsolo';
const allowed=new Set(BOSS_BLEED_REFERENCES.map(x=>x.id));
const fail=message=>{throw new RangeError(message)};
export function makeBossBloodRouteUrl(existingDamageUrl,bossId){
 if(typeof existingDamageUrl!=='string'||!allowed.has(bossId))
  fail('Choose one of the documented NG-solo boss encounters.');
 let url;
 try{url=new URL(existingDamageUrl);}catch{fail('A valid absolute Damage page URL is required.');}
 if(!url.pathname.endsWith('/damage-calculator/')||
  !['http:','https:'].includes(url.protocol))
  fail('The source link must point to the Damage Calculator.');
 url.searchParams.set(BOSS_BLOOD_ROUTE_PARAM,bossId);
 url.hash='damage-boss-status-reference';
 return url.toString();
}
/** This is selection intent only, NOT an applied resistance threshold. */
export function readBossBloodRoute(search){
 if(typeof search!=='string'||search.length>1800)return null;
 const params=new URLSearchParams(search);
 const ids=params.getAll(BOSS_BLOOD_ROUTE_PARAM);
 if(ids.length!==1||!allowed.has(ids[0]))return null;
 return ids[0];
}
