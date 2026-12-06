import {POWER_STATS} from './weapon-ar.mjs';
import {createDamageHandoffUrl,AR_CONTEXT_SOURCE} from './damage-ar-handoff.mjs';
import {makeBossBloodRouteUrl} from './boss-blood-route.mjs';
import {BOSS_BLEED_REFERENCES} from './damage-boss-bleed-references.mjs';
import {suggestSourcedWeaponBaseBlood,resolveSourcedWeaponBaseBlood} from './damage-sourced-weapon-blood.mjs';
import {rankingToCsv} from './ar-cross-weapon-ranking.mjs';
import {TARNISHED_V117_AFFINITIES} from './tarnished-same-input.mjs';
import {makeTarnishedSameInputUrl,compareUserEnteredReferenceAr} from './tarnished-same-input.mjs';
import {parseArWorkbenchHandoff} from './ar-workbench-navigation.mjs';
import {parseKnownEffectAttributes} from './build-effect-handoff.mjs';
import {downloadV117Source,V117_PROVENANCE,V117_SOURCE_PAGE} from './upstream-regulation-v117.mjs';
import {CURRENT_REFERENCE_SAMPLES} from './current-reference-ar.mjs';

const $=id=>document.getElementById(id);
const handoff=parseArWorkbenchHandoff(location.search);
const effectAttrs=handoff.stats?null:parseKnownEffectAttributes(location.hash);
if(handoff.weapon){
 const five=handoff.stats?' · chosen STR/DEX/INT/FAI/ARC '+handoff.stats.join(' / '):' · no character stats were supplied';
 $('qar-incoming-context').textContent='Requested '+handoff.weapon+five+
  '. No data loaded: click Load public v1.17 data and confirm the exact weapon, source-defined affinity and upgrade. Some newer community weapons may be absent from the pinned source.';
}
if(effectAttrs){$('qar-incoming-context').textContent=(handoff.weapon?'Requested '+handoff.weapon+'. ':'')+'Initial what-if STR/DEX/INT/FAI/ARC '+effectAttrs.join(' / ')+' from an editable attribute preview link. No equipment effects or source verification are transferred. Confirm inputs, then load data yourself.';}
const params=new URLSearchParams(location.search);
const strictDraft=params.get('draft')==='1';
// A return link may suggest one source-defined variant. It is only selected
// if the loaded dataset actually contains the exact variant; never trust the
// user-editable query as an authority or auto-load external source data.
const returnVariantRaw=params.get('variant');
const returnVariant=returnVariantRaw&&returnVariantRaw.length<=110&&
 !/[<>\u0000-\u001f\u007f]/.test(returnVariantRaw)?returnVariantRaw:null;
const sourceButton=$('qar-load-source');
const controls=['qar-search','qar-weapon','qar-affinity','qar-upgrade','qar-twohand',
 'qar-str','qar-dex','qar-int','qar-fai','qar-arc','qar-calculate','qar-share'];
const fields=Object.fromEntries(POWER_STATS.map(s=>[s,$('qar-'+s)]));
const sourceStatus=(message,state='ready')=>{
 $('qar-source-status').textContent=message;
 $('qar-source-status').dataset.state=state;
};
const feedback=(message,state='ready')=>{
 $('qar-feedback').textContent=message;
 $('qar-feedback').dataset.state=state;
};
const setText=(id,value)=>{$(id).textContent=String(value);};
const bossDirectLinks=$('qar-boss-direct-links');
const bossDirectAnchors=new Map();
for(const target of BOSS_BLEED_REFERENCES){
 const link=document.createElement('a');
 link.className='btn alt';
 link.textContent='Against '+target.name+' · NG solo';
 link.title='Preview sourced Blood Loss threshold for '+target.name+'; no damage or status buildup is inferred.';
 link.href='../damage-calculator/#damage-boss-status-reference';
 bossDirectLinks.append(link);
 bossDirectAnchors.set(target.id,link);
}
let worker=null,sourceKind='',dataLoaded=false,selectedDescription=null,selectedVariant='';
let benchmarkRevision=0;
const benchmarkNames=new Map(CURRENT_REFERENCE_SAMPLES.map(x=>[x.id,x.name]));
const benchmarkButton=$('qar-benchmark-run');
const benchmarkStatus=$('qar-benchmark-status');
const benchmarkTable=$('qar-benchmark-results');
const benchmarkBody=$('qar-benchmark-rows');
const resetBenchmark=()=>{
 benchmarkRevision++;
 benchmarkButton.disabled=true;
 benchmarkStatus.dataset.state='ready';
 benchmarkStatus.textContent='Load the pinned v1.17 data to compare 14 historical-source calculations against published 1.17.3 references. Neither side is independently game-client verified.';
 benchmarkBody.replaceChildren();
 benchmarkTable.hidden=true;
};
const renderBenchmark=report=>{
 if(report?.benchmarkCount!==14||report.cases?.length!==14||report.gameClientVerified!==false||
  report.parameterVersionExactMatch!==false||report.currentGameScreenshotCount!==0)
  throw new Error('Unexpected AR benchmark provenance or case count');
 benchmarkBody.replaceChildren();
 for(const row of report.cases){
  if(!benchmarkNames.has(row.id)||row.componentFloorEqualsReference!==(row.floorDamageTypeComponents===null?null:row.floorDamageTypeComponents===row.referenceTotal)||
    !['match','published-total-ar-differs','not-in-pinned-source',
   'ambiguous-neutral-affinity','published-requirements-differ','source-conversion-or-calculation-error'].includes(row.status))
   throw new Error('Unexpected benchmark row status');
  const tr=document.createElement('tr');
  const alternative=row.floorDamageTypeComponents;
  const alternativeStatus=alternative===null?'Not calculated':alternative===row.referenceTotal?
   'Component floor aligns — source website only':'Component floor differs';
  for(const text of [benchmarkNames.get(row.id),row.referenceTotal,row.sourceTotal??'Unavailable',
    row.delta===null?'—':(row.delta>0?'+':'')+row.delta,row.status==='match'?'Website figures agree':row.status,
    alternative??'Unavailable',alternativeStatus]){
   const cell=document.createElement('td');cell.textContent=String(text);tr.append(cell);
  }
  benchmarkBody.append(tr);
 }
 benchmarkTable.hidden=false;
 const alternativeMatches=report.cases.filter(x=>x.componentFloorEqualsReference===true).length;
 benchmarkStatus.dataset.state=alternativeMatches===report.benchmarkCount?'ready':'error';
 benchmarkStatus.textContent=report.matched+'/'+report.benchmarkCount+
  ' public 1.17.3 website totals agree with original v1.17 website-style AR. '+
  alternativeMatches+'/'+report.benchmarkCount+
  ' agree with sum-of-floored-damage-types. '+report.failed+
  ' original-formula differences remain visible. This is a rounding-policy source reconciliation, NOT 1.17.3 game-client screenshots or verified gameplay AR.';
};
let searchRevision=0,familyRevision=0,selectRevision=0,compareRevision=0;
let searchPreference='',userExplicitSelection=false;
let controller=null,downloadRevision=0;
let referenceSnapshot=null;
const clearReferenceComparison=()=>{
 referenceSnapshot=null;
 $('qar-reference-check').hidden=true;
 $('qar-reference-value').value='';
 $('qar-reference-status').textContent='No comparison entered. External inputs and results are not automatically verified.';
 $('qar-reference-status').dataset.state='ready';
};
const request=message=>{
 if(!worker)throw new Error('A browser Worker is required to calculate locally.');
 worker.postMessage(message);
};

