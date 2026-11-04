/**
 * Read-only catalyst requirement screening and Build → catalyst handoff.
 *
 * The 487-item local historical community weapon catalog contains Sacred Seal
 * and Glintstone Staff requirements. These are source-claimed equip gates ONLY:
 * NOT a measured v1.17/1.17.3 game-client gate, catalyst upgrade formula,
 * spell effectiveness, Incant Scaling, spell buff or tier recommendation.
 */
import {makeBuildIncantationBrowseUrl} from './spell-build-handoff.mjs';
import {compareWeaponRequirements} from './requirements.mjs';
import {hasDisputedRequirements} from './community-weapons.mjs';
export const CATALYST_KINDS=Object.freeze(['Sacred Seal','Glintstone Staff']);
export const CATALYST_STAT_LABELS=Object.freeze(['STR','DEX','INT','FAI','ARC']);
const fail=message=>{throw new RangeError(message);};
export function makeBuildCatalystCompareUrl(buildUrl,build){
 const prevalidated=new URL(makeBuildIncantationBrowseUrl(buildUrl,build));
 const destination=new URL('../spell-scaling-calculator/',buildUrl);
 destination.search=prevalidated.search;
 destination.hash='';
 return destination.toString();
}
const validStats=raw=>{
 if(!Array.isArray(raw)||raw.length!==5||
  raw.some(v=>!Number.isInteger(v)||v<1||v>99))
  fail('Enter all five actual character stats STR, DEX, INT, FAI and ARC (1–99).');
 return [...raw];
};
export function screenHistoricalCatalysts(catalog,{
 stats5,allowSote=false,family='all',onlyEligible=false
}={}){
 if(!catalog||!Array.isArray(catalog.weapons)||catalog.meta?.count!==catalog.weapons.length||
    catalog.weapons.length!==487)
  fail('Expected the validated 487-entry local historical weapon catalog.');
 if(typeof allowSote!=='boolean'||typeof onlyEligible!=='boolean'||
   !['all',...CATALYST_KINDS].includes(family))
  fail('Unsupported catalyst filter or content switch.');
 const actual=validStats(stats5);
 const records=catalog.weapons.filter(w=>CATALYST_KINDS.includes(w.category));
 if(records.length!==32||records.filter(w=>w.category==='Sacred Seal').length!==12||
    records.filter(w=>w.category==='Glintstone Staff').length!==20)
  fail('Historical 12-Seal / 20-Staff source membership unexpectedly changed.');
 const rows=records.map(w=>{
  const locked=w.expansion==='Shadow of the Erdtree'&&!allowSote;
  const disputed=hasDisputedRequirements(w);
  const known=Array.isArray(w.requirements)&&w.requirements.length===5&&!disputed;
  const comparison=known?compareWeaponRequirements(actual,w.requirements,{applyTwoHandBonus:false}):null;
  // This is an equipment eligibility *preview* only. User gameplay facts
  // may differ; NEVER label source matches as game-client certified.
  const missing=comparison?.oneHanded.rows.filter(x=>x.missing>0)
   .map(x=>Object.freeze({attribute:x.key.toUpperCase(),points:x.missing}))??null;
  const status=locked?'DLC_LOCKED':!known?'REQUIREMENTS_UNKNOWN':
   missing.length?'BELOW_REQUIREMENTS':'SOURCE_REQUIREMENTS_MET';
  return Object.freeze({
   id:w.id,name:w.name,family:w.category,
   requirements:known?Object.freeze([...w.requirements]):null,
   reportedRequirements:Array.isArray(w.requirements)?Object.freeze([...w.requirements]):null,
   missing:missing?Object.freeze(missing):null,status,
   expansion:w.expansion??'Base game',weight:Number.isFinite(w.weight)?w.weight:null,
   sourceTier:w.dataCoverage??'base-community',
   sourceUrl:w.checkedWith??w.sourceUrl??catalog.meta.source,
   gameClientVerified:false,
   note:status==='DLC_LOCKED'?'Enable the Shadow of the Erdtree content switch to consider this source item.':
    status==='REQUIREMENTS_UNKNOWN'?'Missing or disputed source requirements; no equipment-feasibility claim.':
    status==='BELOW_REQUIREMENTS'?'Source-listed equipment requirement shortfall; cannot treat as equippable for this attribute vector.':
    'Reported item requirements met in the historical catalog ONLY; no current-client, upgrade, spell or scaling outcome is proven.'
  });
 });
 const visible=rows.filter(w=>(family==='all'||w.family===family)&&
  (!onlyEligible||w.status==='SOURCE_REQUIREMENTS_MET'));
 return Object.freeze({stats5:Object.freeze(actual),rows:Object.freeze(visible),
  totalCatalysts:records.length,available:rows.filter(x=>x.status==='SOURCE_REQUIREMENTS_MET').length,
  countedSeals:12,countedStaffs:20,
  note:'Requirements are historical source claims, NOT current-game verification. 1H-only attribute checks: no 1.5× Strength two-hand shortcut. Manual Incant Scaling must come from an in-game reading; staffs are displayed for requirement research only.'});
}
