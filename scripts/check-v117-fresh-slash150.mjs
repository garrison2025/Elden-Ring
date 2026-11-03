#!/usr/bin/env node
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {V117_FOUR_UCHI_ACTIONS} from '../public/src/v117-four-uchi-real-moves.mjs';
const fail=m=>{throw Error('Fresh source Slash150 rejected: '+m)};
const hitArray=x=>Array.isArray(x)&&x.length===4&&
 x.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=10000);
export function compareFreshSourceSlash150(one,two){
 if(!one||!two||one.pass!==1||two.pass!==2||
  one.reference!=='Tarnished.dev PUBLIC v1.17'||
  two.reference!=='Tarnished.dev PUBLIC v1.17')
  fail('Two original, separately marked v1.17 browser sessions required');
 const a=one.analysis,b=two.analysis;
 for(const [name,s] of [['pass1',a],['pass2',b]]){
  if(!s||s.status!=='FRESH_CHROMIUM_FIRST_TABLE_VS_SLASH150_SITE_HITS_CAPTURED'||
   s.sourceVersion!=='Elden Ring Version: v1.17'||
   s.tableBeforeClick!==false||s.clickedFirstShowTable!==true||
   s.weaponConfirmed!==true||s.stats?.length!==2||
   s.stats.some(x=>x.ok!==true)||
   s.selectedMoves?.length!==4||
   s.selectedMoves.some((x,i)=>x.ok!==true||x.name!==V117_FOUR_UCHI_ACTIONS[i]?.name)||
   !s.inputBeforeFirstTable?.inputs?.some(x=>x.id==='VS Slash'&&x.value==='150'&&
    x.valid===true&&x.label.includes('Slash Def.'))||
   !s.inputBeforeFirstTable?.inputs?.some(x=>x.id==='Physical Defense'&&
    x.value==='100'&&x.valid===true)||
   !s.inputBeforeFirstTable?.inputs?.some(x=>x.id==='Slash Dmg Negation'&&Number(x.value)===0)||
   !s.afterFirstTable?.finalControls?.some(x=>x.id==='VS Slash'&&x.value==='150')||
   !s.afterFirstTable?.finalControls?.some(x=>x.id==='Physical Defense'&&x.value==='100')||
   !hitArray(s.visibleReferenceHits)||s.sourceReferenceOnly!==true||
   s.gameClientParityCertified!==false)
   fail(name+' first-render source controls or actual hit output not proven');
 }
 if(JSON.stringify(a.visibleReferenceHits)!==JSON.stringify(b.visibleReferenceHits))
  fail('Two independent FIRST generated Slash150 site result tables disagreed');
 const comparisonBaseline=V117_FOUR_UCHI_ACTIONS.map(x=>x.site); // Historical independently double-read source table.
 return{
  scope:'Tarnished.dev public v1.17 Wretch STR15 DEX20 Standard Uchigatana +25, 4 actual selected moves',
  status:'TWO_FRESH_PUBLIC_SOURCE_SLASH150_FIRST_TABLES_AGREE',
  independentChromeProfiles:2,
  actualEditableEnemyInputId:'VS Slash',
  enemySlashDefense:150,enemyGenericPhysicalDefense:100,
  sourceSlashNegation:0,
  observedSlash150FourHits:a.visibleReferenceHits,
  previouslyIndependentlyReadSlash100FourHits:comparisonBaseline,
  referenceOutputDeltas:a.visibleReferenceHits.map((n,i)=>n-comparisonBaseline[i]),
  sourceLiveDisplayedTotalsOnly:true,
  browserInputOrderVerified:true,
  actualGameClientParity:false,
  gameDamageFormulaValidated:false,
  licenseApprovedForDatasetRedistribution:false,
  publishableSeoStatus:'RESEARCH_NO_INDEX',
  note:'Both fresh Chrome sessions typed source Enemy Def/Neg VS Slash150 before their FIRST Show Table action. The observed site hit numbers are directly read outputs, not an inferred game-client formula or guarantee the source site reprocesses inputs correctly. Baseline Slash100 four hits are historical double-read records and are not claimed freshly captured in this source run.'
 };
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const load=async p=>JSON.parse(await readFile(resolve(
  '.audit/v117-fresh-slash150-damage-pass-'+p+'.json'),'utf8'));
 const r=compareFreshSourceSlash150(await load(1),await load(2));
 await mkdir(resolve('.audit'),{recursive:true});
 await writeFile(resolve('.audit/v117-fresh-slash150-consensus.json'),
  JSON.stringify(r,null,2)+'\n');
 console.log('[V117 FRESH FIRST TABLE SLASH150 CONSENSUS] '+JSON.stringify(r));
}