let investmentRevision=0,upgradeRevision=0,budgetRevision=0;
const sourcePrefix=()=>sourceKind==='demo'?'FICTIONAL DEMO: invented numbers; not Elden Ring AR. ':
 sourceKind==='pinned'?'Pinned v1.17 community parameters; NOT game-client certified. ':
 'Locally imported, unverified source. ';
const invalidateBudget=()=>{
 budgetRevision++;
 $('qar-budget-results').hidden=true;
 $('qar-budget-rows').replaceChildren();
 $('qar-budget-status').textContent='Choose the exact starting class and two attributes, then calculate.';
 $('qar-budget-status').dataset.state='ready';
 $('qar-budget-run').disabled=!dataLoaded||!selectedDescription;
};
const resetInsights=()=>{
 investmentRevision++;upgradeRevision++;invalidateBudget();
 for(const [name,button] of [['investment','qar-investment-run'],['upgrades','qar-upgrades-run']]){
  $('qar-'+name+'-results').hidden=true;
  $('qar-'+name+'-rows').replaceChildren();
  $('qar-'+name+'-status').textContent='Inputs changed. Recalculate this report from the current weapon, affinity, stats and grip.';
  $('qar-'+name+'-status').dataset.state='ready';
  $(button).disabled=!dataLoaded||!selectedDescription;
 }
};
const insightStatus=(name,value,error=false)=>{
 const e=$('qar-'+name+'-status');e.textContent=value;
 e.dataset.state=error?'error':'ready';
};
const tableRow=(target,values,category='')=>{
 const tr=document.createElement('tr');
 if(category)tr.className=category;
 for(const [i,value] of values.entries()){
  const cell=document.createElement(i===0?'th':'td');
  if(i===0)cell.scope='row';
  cell.textContent=String(value);
  tr.append(cell);
 }
 target.append(tr);
};
const formatGain=value=>value===null?'—':(value>0?'+':'')+value;
const renderInvestment=result=>{
 if(!Array.isArray(result?.rows)||result.rows.length!==15)
  throw new RangeError('Incomplete 5-stat × 3-investment source report.');
 const target=$('qar-investment-rows');target.replaceChildren();
 for(const r of result.rows){
  const capped=r.status==='stat-at-99-cap';
  tableRow(target,[
   r.stat.toUpperCase()+' +'+r.requestedPoints,
   capped?'0 · already at 99':r.spentPoints,
   r.statBefore+' → '+r.statAfter,
   capped?'At 99 cap':r.total,
   formatGain(r.gain),
   capped?'—':r.gainPerPoint.toFixed(2),
   r.requirementsNewlyMet.length?r.requirementsNewlyMet.map(x=>x.toUpperCase()).join(', '):
    r.missingRequirementsAfter.length?'Still missing '+r.missingRequirementsAfter.map(x=>x.toUpperCase()).join(', '):'—'
  ],r.requirementsNewlyMet.length?'qar-insight-current':
    r.missingRequirementsAfter.length?'qar-insight-warning':'');
 }
 $('qar-investment-basis').textContent=sourcePrefix()+
  result.weaponName+' · +'+result.upgrade+' · baseline '+result.baselineTotal+
  ' nominal AR · '+(result.twoHanded?'two-handed':'one-handed')+
  '. Each row changes one of five attributes, not all five at once.';
 $('qar-investment-results').hidden=false;
 insightStatus('investment','15 source-calculated attribute scenarios ready. A +10 row may spend fewer than ten points near 99.');
};
const renderUpgrades=result=>{
 if(!Array.isArray(result?.rows)||result.rows.length<1||result.rows.length>26)
  throw new RangeError('Invalid or incomplete source reinforcement report.');
 const target=$('qar-upgrades-rows');target.replaceChildren();
 const active=Number($('qar-upgrade').value);
 for(const r of result.rows){
  const unavailable=r.status!=='calculated-unverified';
  tableRow(target,[
   '+'+r.level+(r.level===active?' · selected':''),
   unavailable?'Unavailable':r.oneHand,
   unavailable?'Unavailable':r.twoHand,
   unavailable?'—':formatGain(r.delta),
   unavailable?'Missing source level':r.missingRequirements.length?
    'Some minimum attributes unmet: '+r.missingRequirements.map(x=>x.toUpperCase()).join(', '):'Known minima met'
  ],unavailable?'qar-insight-warning':r.level===active?'qar-insight-current':
    r.missingRequirements.length?'qar-insight-warning':'');
 }
 $('qar-upgrades-basis').textContent=sourcePrefix()+
  result.weaponName+' · '+result.suppliedLevels+' source-defined steps · max +'+
  result.highestLevel+' · '+result.reinforcementSystem+
  '. Same character stats throughout; grip-specific outputs are separate.';
 $('qar-upgrades-results').hidden=false;
 insightStatus('upgrades','Calculated '+result.rows.length+' source-level rows using the current selected weapon and its existing upgrade track.');
};
const calculateInvestment=()=>{
 if(!dataLoaded||!selectedDescription)return;
 $('qar-investment-results').hidden=true;
 try{
  const s=safeStats(),upgrade=Number($('qar-upgrade').value);
  if(!selectedDescription.upgradeLevels.includes(upgrade))
   throw new RangeError('Choose a supported upgrade before calculating stat investment.');
  const requestId=++investmentRevision;
  insightStatus('investment','Calculating +1 / +5 / +10 by attribute in the local Worker…');
  request({op:'stat-sensitivity',requestId,stats:s,upgrade,twoHanded:$('qar-twohand').checked});
 }catch(error){insightStatus('investment',error.message,true);}
};
const calculateUpgradeCurve=()=>{
 if(!dataLoaded||!selectedDescription)return;
 $('qar-upgrades-results').hidden=true;
 try{
  const s=safeStats();
  const requestId=++upgradeRevision;
  insightStatus('upgrades','Calculating only the source-supplied reinforcement steps in the local Worker…');
  request({op:'upgrade-progression',requestId,stats:s});
 }catch(error){insightStatus('upgrades',error.message,true);}
};
const disableInputs=disabled=>{
 for(const id of controls)$(id).disabled=disabled;
};
const resetResult=()=>{
 resetInsights();
 clearReferenceComparison();
 compareRevision++;
 setText('qar-total','—');
 setText('qar-onehand','—');
 setText('qar-twohand-total','—');
 setText('qar-result-name',selectedVariant||'Select an armament');
 $('qar-damage').replaceChildren();
 $('qar-damage-link').hidden=true;
 $('qar-boss-direct').hidden=true;
 const p=document.createElement('p');
 p.textContent='Choose a weapon, source-supported upgrade and attributes to calculate.';
 $('qar-damage').append(p);
 setText('qar-caveat','No calculated result yet. Reference numbers are not game-client certified.');
};

