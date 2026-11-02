/**
 * Twice-observed actual PUBLIC Tarnished.dev v1.17 rendered result rows.
 * Reference RESULT LOOKUPS only. This is NOT an independent DPS or spell formula.
 * Same-input runs: https://github.com/garrison2025/Elden-Ring/actions/runs/41297001066\n * 17-point overlap-verified direct Chromium sweep: https://github.com/garrison2025/Elden-Ring/actions/runs/41362826940
 * Strictly limit to exactly tested scenarios; never interpolate or extrapolate.
 */
export const V117_UCHIGATANA_DAMAGE_ROWS=Object.freeze([
 Object.freeze({str:15,dex:20,ar:376,poise:5,dpsSingle:464,dpsPaired:547}),
 Object.freeze({str:20,dex:20,ar:388,poise:5,dpsSingle:483,dpsPaired:570}),
 Object.freeze({str:15,dex:25,ar:392,poise:5,dpsSingle:489,dpsPaired:577})
]);
export const V117_PEBBLE_STAFF_ROWS=Object.freeze([
 Object.freeze({int:20,magic:219,bullets:1,fp:7,intRequirement:10}),
 Object.freeze({int:25,magic:242,bullets:1,fp:7,intRequirement:10}),
 Object.freeze({int:30,magic:267,bullets:1,fp:7,intRequirement:10}),
 Object.freeze({int:35,magic:290,bullets:1,fp:7,intRequirement:10}),
 Object.freeze({int:40,magic:315,bullets:1,fp:7,intRequirement:10}),
 Object.freeze({int:45,magic:338,bullets:1,fp:7,intRequirement:10}),
 Object.freeze({int:50,magic:363,bullets:1,fp:7,intRequirement:10}),
 Object.freeze({int:55,magic:386,bullets:1,fp:7,intRequirement:10}),
 Object.freeze({int:60,magic:410,bullets:1,fp:7,intRequirement:10}),
 Object.freeze({int:65,magic:424,bullets:1,fp:7,intRequirement:10}),
 Object.freeze({int:70,magic:438,bullets:1,fp:7,intRequirement:10}),
 Object.freeze({int:75,magic:451,bullets:1,fp:7,intRequirement:10}),
 Object.freeze({int:80,magic:465,bullets:1,fp:7,intRequirement:10}),
 Object.freeze({int:85,magic:475,bullets:1,fp:7,intRequirement:10}),
 Object.freeze({int:90,magic:484,bullets:1,fp:7,intRequirement:10}),
 Object.freeze({int:95,magic:494,bullets:1,fp:7,intRequirement:10}),
 Object.freeze({int:98,magic:499,bullets:1,fp:7,intRequirement:10}),
 Object.freeze({int:99,magic:502,bullets:1,fp:7,intRequirement:10}),
]);
/** New second-catalyst rows: actual Tarnished.dev v1.17 +25 Academy
 * Glintstone Staff / Glintstone Pebble, twice read in separate Chromium
 * sessions: https://github.com/garrison2025/Elden-Ring/actions/runs/41367503995
 * Other staff/INT/defense/effect scenes remain unobserved.
 */
export const V117_PEBBLE_ACADEMY_STAFF_ROWS=Object.freeze([
 Object.freeze({int:40,magic:319,bullets:1,fp:7,intRequirement:10}),
 Object.freeze({int:50,magic:368,bullets:1,fp:7,intRequirement:10}),
 Object.freeze({int:60,magic:416,bullets:1,fp:7,intRequirement:10}),
 Object.freeze({int:80,magic:472,bullets:1,fp:7,intRequirement:10})
]);
/** New independent reference: Academy Glintstone Staff +20 / Glintstone Pebble
 * double Chrome https://github.com/garrison2025/Elden-Ring/actions/runs/41369361678
 * Public reference fixes enemy defense/negation at zero.
 */
