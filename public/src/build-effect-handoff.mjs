import {makeQuickArCalculatorUrl} from './ar-workbench-navigation.mjs';
const valid=a=>Array.isArray(a)&&a.length===5&&a.every(n=>Number.isInteger(n)&&n>=1&&n<=99);
// Attribute scenarios travel in the browser URL fragment, not the request URL.
// A fragment is user-editable: it is never accepted as validation evidence.
export function parseKnownEffectAttributes(hash){
 if(typeof hash!=='string'||hash.length>100)return null;
 const match=hash.match(/^#known-effect-attributes=((?:[1-9]|[1-9][0-9])(?:,(?:[1-9]|[1-9][0-9])){4})$/);
 return match?match[1].split(',').map(Number):null;
}
export function buildKnownEffectLinks(effects,weaponNames=[]){
 if(!effects||!Array.isArray(effects.scenario)||effects.scenario.length!==8||
  !Array.isArray(effects.bonuses)||effects.bonuses.length!==8||
  !effects.bonuses.slice(3).some(n=>n>0)||
  ['incompatible','cap-unresolved'].includes(effects.status))return null;
 const attrs=effects.scenario.slice(3);
 if(!valid(attrs))return null;
 const hash='#known-effect-attributes='+attrs.join(',');
 const names=[...new Set(weaponNames)].filter(n=>typeof n==='string'&&n.trim()&&n.length<=100&&!/[<>\u0000-\u001f\u007f]/.test(n)).slice(0,6);
 return {attrs,spellUrl:'../spell-calculator/'+hash,
  weapons:names.map(name=>({name,href:makeQuickArCalculatorUrl(name)+hash})),
  note:'Initial what-if attributes only. Unknown effects, stacking, weapon passives, activation and damage multipliers are not transferred. Confirm values and load a source yourself; this link is not proof of game accuracy.'};
}