let rankingRevision=0,rankedResult=null,rankingVisible=0;
const rankingStatus=(message,state='ready')=>{
 $('qar-rank-status').textContent=message;
 $('qar-rank-status').dataset.state=state;
};
const invalidateRanking=()=>{
 rankingRevision++;rankedResult=null;
 $('qar-rank-csv').disabled=true;
 $('qar-rank-results').hidden=true;
 $('qar-rank-rows').replaceChildren();
 $('qar-rank-more').hidden=true;rankingVisible=0;
 $('qar-rank-visible-count').textContent='';
 rankingStatus('Inputs changed. Run the ranking for these exact settings.');
};
const readRankLevel=(id,max)=>{
 const value=$(id).value.trim();
 if(!/^(?:0|[1-9][0-9]?)$/.test(value)||Number(value)>max)
  throw new RangeError(id==='qar-rank-regular'?
   'Regular upgrade must be a whole +0 to +25.':
   'Somber upgrade must be a whole +0 to +10.');
 return Number(value);
};
const rankWeaponVariants=()=>{
 invalidateRanking();
 if(!dataLoaded)return;
 try{
  const stats=safeStats(),term=$('qar-rank-search').value.trim();
  const af=$('qar-rank-affinity').value;
  request({op:'rank-variants',requestId:rankingRevision,
   term,affinityId:af==='all'?'all':Number(af),
   allSource:$('qar-rank-all').checked,
   reinforcement:$('qar-rank-track').value,
   wieldableOnly:$('qar-rank-wieldable').checked,
   sortBy:$('qar-rank-order').value,
   stats,regularUpgrade:readRankLevel('qar-rank-regular',25),
   somberUpgrade:readRankLevel('qar-rank-somber',10),
   twoHanded:$('qar-twohand').checked});
  rankingStatus('Calculating legal source variants locally…','loading');
 }catch(error){rankingStatus(error.message,'error');}
};
const renderRankingPage=()=>{
 if(!rankedResult)return;
 const tbody=$('qar-rank-rows');
 const finish=Math.min(rankedResult.rows.length,rankingVisible+100);
 for(let i=rankingVisible;i<finish;i++){
  const item=rankedResult.rows[i];
  const tr=document.createElement('tr');
  const affinity=item.affinityId===-1?'Unique / None':
   TARNISHED_V117_AFFINITIES[item.affinityId]??'Unmapped source affinity';
  const cells=[String(i+1),item.family+' · '+affinity+' · '+item.name,
   (item.reinforcement==='somber'?'Somber':'Regular')+' +'+item.upgrade,
   String(item.total),...['physical','magic','fire','lightning','holy'].map(x=>
    String(item.components[x]??0)),
   item.requirementsMet?'Meets known minima':'NOT MET: '+item.missingRequirements.join(', '),
   item.scopeFlags.length?'Not simulated: '+item.scopeFlags.join(', '):'Nominal AR only',
   item.weight===null||item.weight===undefined?'—':String(item.weight),
   item.arPerWeight===null||item.arPerWeight===undefined?'—':item.arPerWeight.toFixed(2)];
  for(const [index,value] of cells.entries()){
   const cell=document.createElement(index===1?'th':'td');
   if(index===1)cell.scope='row';cell.textContent=value;tr.append(cell);
  }
  if(!item.requirementsMet)tr.classList.add('qar-ranking-unmet');
  tbody.append(tr);
 }

 rankingVisible=finish;
 $('qar-rank-visible-count').textContent='Showing '+rankingVisible+' of '+
  rankedResult.rows.length+' source-calculated AR rows, sorted globally across the complete matching set. '+
  (rankedResult.sortBy==='ar-per-weight'?rankedResult.weightedCount+' have a finite positive-weight ratio; zero or unknown weights follow ranked by AR.':'');
 $('qar-rank-more').hidden=rankingVisible>=rankedResult.rows.length;
};
const renderRanking=result=>{
 rankedResult=null;$('qar-rank-results').hidden=true;$('qar-rank-csv').disabled=true;
 $('qar-rank-rows').replaceChildren();
 if(result.status==='too-broad'){rankingStatus(result.message,'error');return;}
 if(result.status!=='complete-query')throw new RangeError('Unexpected ranking report status.');
 const sourceNote=sourceKind==='demo'?'FICTIONAL QA DATA — NOT GAME RESULTS. ':
  sourceKind==='pinned'?'Pinned v1.17 reference — NOT Regulation 1.17.3 certified. ':
  'USER-IMPORTED JSON — source/version not verified. ';
 rankingStatus(sourceNote+result.rankedCount+' results over '+result.totalMatches+
  ' matching source variants; '+result.excludedCount+' unsupported/invalid excluded; '+
  result.filteredOutCount+' excluded by selected reinforcement/requirement filters. '+
  POWER_STATS.map(s=>s.toUpperCase()+' '+safeStats()[s]).join(' / ')+
  ($('qar-twohand').checked?' · 2H.':' · 1H.'));
 $('qar-rank-exclusions').textContent=result.excludedCount?
  'Excluded examples: '+result.excludedExamples.map(x=>x.name+' ('+x.reason+')').join(' · ')+
  (result.excludedCount>result.excludedExamples.length?' · More excluded cases not shown.':''):
  'No source variants excluded from this query.';
 $('qar-rank-results').hidden=false;rankedResult=result;rankingVisible=0;
 renderRankingPage();
 $('qar-rank-csv').disabled=result.rows.length===0;
};