export const V117_PEBBLE_ACADEMY_PLUS20_ROWS=Object.freeze([
 Object.freeze({int:40,magic:294,bullets:1,fp:7,intRequirement:10}),
 Object.freeze({int:60,magic:379,bullets:1,fp:7,intRequirement:10})
]);
const integer=n=>Number.isInteger(n)&&n>=1&&n<=99;
export function exactPublicUchigatanaDamage({origin='Wretch',str,dex,otherStats=[10,10,10],weapon='Uchigatana',
 affinity='Standard',upgrade=25,twoHanded=false,effects=false,enemy='Default',ng='NG'}={}){
 if(origin!=='Wretch'||weapon!=='Uchigatana'||affinity!=='Standard'||upgrade!==25||
  twoHanded!==false||effects!==false||enemy!=='Default'||ng!=='NG'||
  !integer(str)||!integer(dex)||!Array.isArray(otherStats)||otherStats.length!==3||
  otherStats.some(x=>x!==10))
  return {status:'NOT_OBSERVED',reference:null};
 const row=V117_UCHIGATANA_DAMAGE_ROWS.find(x=>x.str===str&&x.dex===dex);
 return row?{status:'REFERENCE_UI_OBSERVED_TWICE',reference:row,
  source:'Tarnished.dev public v1.17 Damage result table; independent Chromium passes (41297001066)',
  caveat:'Reference table DPS and AR are observed values. This is not a local animation-timing, enemy damage or DPS formula.'}:
  {status:'NOT_OBSERVED',reference:null};
}
export function exactPublicPebbleSpell({origin='Wretch',int,otherStats=[10,10,10,10,10,10,10],
 catalyst="Astrologer's Staff",spell='Glintstone Pebble',
 smithing=25,somber=10,enemyDefense=0,enemyNegation=0,effects=false}={}){
 if(origin!=='Wretch'||!integer(int)||!Array.isArray(otherStats)||otherStats.length!==7||
  otherStats.some(x=>x!==10)||!(["Astrologer's Staff",'Academy Glintstone Staff'].includes(catalyst))||spell!=='Glintstone Pebble'||
  ![20,25].includes(smithing)||somber!==10||enemyDefense!==0||enemyNegation!==0||effects!==false)
  return {status:'NOT_OBSERVED',reference:null};
 const rows=catalyst==="Astrologer's Staff"?
  (smithing===25?V117_PEBBLE_STAFF_ROWS:[]):
  (smithing===20?V117_PEBBLE_ACADEMY_PLUS20_ROWS:V117_PEBBLE_ACADEMY_STAFF_ROWS);
 const row=rows.find(x=>x.int===int);
 return row?{status:'REFERENCE_UI_OBSERVED_TWICE',reference:row,
  source:catalyst==='Academy Glintstone Staff'&&smithing===20?
   'Tarnished.dev public v1.17 Academy Glintstone Staff +20 / Glintstone Pebble; two independent Chromium reads per row, workflow 41369361678':
   catalyst==='Academy Glintstone Staff'?
   'Tarnished.dev public v1.17 Academy Glintstone Staff +25 / Glintstone Pebble; two independent Chromium reads per row, workflow 41367503995':
   'Tarnished.dev public v1.17 Spell result table; two independent Chromium reads per row. INT20: workflow 41362855674; INT25/30/35/40/45/50/55/60/65/70/75/80/85/90/95/98/99: double-read 41362826940 (prior subset also 41297001066, 41361280757, 41362855674)',
  caveat:'A twice-observed reference result, NOT an independently calculated spell multiplier. No interpolation or new catalyst/spell combinations.'}:
  {status:'NOT_OBSERVED',reference:null};
}
export const V117_ARMOR_POISE_REFERENCE=Object.freeze({
 source:'Tarnished.dev public v1.17 Armor Optimizer, normal roll, all multipliers 0 except Poise 1',
 context:Object.freeze({origin:'Wretch',baseStat:10,maxEquipLoad:48.176,
  reservedWeight:0,tier:'medium',minimumPoise:0}),
 maximumPoise:70,
 ranked:Object.freeze([
  Object.freeze({head:'Circlet of Light',chest:'Tree Sentinel Armor',arms:"Preceptor's Gloves",
   legs:'Tree Sentinel Greaves',poise:70,weight:33.7}),
  Object.freeze({head:'Circlet of Light',chest:'Tree Sentinel Armor',arms:'Gravebird Bracelets',
   legs:'Tree Sentinel Greaves',poise:70,weight:33.3}),
  Object.freeze({head:'Circlet of Light',chest:'Tree Sentinel Armor',arms:'Vulgar Militia Gauntlets',
   legs:'Tree Sentinel Greaves',poise:70,weight:33.7})
 ]),
 note:'Exact published browser observations, not a generalized or fully reconstructed Tarnished 13-metric ranking formula.'
});
export function comparePoiseResultToPublicReference({maxEquipLoad,reservedWeight,tier,
 minPoise,metric,combination,poise,excludedIds=[],lockedIds={},disabledSlots=[],weighted=false}={}){
 const c=V117_ARMOR_POISE_REFERENCE.context;
 if(weighted||metric!=='poise'||Number(maxEquipLoad)!==c.maxEquipLoad||
  Number(reservedWeight)!==c.reservedWeight||tier!==c.tier||Number(minPoise)!==0||
  excludedIds.length||Object.keys(lockedIds).length||disabledSlots.length||
  !Array.isArray(combination)||combination.length!==4)
  return {status:'REFERENCE_SCENARIO_NOT_IDENTICAL',reference:null};
 const names=combination.map(x=>x.name);
 const matchIndex=V117_ARMOR_POISE_REFERENCE.ranked.findIndex(x=>
  [x.head,x.chest,x.arms,x.legs].every((n,i)=>names[i]===n));
 return {status:poise===70&&matchIndex>=0?'OBSERVED_REFERENCE_ROW_VALUE_MATCH_ONLY':
  poise===70?'SAME_VALUE_BUT_POOL_UNMATCHED':'DIFFERENT_VALUE_WITH_UNMATCHED_POOL',
  reference:V117_ARMOR_POISE_REFERENCE,referenceRankingVerified:false,
  candidatePoolVerified:false,fullSiteParity:false,
  listedReferenceRank:matchIndex>=0?matchIndex+1:null,
  localPoise:poise,
  warning:'Site and local candidate pools / tie-ranking are NOT the same. Even 70 = 70 is only a reference value coincidence or a selected quartet field match; 68 versus 70 is NOT an algorithm mismatch until the candidate pools, effects and ranking settings agree.'};
}
