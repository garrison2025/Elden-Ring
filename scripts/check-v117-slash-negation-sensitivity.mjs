#!/usr/bin/env node
/** Require two independent NEW Chrome first-result tables before admitting
 * source website hit observation for raw enemy Slash negation value 0.5.
 * Do not infer what unit 0.5 means in the source UI.
 */
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {V117_FOUR_UCHI_ACTIONS} from '../public/src/v117-four-uchi-real-moves.mjs';
const fail=m=>{throw Error('Public negation source consensus rejected: '+m)};
const observedHits=x=>Array.isArray(x)&&x.length===4&&
 x.every(v=>Number.isSafeInteger(v)&&v>=0&&v<=10000);
export function compareV117NegationSensitivity(a,b){
 if(!a||!b||a.pass!==1||b.pass!==2||
  a.reference!=='Tarnished.dev PUBLIC v1.17'||
  b.reference!=='Tarnished.dev PUBLIC v1.17')
  fail('Two separately identified source public v1.17 sessions are required.');
 for(const [i,r] of [[1,a],[2,b]]){
  const x=r.analysis;
  if(!x||x.status!=='FRESH_CHROMIUM_FIRST_TABLE_SLASH_NEGATION_RAW_0_5_HITS_CAPTURED'||
   x.sourceVersion!=='Elden Ring Version: v1.17'||
   x.weaponConfirmed!==true||x.clickedFirstShowTable!==true||
   x.tableBeforeClick!==false||x.sourceReferenceOnly!==true||
   x.gameClientParityCertified!==false||
   x.stats?.length!==2||x.stats.some(y=>y.ok!==true)||
   x.selectedMoves?.length!==4||
   x.selectedMoves.some((y,j)=>!y.ok||y.name!==V117_FOUR_UCHI_ACTIONS[j].name)||
   !x.negationInputChange?.found||x.negationInputChange?.valid!==true||
   Number(x.negationInputChange.old)!==0||
   Number(x.negationInputChange.value)!==0.5||
   x.inputBeforeFirstTable?.renderedOutputBeforeClick!==false||
   !x.inputBeforeFirstTable?.inputs?.some(y=>
    y.id==='Physical Defense'&&y.value==='100'&&y.valid===true)||
   !x.inputBeforeFirstTable?.inputs?.some(y=>
    y.id==='VS Slash'&&y.value==='100'&&y.valid===true&&y.label.includes('Slash Def.'))||
   !x.inputBeforeFirstTable?.inputs?.some(y=>
    y.id==='Slash Dmg Negation'&&Number(y.value)===0.5&&
    y.valid===true&&y.label.includes('Slash Neg.'))||
   !x.afterFirstTable?.finalControls?.some(y=>
    y.id==='Slash Dmg Negation'&&Number(y.value)===0.5)||
   !x.afterFirstTable?.finalControls?.some(y=>
    y.id==='VS Slash'&&y.value==='100')||
   !observedHits(x.visibleReferenceHits))
   fail('Browser pass '+i+' lacks one required source field, fresh first render or four actual site hits.');
 }
 if(JSON.stringify(a.analysis.visibleReferenceHits)!==
    JSON.stringify(b.analysis.visibleReferenceHits))
  fail('Two fresh-source first-render damage rows disagree.');
 const baseline=V117_FOUR_UCHI_ACTIONS.map(x=>x.site);
 return{
  status:'TWO_FRESH_PUBLIC_SOURCE_RAW_SLASH_NEGATION_0_5_HITS_AGREE',
  source:'Tarnished.dev public v1.17, not game client',
  independentChromeSessions:2,
  scene:'Wretch STR15 DEX20, Uchigatana Standard +25, 4 one-handed moves, Default target NG',
  sourceRawSlashNegationInput:0.5,
  sourceRawSlashNegationUnitsVerified:false,
  sourceEnemySlashDefense:100,
  sourceGenericPhysicalDefense:100,
  sourceObservedFourHits:a.analysis.visibleReferenceHits,
  previouslyTwiceObservedSlash100Negation0Hits:baseline,
  sourceDisplayedHitDeltas:a.analysis.visibleReferenceHits.map((x,i)=>x-baseline[i]),
  sourceInputToOutputCausalityVerified:false,
  gameClientDamageValidated:false,
  rightsToPublishThirdPartyDataVerified:false,
  seoIndexApproved:false
 };
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const read=async i=>JSON.parse(await readFile(resolve(
  '.audit/v117-fresh-slash-neg-0p5-damage-pass-'+i+'.json'),'utf8'));
 const result=compareV117NegationSensitivity(await read(1),await read(2));
 await mkdir(resolve('.audit'),{recursive:true});
 await writeFile(resolve('.audit/v117-slash-negation-sensitivity-consensus.json'),JSON.stringify(result,null,2)+'\n');
 console.log('[V117 TWO-CHROME SOURCE SLASH NEGATION SENSITIVITY] '+JSON.stringify(result));
}