const clearSelection=()=>{
 selectedVariant='';selectedDescription=null;selectRevision++;familyRevision++;
 $('qar-affinity').replaceChildren();$('qar-affinity').disabled=true;
 $('qar-upgrade').replaceChildren();$('qar-upgrade').disabled=true;
 $('qar-calculate').disabled=true;$('qar-share').disabled=true;
 setText('qar-requirements','Choose a weapon to see minimum requirements.');
 resetResult();
};
const safeStats=()=>{
 const value={};
 for(const s of POWER_STATS){
  const n=fields[s].value.trim();
  if(!/^(?:[1-9]|[1-9][0-9])$/.test(n))
   throw new RangeError(s.toUpperCase()+' must be an integer from 1 to 99.');
  value[s]=Number(n);
 }
 return value;
};
const fillSelect=(select,names)=>{
 select.replaceChildren();
 for(const name of names)select.add(new Option(name,name));
 select.disabled=names.length===0;
};
const setStats=values=>{
 for(let i=0;i<POWER_STATS.length;i++)fields[POWER_STATS[i]].value=String(values[i]);
};
if(handoff.stats)setStats(handoff.stats);
else if(effectAttrs)setStats(effectAttrs);
$('qar-twohand').checked=params.get('grip')==='2h';
setText('qar-grip-label',$('qar-twohand').checked?'Two-handed':'One-handed');
disableInputs(true);
sourceButton.disabled=false;
$('qar-demo').disabled=false;
$('qar-load-file').disabled=false;
$('qar-file').disabled=false;

try{
 worker=new Worker(new URL('./ar-workbench-worker.mjs',import.meta.url),{type:'module'});
}catch(error){sourceStatus('This browser cannot start the local calculator: '+error.message,'error');sourceButton.disabled=true;}

