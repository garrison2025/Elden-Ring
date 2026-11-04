/** Historical pinned community lists, loaded ONLY following explicit user click.
 * No imported image, lore, executable third-party code or license assertions.
 */
export const COMMUNITY_ROSTER_SHA='3d9cefcfcda7066796b9553825449039c2073926';
export const COMMUNITY_ROSTER_COUNTS=Object.freeze({sorceries:71,incantations:98,talismans:87});
export const CURRENT_FP_DISAGREEMENTS=Object.freeze({
 'Black Flame':Object.freeze({old:15,public1173:18}),
 "Ranni's Dark Moon":Object.freeze({old:62,public1173:57})
});
const fail=s=>{throw new RangeError(s)};
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const label=x=>typeof x==='string'&&x.trim().length>0&&x.length<=250?x.trim():null;
const integer=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
function spellRequirements(list){
 if(!Array.isArray(list))return null;
 const mapped={};
 for(const row of list){
  if(!obj(row)||!['Intelligence','Faith','Arcane'].includes(row.name)||
    Object.hasOwn(mapped,row.name)||!integer(row.amount,0,99))return null;
  mapped[row.name]=row.amount;
 }
 if(!['Intelligence','Faith','Arcane'].every(key=>Object.hasOwn(mapped,key)))return null;
 return Object.freeze({int:mapped.Intelligence,fai:mapped.Faith,arc:mapped.Arcane});
}
export function inspectCommunityRoster(category,text){
 const expected=COMMUNITY_ROSTER_COUNTS[category];
 if(!expected)fail('Unsupported community roster category');
 if(typeof text!=='string'||!text||text.length>650000)
  fail('Community source exceeds local size limit');
 let raw;try{raw=JSON.parse(text)}catch{fail('Malformed community JSON')}
 if(!Array.isArray(raw)||raw.length!==expected)
  fail('Community source count changed: '+category);
 const ids=new Set(),records=[];
 for(const row of raw){
  if(!obj(row)||!label(row.id)||!label(row.name)||ids.has(row.id))
   fail('Missing or duplicate community name/ID');
  ids.add(row.id);
  const name=label(row.name);
  if(category==='talismans'){
   records.push(Object.freeze({id:row.id,name,effect:label(row.effect),
    dataTier:'PINNED_COMMUNITY_REFERENCE_ONLY'}));
  }else{
   const fp=integer(row.cost,0,999)?row.cost:null;
   const info=CURRENT_FP_DISAGREEMENTS[name];
   records.push(Object.freeze({id:row.id,name,kind:category,fp,
    slots:integer(row.slots,1,12)?row.slots:null,
    requirements:spellRequirements(row.requires),
    currentReferenceFpConflict:info&&fp===info.old?
     Object.freeze({communityFp:fp,public1173Fp:info.public1173}):null,
    dataTier:'PINNED_COMMUNITY_REFERENCE_ONLY'}));
  }
 }
 return Object.freeze({category,count:records.length,records:Object.freeze(records),
  currentGameClientVerified:false,currentRegulationVerified:false,
  fullCurrentGameCatalog:false,rightsVerified:false});
}
export async function loadCommunityRoster(category,fetcher=fetch){
 if(!Object.hasOwn(COMMUNITY_ROSTER_COUNTS,category)||typeof fetcher!=='function')
  fail('Unsupported category or missing fetch implementation');
 const url='https://raw.githubusercontent.com/deliton/eldenring-api/'+
  COMMUNITY_ROSTER_SHA+'/api/public/data/'+category+'.json';
 const res=await fetcher(url,{method:'GET',mode:'cors',credentials:'omit',redirect:'error',
  cache:'no-store',referrerPolicy:'no-referrer'});
 if(!res?.ok)fail('Community roster HTTP '+(res?.status??'unknown'));
 if(Number(res.headers?.get?.('content-length')||0)>650000)fail('Community source too large');
 return inspectCommunityRoster(category,await res.text());
}
