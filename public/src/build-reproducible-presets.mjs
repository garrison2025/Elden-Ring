import {CLASSES,buildLevel,validateStats} from './core.mjs';
import {emptyBuildLoadout} from './build-loadout.mjs';
import {BUILD_PORTABLE_KIND,BUILD_PORTABLE_SCOPE} from './build-portable-json.mjs';
import {BUILD_BUNDLE_KIND,BUILD_BUNDLE_SCOPE,validateCombinedBuildBundle} from './build-combined-bundle.mjs';
import {TARNISHED_V117_ARMOR_FOUR} from './tarnished-v117-armor-direct.mjs';
import {weaponWieldShortfall} from './community-weapons.mjs';
const presets=[
 {id:'strength-125',title:'Strength · RL125',level:125,stats:[55,15,29,55,20,10,10,10],weapons:['Greatsword','Buckler'],talismans:['Starscourge Heirloom',"Great-Jar's Arsenal",'Crimson Amber Medallion +2','Viridian Amber Medallion +2'],spells:[]},
 {id:'dexterity-150',title:'Dexterity · RL150',level:150,stats:[60,15,30,20,74,10,10,10],weapons:['Uchigatana','Longsword'],talismans:['Prosthesis-Wearer Heirloom',"Erdtree's Favor +2",'Crimson Amber Medallion +2','Viridian Amber Medallion +2'],spells:[]},
 {id:'intelligence-150',title:'Intelligence · RL150',level:150,stats:[60,35,25,12,12,65,10,10],weapons:["Astrologer's Staff",'Longsword'],talismans:['Stargazer Heirloom',"Erdtree's Favor +2",'Crimson Amber Medallion +2','Viridian Amber Medallion +2'],spells:['Glintstone Pebble','Comet','Night Comet']},
 {id:'faith-150',title:'Faith · RL150',level:150,stats:[60,30,25,16,16,10,62,10],weapons:['Finger Seal','Longsword'],talismans:['Two Fingers Heirloom',"Erdtree's Favor +2",'Crimson Amber Medallion +2','Viridian Amber Medallion +2'],spells:['Golden Vow','Flame, Grant Me Strength']},
 {id:'arcane-150',title:'Arcane · RL150',level:150,stats:[60,20,30,20,30,10,10,49],weapons:['Rivers Of Blood','Uchigatana'],talismans:['Prosthesis-Wearer Heirloom',"Erdtree's Favor +2",'Crimson Amber Medallion +2','Viridian Amber Medallion +2'],spells:[]},
 {id:'strength-faith-200',title:'Strength / Faith · RL200',level:200,stats:[60,30,40,60,40,10,29,10],weapons:['Blasphemous Blade','Finger Seal'],talismans:['Starscourge Heirloom',"Great-Jar's Arsenal",'Crimson Amber Medallion +2','Two Fingers Heirloom'],spells:['Golden Vow','Flame, Grant Me Strength']}
];
export const REPRODUCIBLE_BUILD_PRESETS=Object.freeze(presets.map(x=>Object.freeze({...x,stats:Object.freeze(x.stats),weapons:Object.freeze(x.weapons),talismans:Object.freeze(x.talismans),spells:Object.freeze(x.spells)})));
export function createReproducibleBuildPreset(id,weapons){
 const row=REPRODUCIBLE_BUILD_PRESETS.find(x=>x.id===id);
 if(!row||!Array.isArray(weapons))throw new RangeError('Choose an available preset and wait for the local catalog.');
 const cls=CLASSES.find(x=>x.name==='Wretch'),stats=validateStats([...row.stats],cls);
 if(buildLevel(cls,stats)!==row.level)throw Error('Preset level does not match exact allocation.');
 const gear=emptyBuildLoadout();
 const selected=row.weapons.map(name=>{
  const match=weapons.filter(w=>w.name===name&&w.expansion!=='Shadow of the Erdtree'&&w.expansion!=='Tarnished Pack');
  if(match.length!==1)throw Error('Preset weapon identity unresolved: '+name);
  const req=weaponWieldShortfall(match[0],stats.slice(3));
  if(!req.known||req.oneHandPoints!==0)throw Error('Preset weapon requirements not met: '+name);
  return match[0];
 });
 selected.forEach((w,i)=>gear.weaponSlots[i===0?0:3].id=w.id);
 gear.armorSlots=TARNISHED_V117_ARMOR_FOUR.map(a=>({name:a.name,weight:String(a.weight),weightSource:'site-observed'}));
 row.talismans.forEach((name,i)=>gear.talismans[i]=name);
 row.spells.forEach((name,i)=>gear.spells[i]=name);
 // The actual maximum load (including all active effects and exact rounding)
 // is deliberately left for player confirmation. All unused slots are explicit.
 return validateCombinedBuildBundle({schemaVersion:1,kind:BUILD_BUNDLE_KIND,scope:BUILD_BUNDLE_SCOPE,
 character:{schemaVersion:1,kind:BUILD_PORTABLE_KIND,scope:BUILD_PORTABLE_SCOPE,origin:'Wretch',stats,weaponId:selected[0].id,
 ownsTarnishedPack:false,ownsSote:false,targetLevel:row.level},equipment:gear},weapons);
}