const querySearch=term=>{
 if(!dataLoaded)return;
 searchRevision++;clearSelection();
 $('qar-weapon').replaceChildren();$('qar-weapon').disabled=true;
 request({op:'search',term,requestId:searchRevision});
};
const chooseFamily=name=>{
 if(!dataLoaded||!name)return;
 clearSelection();
 familyRevision++;
 request({op:'family',name,requestId:familyRevision});
};
const chooseVariant=name=>{
 if(!dataLoaded||!name)return;
 selectedVariant=name;selectedDescription=null;selectRevision++;
 $('qar-upgrade').replaceChildren();$('qar-upgrade').disabled=true;
 $('qar-calculate').disabled=true;$('qar-share').disabled=true;
 resetResult();
 request({op:'select',name,requestId:selectRevision});
};
const renderCompare=result=>{
 clearReferenceComparison();
 const twoHanded=$('qar-twohand').checked;
 const chosen=twoHanded?result.twoHand:result.oneHand;
 if(!chosen||!Number.isInteger(chosen.total))throw new RangeError('Source did not produce an integer AR.');
 setText('qar-total',chosen.total.toLocaleString('en-US'));
 setText('qar-onehand',result.oneHand.total.toLocaleString('en-US'));
 setText('qar-twohand-total',result.twoHand.total.toLocaleString('en-US'));
 setText('qar-grip-label',twoHanded?'Two-handed':'One-handed');
 setText('qar-result-name',selectedVariant+' · +'+$('qar-upgrade').value);
 const damage=$('qar-damage');damage.replaceChildren();
 const elements=chosen.perElement||[];
 for(const part of elements){
  if(!Number.isFinite(part.displayed)||part.displayed<=0)continue;
  const line=document.createElement('div'),name=document.createElement('span');
  const value=document.createElement('strong');
  line.className='qar-damage-row';
  name.textContent=part.element.charAt(0).toUpperCase()+part.element.slice(1);
  value.textContent=String(part.displayed);
  line.append(name,value);damage.append(line);
 }
 if(!damage.childElementCount){
  const p=document.createElement('p');p.textContent='No positive damage components in source.';damage.append(p);
 }
 const unmet=chosen.missingRequirements||[];
 const damageLink=$('qar-damage-link');
 damageLink.hidden=true;
 $('qar-boss-direct').hidden=true;
 if(sourceKind==='pinned'&&!unmet.length&&elements.some(x=>x.displayed>0)){
  try{
   // Send all five channels, explicitly zeroing absent types (never keep
   // Damage Lab's fictional 500 physical AR default on elemental weapons).
   const context={
    source:AR_CONTEXT_SOURCE,
    weapon:selectedDescription.referenceFamily||$('qar-weapon').value,
    variant:selectedVariant,upgrade:Number($('qar-upgrade').value),
    grip:twoHanded?'2h':'1h',
    stats:POWER_STATS.map(key=>safeStats()[key])
   };
   damageLink.href=createDamageHandoffUrl(location.href,elements,context);
   damageLink.hidden=false;
   // Source-scoped direct Boss links preserve exactly the same AR context.
   for(const [id,link] of bossDirectAnchors)
    link.href=makeBossBloodRouteUrl(damageLink.href,id);
   const sourceRefId=suggestSourcedWeaponBaseBlood(context.weapon);
   const sourceRef=sourceRefId?resolveSourcedWeaponBaseBlood(sourceRefId):null;
   $('qar-boss-source-note').textContent=sourceRef?
    'This weapon has an individually cited innate base Blood Loss reference ('+
    sourceRef.baseBloodBuildup+'). It is NOT confirmed as effective per-hit buildup for '+
    context.variant+' +'+context.upgrade+'. The Boss page requires explicit hit inputs.':
    'No individually cited innate base Blood Loss reference for '+context.weapon+
    '. The Boss page requires a manually confirmed effective per-hit value.';
   $('qar-boss-direct').hidden=false;
   damageLink.title='Continue with '+context.weapon+' · '+context.variant+
    ' · +'+context.upgrade+' · '+context.grip+
    '. Editable URL context is not proof of source accuracy.';
  }catch{
   // Unsupported or ambiguous source components must not produce a link.
   damageLink.hidden=true;
   $('qar-boss-direct').hidden=true;
  }
 }
 const caveats=[];
 if(sourceKind==='demo')caveats.push('FICTIONAL DEMONSTRATION — invented numbers, not Elden Ring weapon AR.');
 else if(sourceKind==='local')caveats.push('Imported local parameters — source and version are not verified.');
 else caveats.push('Pinned community v1.17 reference, not independently game-certified Regulation 1.17.3 AR.');
 if(unmet.length)caveats.push('Minimum attributes not met: '+unmet.join(', ')+'.');
 if(selectedDescription?.scopeFlags?.length)
  caveats.push('Unmodeled mechanics: '+selectedDescription.scopeFlags.join(', ')+'.');
 caveats.push('Nominal AR excludes enemy defenses, buffs, status buildup and motion values.');
 setText('qar-caveat',caveats.join(' '));
 let referenceNote='';
 if(sourceKind==='pinned'){
  try{
   const url=makeTarnishedSameInputUrl({
    weaponName:selectedDescription.referenceFamily,
    affinityId:selectedDescription.referenceAffinityId,
    upgrade:Number($('qar-upgrade').value),stats:safeStats(),twoHanded,
    reinforcement:selectedDescription.referenceReinforcement
   });
   referenceSnapshot={url,localTotal:chosen.total};
   $('qar-reference-link').href=url;
   $('qar-reference-check').hidden=false;
  }catch(error){
   // Unknown source variants must not silently compare to a different weapon.
   referenceNote=' · Exact Tarnished.dev URL unavailable: '+error.message;
  }
 }
 feedback((sourceKind==='demo'?'Fictional example calculated. ':'Reference calculation complete. ')+
  'One-hand '+result.oneHand.total+' · two-hand '+result.twoHand.total+
  (unmet.length?' · unmet requirements: '+unmet.join(', '):'')+referenceNote);
};
const calculate=()=>{
 resetInsights();
 clearReferenceComparison();
 if(!dataLoaded||!selectedDescription)return;
 try{
  const stats=safeStats();
  const upgrade=Number($('qar-upgrade').value);
  if(!selectedDescription.upgradeLevels.includes(upgrade))
   throw new RangeError('This weapon does not supply the chosen upgrade level.');
  compareRevision++;
  feedback('Calculating in this browser…','loading');
  request({op:'compare',requestId:compareRevision,stats,upgrade});
 }catch(error){resetResult();feedback(String(error.message),'error');}
};
worker?.addEventListener('message',event=>{
 const m=event.data||{};
 if(m.op==='error'){
  if(m.phase==='current-reference-benchmark'){
   benchmarkButton.disabled=sourceKind!=='pinned'||!dataLoaded;
   benchmarkStatus.dataset.state='error';
   benchmarkStatus.textContent='Current-version comparison could not run: '+m.message;
   return;
  }
  if(m.phase==='fixed-budget-pair'){
   if(m.requestId===budgetRevision){
    $('qar-budget-status').textContent=m.message;
    $('qar-budget-status').dataset.state='error';
    $('qar-budget-run').disabled=!dataLoaded||!selectedDescription;
   }
   return;
  }
  if(m.phase==='stat-sensitivity'){
   if(m.requestId===investmentRevision)insightStatus('investment','Stat investment unavailable: '+m.message,true);
   return;
  }
  if(m.phase==='upgrade-progression'){
   if(m.requestId===upgradeRevision)insightStatus('upgrades','Upgrade curve unavailable: '+m.message,true);
   return;
  }
  if(m.phase==='rank-variants'&&m.requestId===rankingRevision){
   invalidateRanking();rankingStatus('Ranking unavailable: '+m.message,'error');return;
  }
  if(m.phase==='load'||m.phase==='demo'){
   if(m.requestId!==downloadRevision)return;
   dataLoaded=false;
   $('qar-workspace').hidden=true;
   sourceButton.disabled=false;$('qar-demo').disabled=false;$('qar-load-file').disabled=false;
   sourceStatus(m.message,'error');
   return;
  }
  if(['select','compare','family','search'].includes(m.phase))
   feedback('Could not compute with these source parameters: '+m.message,'error');
  resetResult();return;
 }
 if(m.op==='current-reference-benchmark-result'){
  if(m.requestId!==benchmarkRevision||sourceKind!=='pinned')return;
  benchmarkButton.disabled=false;
  try{renderBenchmark(m.report);}
  catch(error){benchmarkStatus.dataset.state='error';benchmarkStatus.textContent=error.message;}
  return;
 }
 if(m.op==='fixed-budget-pair-result'){
  if(m.requestId!==budgetRevision)return;
  const r=m.result;
  const tbody=$('qar-budget-rows');
  tbody.replaceChildren();
  for(const row of r.rows){
   const tr=document.createElement('tr');
   for(const value of [POWER_STATS.map(k=>row.stats[k]).join(' / '),row.total,(row.gain>0?'+':'')+row.gain,row.moved]){
    const td=document.createElement('td');td.textContent=String(value);tr.append(td);
   }
   tbody.append(tr);
  }
  $('qar-budget-results').hidden=!r.rows.length;
  $('qar-budget-status').textContent=sourcePrefix()+(r.mode==='bounded'?'Bounded search (not guaranteed globally optimal). ':r.mode==='exact'?'Exact five-stat search. ':r.mode==='infeasible'?'No legal five-stat allocation at this budget. ':'Exact pair search. ')+r.eligible+' of '+r.evaluated+' evaluated splits meet requirements. Baseline AR '+r.baselineTotal+'. '+(r.rows.length?'Showing up to five best evaluated legal splits.':'No eligible split.');
  $('qar-budget-status').dataset.state='ready';
  $('qar-budget-run').disabled=!dataLoaded||!selectedDescription;
  return;
 }
 if(m.op==='stat-sensitivity-result'){
  if(m.requestId!==investmentRevision)return;
  try{renderInvestment(m.result);}
  catch(error){$('qar-investment-results').hidden=true;insightStatus('investment',error.message,true)}
  return;
 }
 if(m.op==='upgrade-progression-result'){
  if(m.requestId!==upgradeRevision)return;
  try{renderUpgrades(m.result);}
  catch(error){$('qar-upgrades-results').hidden=true;insightStatus('upgrades',error.message,true)}
  return;
 }
 if(m.op==='ranked-variants'){
  if(m.requestId!==rankingRevision)return;
  try{renderRanking(m.result);}catch(e){invalidateRanking();rankingStatus(e.message,'error');}
  return;
 }
 if(m.op==='cleared'){
  resetBenchmark();
  dataLoaded=false;selectedVariant='';selectedDescription=null;sourceKind='';
  $('qar-workspace').hidden=true;
  $('qar-rank-panel').hidden=true;invalidateRanking();
  sourceStatus('Cleared. Select a source to begin again.');
  return;
 }
 if(m.op==='loaded'){
  if(m.requestId!==downloadRevision)return;
  resetBenchmark();
  dataLoaded=true;
  benchmarkButton.disabled=sourceKind!=='pinned';
  sourceButton.disabled=false;$('qar-demo').disabled=false;$('qar-load-file').disabled=false;
  $('qar-workspace').hidden=false;
  $('qar-rank-panel').hidden=false;invalidateRanking();
  rankingStatus('Source loaded. Enter a weapon group and run the AR ranking.');
  $('qar-search').disabled=false;
  for(const s of POWER_STATS)fields[s].disabled=false;
  $('qar-twohand').disabled=false;
  sourceStatus((sourceKind==='demo'?'FICTIONAL DEMO — NOT GAME DATA. ':sourceKind==='pinned'?'Pinned public v1.17 data ready. ':'Local JSON ready (unverified). ')+
   m.count.toLocaleString('en-US')+' exact source weapon/affinity entries are available.');
  let chosen=handoff.weapon||'Uchigatana';
  if(sourceKind==='demo'&&!handoff.weapon)chosen='Fictional';
  if(sourceKind==='local'&&!handoff.weapon)chosen='';
  $('qar-search').value=chosen;
  searchPreference=handoff.weapon||'';
  querySearch(chosen);
  return;
 }
 if(m.op==='search-results'){
  if(m.requestId!==searchRevision)return;
  fillSelect($('qar-weapon'),m.result.names);
  setText('qar-matches',m.result.matches+' matches; first '+m.result.names.length+' shown. Search by weapon to narrow the list.');
  if(m.result.names.length){
   if(strictDraft&&!userExplicitSelection&&!m.result.names.includes(searchPreference)){feedback('Saved draft weapon not found exactly in this source. Choose a weapon manually; no substitute is calculated.','error');return;}
   const preferred=m.result.names.includes(searchPreference)?searchPreference:
    m.result.names.includes($('qar-search').value)?$('qar-search').value:m.result.names[0];
   $('qar-weapon').value=preferred;
   chooseFamily(preferred);
  }else{
   feedback('No exact weapon variants match this search. Try another weapon name.','error');
  }
  return;
 }
 if(m.op==='family-results'){
  if(m.requestId!==familyRevision)return;
  if(!m.result.found){feedback('No exact source weapon family matched this selection.','error');return;}
  fillSelect($('qar-affinity'),m.result.names);
  if(strictDraft&&!userExplicitSelection&&params.has('variant')&&(!returnVariant||!m.result.names.includes(returnVariant))){feedback('Saved draft variant unavailable for this weapon. Select an exact source affinity manually.','error');return;}
  const chosen=!userExplicitSelection&&returnVariant&&
   m.result.names.includes(returnVariant)?returnVariant:
   m.result.names.includes(searchPreference)?searchPreference:
   m.result.names.includes($('qar-weapon').value)?$('qar-weapon').value:
   m.result.defaultName;
  $('qar-affinity').value=chosen;
  chooseVariant(chosen);
  return;
 }
 if(m.op==='selected'){
  if(m.requestId!==selectRevision)return;
  selectedDescription=m.description;
  const levels=m.description.upgradeLevels||[];
  fillSelect($('qar-upgrade'),levels.map(String));
  const preference=handoff.upgrade;
  if(strictDraft&&!userExplicitSelection&&params.has('upgrade')&&(preference===null||!levels.includes(preference))){feedback('Saved draft upgrade is not supported by this variant. Select the affinity again to choose a legal upgrade.','error');selectedDescription=null;return;}
  if(!userExplicitSelection&&preference!==null&&levels.includes(preference))
   $('qar-upgrade').value=String(preference);
  else if(levels.includes(0))$('qar-upgrade').value='0';
  setText('qar-requirements',
   'Minimum requirements: '+POWER_STATS.map(s=>s.toUpperCase()+' '+m.description.requirements[s]).join(' · ')+
   ' · source-supported reinforcement +0 to +'+Math.max(...levels)+
   (m.description.scopeFlags.length?' · '+m.description.scopeFlags.join(', '):''));
  $('qar-calculate').disabled=false;$('qar-share').disabled=false;
  resetInsights();
  calculate();
  return;
 }
 if(m.op==='compared'){
  if(m.requestId!==compareRevision)return;
  try{renderCompare(m.result);}catch(error){feedback(error.message,'error');resetResult();}
 }
});
benchmarkButton.addEventListener('click',()=>{
 if(!dataLoaded||sourceKind!=='pinned')return;
 try{
  benchmarkButton.disabled=true;
  benchmarkStatus.dataset.state='loading';
  benchmarkStatus.textContent='Comparing all 14 explicitly documented published AR references against the currently loaded older source…';
  benchmarkTable.hidden=true;
  request({op:'current-reference-benchmark',requestId:++benchmarkRevision});
 }catch(error){benchmarkStatus.dataset.state='error';benchmarkStatus.textContent=error.message;benchmarkButton.disabled=false;}
});
sourceButton.addEventListener('click',async()=>{
 resetBenchmark();
 if(!worker)return;
 const revision=++downloadRevision;
 controller?.abort();controller=new AbortController();
 sourceKind='pinned';dataLoaded=false;clearSelection();
 $('qar-rank-panel').hidden=true;invalidateRanking();
 $('qar-workspace').hidden=true;
 sourceButton.disabled=true;
 sourceStatus('Downloading and verifying the pinned public v1.17 JSON in this browser…','loading');
 try{
  const {text,summary}=await downloadV117Source(fetch,{signal:controller.signal});
  if(revision!==downloadRevision)return;
  sourceStatus('Checked '+summary.entries+' source records; preparing local calculator…','loading');
  request({op:'load',requestId:revision,text,version:'1.17',reference:V117_PROVENANCE});
 }catch(error){
  if(revision!==downloadRevision)return;
  sourceButton.disabled=false;
  sourceStatus('Unable to load the public source: '+error.message+'. Use a local JSON file as fallback.','error');
 }
});
$('qar-load-file').addEventListener('click',async()=>{
 resetBenchmark();
 const file=$('qar-file').files?.[0];
 if(!file){sourceStatus('Select a .json file before importing.','error');return;}
 if(file.size>16_000_000){sourceStatus('The local JSON exceeds the 16 MB limit.','error');return;}
 const revision=++downloadRevision;controller?.abort();
 sourceKind='local';dataLoaded=false;clearSelection();
 $('qar-rank-panel').hidden=true;invalidateRanking();$('qar-workspace').hidden=true;
 sourceStatus('Reading local JSON into the browser worker…','loading');
 try{
  const text=await file.text();
  if(revision!==downloadRevision)return;
  request({op:'load',requestId:revision,text,version:'local-unverified',
   reference:'User-provided local JSON; rights and game accuracy not validated'});
 }catch(error){if(revision===downloadRevision)sourceStatus(error.message,'error');}
});
$('qar-demo').addEventListener('click',()=>{
 resetBenchmark();
 downloadRevision++;controller?.abort();
 sourceKind='demo';dataLoaded=false;clearSelection();
 $('qar-rank-panel').hidden=true;invalidateRanking();$('qar-workspace').hidden=true;
 sourceStatus('Starting fictional demonstration…','loading');
 request({op:'demo',requestId:downloadRevision});
});
$('qar-search').addEventListener('input',()=>{
 searchPreference='';userExplicitSelection=true;
 querySearch($('qar-search').value.trim());
});
$('qar-weapon').addEventListener('change',()=>{
 searchPreference='';userExplicitSelection=true;chooseFamily($('qar-weapon').value);
});
$('qar-affinity').addEventListener('change',()=>{
 searchPreference='';userExplicitSelection=true;chooseVariant($('qar-affinity').value);
});
$('qar-upgrade').addEventListener('change',()=>{userExplicitSelection=true;calculate();});
$('qar-twohand').addEventListener('change',()=>{setText('qar-grip-label',$('qar-twohand').checked?'Two-handed':'One-handed');calculate();});
for(const s of POWER_STATS)fields[s].addEventListener('change',calculate);
for(const s of POWER_STATS)fields[s].addEventListener('input',()=>{
 resetInsights();clearReferenceComparison();invalidateRanking();
});
$('qar-twohand').addEventListener('change',invalidateRanking);
for(const id of ['qar-rank-search','qar-rank-regular','qar-rank-somber'])
 $(id).addEventListener('input',invalidateRanking);
