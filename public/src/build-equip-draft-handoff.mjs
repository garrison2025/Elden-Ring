/**
 * Draft-only handoff from equipped Build slots to Equip Load tools.
 *
 * Current Build values may be manually entered, community-sourced, or
 * public-site observed. A valid link NEVER means "verified in the game".
 * URL contains two numeric weights at most, no names or inventory.
 */
export const EQUIP_DRAFT_HANDOFF_SOURCE='build-equipment-draft';
const fail=message=>{throw new RangeError(message)};
function boundedWeight(raw,{positive=false}={}){
 if(typeof raw!=='string'&&typeof raw!=='number')
  fail('Equipment handoff values must be decimal text or numbers.');
 const s=String(raw).trim();
 if(!/^(?:0|[1-9]\d{0,2})(?:\.\d{1,3})?$/.test(s))
  fail('Equipment handoff supports 0–999 and up to 3 decimal places.');
 const n=Number(s);
 if(!Number.isFinite(n)||n>999||n<0||(positive&&n===0))
  fail('Equipment handoff weight is outside the calculator input range.');
 return n;
}
export function createBuildEquipDraftUrl(pageUrl,weight,max=null){
 const w=boundedWeight(weight);
 const hasMax=max!==null&&max!==undefined&&max!=='';
 const m=hasMax?boundedWeight(max,{positive:true}):null;
 const url=new URL('../equip-load-calculator/',pageUrl);
 url.search='';url.hash='draft-build-equipment';
 url.searchParams.set('source',EQUIP_DRAFT_HANDOFF_SOURCE);
 url.searchParams.set('draftWeight',w.toFixed(3));
 if(m!==null)url.searchParams.set('draftMax',m.toFixed(3));
 return url.toString();
}
export function parseBuildEquipDraft(search){
 if(typeof search!=='string'||search.length>150)
  fail('Equipment handoff URL is invalid or oversized.');
 const params=new URLSearchParams(search);
 if(!params.has('source')&&!params.has('draftWeight')&&!params.has('draftMax'))
  return null;
 if(params.get('source')!==EQUIP_DRAFT_HANDOFF_SOURCE)
  fail('This load transfer does not identify an approved Build draft source.');
 const allowed=new Set(['source','draftWeight','draftMax']);
 const names=[...params.keys()];
 if(names.length<2||names.length>3||new Set(names).size!==names.length||
  names.some(x=>!allowed.has(x))||!params.has('draftWeight'))
  fail('Build equipment draft has missing or unexpected URL fields.');
 const weight=boundedWeight(params.get('draftWeight'));
 const max=params.has('draftMax')?boundedWeight(params.get('draftMax'),{positive:true}):null;
 return Object.freeze({
  source:EQUIP_DRAFT_HANDOFF_SOURCE,
  weight,max,gameClientVerified:false,playerConfirmed:false,
  note:'Values are a locally calculated Build equipment draft, not independently verified actual in-game equipped weight. Check every source input and the maximum shown in your game before claiming a current roll tier.'
 });
}
