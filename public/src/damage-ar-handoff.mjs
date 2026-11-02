/** Source AR → Damage URL, with optional transparent, UNAUTHENTICATED
 * display-only provenance. All numerical values still come from explicit
 * player-entered / source-derived AR; context is not proof of correctness.
 */
export const AR_DAMAGE_CHANNELS=Object.freeze(['physical','magic','fire','lightning','holy']);
export const AR_CONTEXT_SOURCE='pinned-community-v117';
const fail=x=>{throw new RangeError(x)};
const validName=s=>typeof s==='string'&&s.length>=1&&s.length<=110&&s.trim()===s&&
 !/[\u0000-\u001f\u007f<>]/.test(s);
const stat=v=>Number.isInteger(v)&&v>=1&&v<=99;
const validContext=c=>c&&typeof c==='object'&&!Array.isArray(c)&&
 c.source===AR_CONTEXT_SOURCE&&validName(c.weapon)&&validName(c.variant)&&
 Number.isInteger(c.upgrade)&&c.upgrade>=0&&c.upgrade<=25&&
 (c.grip==='1h'||c.grip==='2h')&&Array.isArray(c.stats)&&c.stats.length===5&&
 c.stats.every(stat);
const keys=Object.freeze({
 source:'ar_source',weapon:'ar_weapon',variant:'ar_variant',
 upgrade:'ar_upgrade',grip:'ar_grip',stats:'ar_stats'
});
export function appendDamageHandoffContext(url,context){
 if(!validContext(context))fail('Invalid optional AR source context');
 const parsed=new URL(url);
 for(const [property,param] of Object.entries(keys))
  parsed.searchParams.set(param,property==='stats'?context.stats.join(','):String(context[property]));
 return parsed.toString();
}
export function createDamageHandoffUrl(currentUrl,perElement,context=null){
 if(!Array.isArray(perElement)||perElement.length>AR_DAMAGE_CHANNELS.length)
  fail('Invalid AR components for a damage scenario.');
 const components=Object.fromEntries(AR_DAMAGE_CHANNELS.map(key=>[key,0]));
 const seen=new Set();
 for(const part of perElement){
  if(!part||!AR_DAMAGE_CHANNELS.includes(part.element)||
   seen.has(part.element)||!Number.isInteger(part.displayed)||
   part.displayed<0||part.displayed>10000)
   fail('Missing, duplicate or unsupported AR damage component.');
  seen.add(part.element);
  components[part.element]=part.displayed;
 }
 if(!AR_DAMAGE_CHANNELS.some(key=>components[key]>0))
  fail('At least one positive attack component is required.');
 const dest=new URL('../damage-calculator/',currentUrl);
 for(const key of AR_DAMAGE_CHANNELS)
  dest.searchParams.set(key,String(components[key]));
 return context===null?dest.toString():appendDamageHandoffContext(dest.toString(),context);
}
/** Parse optional source display metadata only when all 5 valid AR inputs
 * accompany it. Query strings are editable, so NEVER turn this into a
 * numerical validation badge or game-client certification.
 * Does not consume arbitrary partial/duplicate/unspecified context.
 */
export function parseDamageHandoffContext(search){
 if(typeof search!=='string'||search.length>1800)return null;
 const p=new URLSearchParams(search);
 if(!p.has(keys.source))return null;
 const required=[...AR_DAMAGE_CHANNELS,...Object.values(keys)];
 if(required.some(k=>p.getAll(k).length!==1))return null;
 if(AR_DAMAGE_CHANNELS.some(k=>{
  const v=p.get(k);
  return !/^(?:0|[1-9]\d{0,4})$/.test(v)||Number(v)>10000;
 }))return null;
 const upgrade=p.get(keys.upgrade),stats=p.get(keys.stats);
 const c={
  source:p.get(keys.source),weapon:p.get(keys.weapon),variant:p.get(keys.variant),
  upgrade:/^(?:0|[1-9]\d?)$/.test(upgrade)?Number(upgrade):NaN,
  grip:p.get(keys.grip),
  stats:/^(?:[1-9]|[1-9]\d)(?:,(?:[1-9]|[1-9]\d)){4}$/.test(stats)?
   stats.split(',').map(Number):null
 };
 return validContext(c)?c:null;
}
export function makeReturnToArUrl(currentUrl,context){
 if(!validContext(context))fail('Cannot create a weapon calculator link from invalid context');
 const url=new URL('../weapon-ar-calculator/',currentUrl);
 url.searchParams.set('weapon',context.weapon);
 url.searchParams.set('variant',context.variant);
 url.searchParams.set('upgrade',String(context.upgrade));
 url.searchParams.set('player',context.stats.join(','));
 url.searchParams.set('grip',context.grip);
 return url.toString();
}