$('qar-rank-affinity').addEventListener('change',invalidateRanking);
$('qar-rank-track').addEventListener('change',invalidateRanking);
$('qar-rank-all').addEventListener('change',invalidateRanking);
$('qar-rank-wieldable').addEventListener('change',invalidateRanking);
$('qar-rank-order').addEventListener('change',invalidateRanking);
$('qar-rank-more').addEventListener('click',renderRankingPage);
$('qar-rank-run').addEventListener('click',rankWeaponVariants);
for(const id of ['qar-budget-origin','qar-budget-first','qar-budget-second','qar-budget-all'])
 $(id).addEventListener('change',invalidateBudget);
$('qar-budget-run').addEventListener('click',()=>{
 invalidateBudget();
 if(!dataLoaded||!selectedDescription)return;
 try{
  const stats=safeStats(),upgrade=Number($('qar-upgrade').value);
  if(!selectedDescription.upgradeLevels.includes(upgrade))throw new RangeError('Choose a supported upgrade.');
  $('qar-budget-run').disabled=true;
  $('qar-budget-status').textContent='Searching legal stat allocations locally…';
  request({op:'fixed-budget-pair',requestId:budgetRevision,stats,allFive:$('qar-budget-all').checked,origin:$('qar-budget-origin').value,first:$('qar-budget-first').value,second:$('qar-budget-second').value,upgrade,twoHanded:$('qar-twohand').checked});
 }catch(error){
  $('qar-budget-status').textContent=error.message;
  $('qar-budget-status').dataset.state='error';
  $('qar-budget-run').disabled=false;
 }
});
$('qar-rank-csv').addEventListener('click',()=>{
 if(!rankedResult||!rankedResult.rows.length)return;
 try{
  const sourceLabel=sourceKind==='pinned'?V117_PROVENANCE:
   sourceKind==='demo'?'FICTIONAL QA ONLY — NOT GAME DATA':
   'User-imported local JSON — version and rights unverified';
  const csv=rankingToCsv(rankedResult,{sourceLabel});
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='elden-ring-reference-ar-ranking.csv';
  document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
  rankingStatus('CSV exported from the displayed ranking, including version and provenance.');
 }catch(error){rankingStatus(error.message,'error');}
});
$('qar-calculate').addEventListener('click',calculate);
$('qar-investment-run').addEventListener('click',calculateInvestment);
$('qar-upgrades-run').addEventListener('click',calculateUpgradeCurve);
$('qar-reference-value').addEventListener('input',()=>{
 $('qar-reference-status').dataset.state='ready';
 $('qar-reference-status').textContent='Reference AR edited — compare again. This value is entered by you, not read automatically.';
});
$('qar-reference-compare').addEventListener('click',()=>{
 if(!referenceSnapshot||sourceKind!=='pinned')return;
 try{
  const comparison=compareUserEnteredReferenceAr(referenceSnapshot.localTotal,$('qar-reference-value').value);
  const difference=comparison.difference;
  $('qar-reference-status').dataset.state=comparison.matched?'ready':'error';
  $('qar-reference-status').textContent=(comparison.matched?
   'MATCH — your entered Tarnished.dev AR equals this result (difference 0). ':
   'DIFFERENCE — our AR minus your entered Tarnished.dev AR = '+(difference>0?'+':'')+difference+'. ')+
   'This is a manual, self-entered comparison, not an independently verified external observation.';
 }catch(error){
  $('qar-reference-status').dataset.state='error';
  $('qar-reference-status').textContent=error.message;
 }
});
$('qar-share').addEventListener('click',async()=>{
 if(!selectedDescription)return;
 try{
  const stats=safeStats();
  const query=new URLSearchParams();
  query.set('weapon',selectedVariant);
  query.set('player',POWER_STATS.map(s=>stats[s]).join(','));
  query.set('upgrade',$('qar-upgrade').value);
  query.set('grip',$('qar-twohand').checked?'2h':'1h');
  const url=location.origin+location.pathname+'?'+query;
  await navigator.clipboard.writeText(url);
  feedback('Build link copied. Opening the link still requires loading the source in the recipient browser.');
 }catch(error){feedback('Could not copy the URL: '+error.message,'error');}
});
window.addEventListener('beforeunload',()=>controller?.abort(),{once:true});
