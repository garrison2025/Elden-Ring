import {makeQuickArCalculatorUrl} from './ar-workbench-navigation.mjs';
const fail=m=>{throw new RangeError(m)};
export function normalizeWeaponSettings(raw,id){
 if(raw===undefined)return undefined;
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).some(k=>!['variant','upgrade','twoHanded'].includes(k)))fail('Invalid weapon settings.');
 const {variant='',upgrade=null,twoHanded=false}=raw;
 if(typeof variant!=='string'||variant.length>110||/[<>\u0000-\u001f\u007f]/.test(variant)||typeof twoHanded!=='boolean'||upgrade!==null&&(!Number.isInteger(upgrade)||upgrade<0||upgrade>25))fail('Choose a short exact source variant, whole upgrade 0–25, and grip.');
 const v=variant.trim();
 if(!v&&upgrade===null&&!twoHanded)return undefined;
 if(!id)fail('Choose a weapon before recording its settings.');
 return {variant:v,upgrade,twoHanded};
}
export function makeBuildWeaponSettingsUrl(name,stats,settings){
 const s=normalizeWeaponSettings(settings,name);
 const url=makeQuickArCalculatorUrl(name,stats,s?.upgrade??null);
 if(!s)return url;
 const u=new URL(url,'https://local.invalid/build-planner/');
 if(s.variant)u.searchParams.set('variant',s.variant);
 u.searchParams.set('grip',s.twoHanded?'2h':'1h');
 u.searchParams.set('draft','1');
 return '../weapon-ar-calculator/'+u.search;
}
