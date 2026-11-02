#!/usr/bin/env node
/** 13 new (8 uncharged three spells + 2 charged comet + 3 great shard)
 * real two-browser site results MUST independently match per-spell AtkParam
 * coefficients applied to the pinned catalyst formula. No fitted per-INT data.
 */
import {readFileSync} from 'node:fs';
import {downloadV117Source} from '../public/src/upstream-regulation-v117.mjs';
import {calculatePinnedV117SimpleSorceryMagic,V117_SIMPLE_SORCERIES}
 from '../public/src/v117-spell-scaling-engine.mjs';

const read=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const great=read('./v117-great-shard-double-browser-evidence.json');
const other=read('./v117-three-other-sorceries-double-browser-evidence.json');
if(great.independentBrowserPasses!==2||great.sourceRun!==41371710168||
 other.run!==41373017465||other.chargedComet.run!==41373171565||
 other.chargedCometPending!==false)throw Error('Real two-browser provenance or charged proof missing');
const scenarios=[
 ...great.rows.map(x=>({spell:great.spell,charged:false,int:x.int,
  site1:x.sitePass1,site2:x.sitePass2,coefficient:great.coefficient.magic})),
 ...other.entries.flatMap(group=>group.rows.map(([int,site1,site2])=>({
  spell:group.spell,charged:false,int,site1,site2,coefficient:group.coefficient
 }))),
 ...other.chargedComet.rows.map(([int,site1,site2])=>({
  spell:'Comet',charged:true,int,site1,site2,coefficient:other.chargedComet.coefficient
 }))
];
if(scenarios.length!==13)throw Error('Expected 13 new distinct-attack reference scenes');
const ids=new Set();
const root=JSON.parse((await downloadV117Source(fetch)).text);
const matches=[];
for(const x of scenarios){
 const id=x.spell+':'+x.charged+':'+x.int;
 if(ids.has(id)||x.site1!==x.site2)throw Error('Duplicate or inconsistent actual two-Chromium result: '+id);
 ids.add(id);
 const param=V117_SIMPLE_SORCERIES[x.spell];
 if(!param||(x.charged?param.chargedMagic:param.magic)!==x.coefficient)
  throw Error('External independent spell coefficient does not match frozen source: '+id);
 const calculated=calculatePinnedV117SimpleSorceryMagic(root,{
  spell:x.spell,charged:x.charged,staff:"Astrologer's Staff",
  intelligence:x.int,reinforcement:25,strength:10,defense:0,negation:0
 });
 const row={spell:x.spell,charged:x.charged,int:x.int,
  publicFirst:x.site1,publicSecond:x.site2,model:calculated.damage,
  parameter:calculated.spellBaseMagic,status:calculated.status};
 if(calculated.damage!==x.site1||calculated.referenceCompared?.publicSiteMagic!==x.site1||
  calculated.status!=='INDEPENDENT_MODEL_MATCHES_TARNISHED_V117_SCENE')
  throw Error('Genuine DIFFERENT spell same-input math mismatch '+JSON.stringify(row));
 matches.push(row);
}
for(const spec of [
 {spell:'Swift Glintstone Shard',intelligence:51},
 {spell:'Glintstone Arc',intelligence:79},
 {spell:'Great Glintstone Shard',intelligence:55},
 {spell:'Comet',charged:false,intelligence:61},
 {spell:'Comet',charged:true,intelligence:81}
]){
 const calc=calculatePinnedV117SimpleSorceryMagic(root,{
  staff:"Astrologer's Staff",reinforcement:25,strength:10,defense:0,negation:0,...spec
 });
 if(calc.referenceCompared!==null||calc.status!=='INDEPENDENT_SOURCE_MODEL_UNVERIFIED_AT_SITE')
  throw Error('Unobserved input incorrectly promoted to direct site parity: '+JSON.stringify(spec));
}
console.log('[FIVE DISTINCT SPELL KINDS: 13/13 NEW INDEPENDENT EXACT SITE MATCHES]',JSON.stringify(matches));
