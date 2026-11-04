#!/usr/bin/env node
/**
 * CI-only pin check: retrieve the actual public v1.17 source from the frozen
 * commit, validate all 3296 records, then compute just bounded public-facing
 * catalyst scaling RESULTS. Never commit or print the source tables themselves.
 * The upstream authored software is public; dataset/asset redistribution
 * rights and current-game-client validation are separate concerns.
 */
import assert from 'node:assert/strict';
import {downloadV117Source,V117_UPSTREAM_COMMIT}
 from '../public/src/upstream-regulation-v117.mjs';
import {inspectPinnedV117Catalyst,comparePinnedV117Catalysts}
 from '../public/src/v117-catalyst-scaling.mjs';
import {validateCommunityCatalog} from '../public/src/community-weapons.mjs';
import {readFileSync} from 'node:fs';
const downloaded=await downloadV117Source(fetch);
assert.equal(downloaded.summary.entries,3296);
assert.equal(downloaded.summary.version,'1.17');
const root=JSON.parse(downloaded.text);
const catalog=validateCommunityCatalog(JSON.parse(readFileSync(
 new URL('../public/data/community-weapon-catalog.json',import.meta.url),'utf8')));
const historical=catalog.weapons.filter(w=>['Sacred Seal','Glintstone Staff'].includes(w.category));
assert.equal(historical.length,32);
const attrs=[30,30,80,80,80];
const report={commit:V117_UPSTREAM_COMMIT,sourceVariants:downloaded.summary.entries,
 catalogSeals:historical.filter(x=>x.category==='Sacred Seal').length,
 catalogStaffs:historical.filter(x=>x.category==='Glintstone Staff').length,
 currentGameClientVerified:false,sourceResults:[]};
for(const record of historical){
 const method=record.category==='Sacred Seal'?'incantationTool':'sorceryTool';
 const source=root.weapons.filter(x=>x.name?.toLowerCase()===record.name.toLowerCase()&&x[method]===true);
 if(source.length!==1){
  report.sourceResults.push({name:record.name,sourceStatus:source.length?'AMBIGUOUS':'UNAVAILABLE'});
  continue;
 }
 const levels=root.reinforceTypes[String(source[0].reinforceTypeId)];
 if(!Array.isArray(levels)||!levels.length)
  throw Error('Missing source upgrade series for '+record.name);
 const opts={name:record.name,family:record.category,stats5:attrs,
  reinforcement:levels.length-1};
 let outcome;
 try{outcome=inspectPinnedV117Catalyst(root,opts);}
 catch(error){
  throw Error('Pinned real-source model failed for '+record.name+': '+String(error.message||error));
 }
 if(outcome.scaling===null){
  report.sourceResults.push({name:record.name,sourceStatus:'REQUIREMENTS_UNMET_AT_80'});
  continue;
 }
 assert.equal(outcome.status,'PINNED_V117_SOURCE_DERIVED');
 assert.equal(outcome.gameClientVerified,false);
 assert.ok(outcome.scaling>=100&&outcome.scaling<9999,record.name+' source math outside range');
 report.sourceResults.push({
  name:record.name,sourceStatus:'SOURCE_DERIVED',
  sourceUpgrade:outcome.reinforcement,sourceScaling:outcome.scaling,
  channel:outcome.sourceDamageChannel,statContributions:outcome.contributions.length
 });
}
const known=report.sourceResults.filter(x=>x.sourceStatus==='SOURCE_DERIVED');
assert.ok(known.length>=25,'Pinned source provides fewer than 25 of the 32 historical catalyst calculations');
assert.ok(known.some(x=>x.name==='Finger Seal'&&x.channel==='4'));
assert.ok(known.some(x=>x.name==='Golden Order Seal'&&x.channel==='4'&&x.statContributions>=2));
assert.ok(known.some(x=>x.name==="Astrologer's Staff"&&x.channel==='1'));
const a=historical.find(x=>x.name==='Finger Seal');
const b=historical.find(x=>x.name==='Golden Order Seal');
const atMax=w=>{
 const found=root.weapons.find(x=>x.name.toLowerCase()===w.name.toLowerCase());
 return root.reinforceTypes[String(found.reinforceTypeId)].length-1;
};
const compared=comparePinnedV117Catalysts(root,
 {name:a.name,family:a.category,stats5:attrs,reinforcement:atMax(a)},
 {name:b.name,family:b.category,stats5:attrs,reinforcement:atMax(b)});
assert.equal(compared.gameClientVerified,false);
assert.ok(Number.isFinite(compared.difference));
report.sameFamilyAB={nameA:a.name,nameB:b.name,difference:compared.difference};
console.log('[V117 PINNED CATALYST PARAMETER ACCEPTANCE] '+JSON.stringify({
 ...report,
 sourceResults:report.sourceResults.filter(x=>x.sourceStatus!=='SOURCE_DERIVED')
}));
console.log('[V117 PINNED CATALYST PARAMETER ACCEPTANCE] '+known.length+
 '/32 historical catalyst rows produced strict source-derived status scaling. No current game-client validation or damage proof.');
