#!/usr/bin/env node
/**
 * Validate the TWO separate public website Chrome snapshots for the real
 * presence or absence of an editable Slash Defense input.
 *
 * Finding no field is a successful, limited DOM *observability* result,
 * NEVER a verification of physical/Slash damage effects or game-client parity.
 */
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const fail=m=>{throw Error('Source Slash control consensus rejected: '+m)};
const finiteHits=xs=>Array.isArray(xs)&&xs.length===4&&
 xs.every(x=>Number.isSafeInteger(x)&&x>=0&&x<=5000);
export function comparePublicSlashSourceSnapshots(one,two){
 if(!one||!two||one.pass!==1||two.pass!==2||
  one.reference!=='Tarnished.dev PUBLIC v1.17'||
  two.reference!=='Tarnished.dev PUBLIC v1.17')
  fail('Expected exactly two separately marked v1.17 public browser sessions');
 const a=one.analysis,b=two.analysis;
 if(!a||!b||a.status!==b.status||
  a.sourceVersion!=='Elden Ring Version: v1.17'||
  b.sourceVersion!=='Elden Ring Version: v1.17')
  fail('Browser observations missing, mismatched, or not v1.17');
 for(const [label,r] of [['pass 1',a],['pass 2',b]]){
  if(!r.weaponSelectionConfirmed||
   r.statChanges?.length!==2||
   r.statChanges.some(x=>x.ok!==true)||
   r.actualMoveSelection?.length!==4||
   r.actualMoveSelection.some(x=>x.selected!==true)||
   r.sourceBaseline?.genericPhysical!==100||
   r.sourceGenericPhysical150?.genericPhysical!==150||
   r.sourceGenericPhysical150?.actualKeyboardEdit?.ok!==true)
   fail(label+' weapon, four moves, stats or generic Physical 100→150 not actually confirmed');
  const fields=r.sourceBaseline?.fields;
  if(!Array.isArray(fields)||!fields.some(x=>x.id==='Physical Defense'&&x.value==='100')||
   !r.sourceGenericPhysical150?.fields?.some(x=>x.id==='Physical Defense'&&x.value==='150'))
   fail(label+' missing real source Physical Defense input');
  if(!finiteHits(r.sourceBaseline?.fiveHitColumns)||
   !finiteHits(r.sourceGenericPhysical150?.fiveHitColumns))
   fail(label+' did not observe four positive finite site damage hits');
  if(r.resultRowsRecordedFromLiveSite!==true||
   r.rightsAndPublicationApproved!==false)
   fail(label+' source readout not properly scoped');
 }
 const status=a.status;
 const valid=['NO_EDITABLE_INDEPENDENT_SLASH_DEFENSE_CONTROL_OBSERVED',
  'AMBIGUOUS_SLASH_CONTROL__NO_TRUSTED_SLASH_150_CHANGE',
  'INDEPENDENT_VS_SLASH_150_UI_OBSERVED__OUTPUTS_NOT_MODEL_CERTIFIED',
  'INDEPENDENT_VS_SLASH_150_FRESH_TABLE_OBSERVED__NO_GAME_CERTIFICATION'];
 if(!valid.includes(status))fail('Unrecognized source control status: '+status);
 if(JSON.stringify(a.sourceBaseline.fiveHitColumns)!==
    JSON.stringify(b.sourceBaseline.fiveHitColumns)||
  JSON.stringify(a.sourceGenericPhysical150.fiveHitColumns)!==
    JSON.stringify(b.sourceGenericPhysical150.fiveHitColumns))
  fail('Four live result columns disagree between independent Chrome sessions');
 if(status==='NO_EDITABLE_INDEPENDENT_SLASH_DEFENSE_CONTROL_OBSERVED'){
  if(a.sourceBaseline.slashEditableControls?.length!==0||
     b.sourceBaseline.slashEditableControls?.length!==0||
     a.independentSlash150!==null||b.independentSlash150!==null)
   fail('Cannot call Slash control absent when an input or Slash150 run was recorded');
 }else if(status==='INDEPENDENT_VS_SLASH_150_UI_OBSERVED__OUTPUTS_NOT_MODEL_CERTIFIED'||
  status==='INDEPENDENT_VS_SLASH_150_FRESH_TABLE_OBSERVED__NO_GAME_CERTIFICATION'){
  for(const r of [a,b]){
   if(r.sourceBaseline.slashEditableControls?.filter(x=>x.id==='VS Slash'&&x.value==='100').length!==1||
      !r.sourceBaseline.slashEditableControls?.some(x=>x.id==='Slash Dmg Negation'&&Number(x.value)===0)||
      !r.independentSlash150?.actualVisibleSlashControl?.some(x=>x.id==='VS Slash'&&x.value==='150')||
      !r.independentSlash150?.actualVisibleSlashControl?.some(x=>x.id==='Slash Dmg Negation'&&Number(x.value)===0)||
      r.independentSlash150?.actualKeyboardEdit?.ok!==true||
      !finiteHits(r.independentSlash150?.fourHitNumbers))
    fail('Attempted Slash150 result missing actual editable source control/row evidence');
  }
  if(JSON.stringify(a.independentSlash150.fourHitNumbers)!==
     JSON.stringify(b.independentSlash150.fourHitNumbers))
   fail('Slash150 source results disagree between independent Chrome sessions');
 }else{
  if(a.independentSlash150!==null||b.independentSlash150!==null)
   fail('Ambiguous source controls cannot generate Slash150 data');
 }
 if(status==='INDEPENDENT_VS_SLASH_150_FRESH_TABLE_OBSERVED__NO_GAME_CERTIFICATION'){
  for(const [name,r] of [['pass1',a],['pass2',b]]){
   const p=r.independentSlash150FreshFirstRender;
   if(!p||p.status!=='SOURCE_NEW_TABLE_CLICKED_AFTER_SLASH_150'||
    p.initialTableClick!==true||p.existingTableWasAlreadyOpen!==false||
    p.sourceVersion!=='Elden Ring Version: v1.17'||
    p.weaponConfirmed!==true||
    p.moves?.length!==4||p.moves.some(x=>x.ok!==true)||
    p.statChanges?.length!==2||p.statChanges.some(x=>x.ok!==true)||
    !p.preRenderControls?.buttonLabels?.includes('Show Table')||
    !p.preRenderControls?.fields?.some(x=>x.id==='VS Slash'&&x.value==='150'&&x.valid===true)||
    !p.preRenderControls?.fields?.some(x=>x.id==='Physical Defense'&&x.value==='100'&&x.valid===true)||
    !p.preRenderControls?.fields?.some(x=>x.id==='Slash Dmg Negation'&&Number(x.value)===0)||
    !p.confirmedRenderedControls?.some(x=>x.id==='VS Slash'&&x.value==='150')||
    !finiteHits(p.fourHitNumbers))
    fail(name+' fresh pre-table Slash150 source controls or observed hits missing');
  }
  if(JSON.stringify(a.independentSlash150FreshFirstRender.fourHitNumbers)!==
   JSON.stringify(b.independentSlash150FreshFirstRender.fourHitNumbers))
   fail('Two fresh Slash150 first-result site tables DISAGREE');
 }
 return{
  status,
  independentBrowserSessions:2,
  source:'Tarnished.dev PUBLIC v1.17 real DOM, not game client',
  observedBaselineHits:a.sourceBaseline.fiveHitColumns,
  observedGenericPhysical150Hits:a.sourceGenericPhysical150.fiveHitColumns,
  sourceDefenseFieldNames:a.sourceBaseline.fields.map(x=>x.id),
  editableSlashControlPresent:status==='INDEPENDENT_VS_SLASH_150_UI_OBSERVED__OUTPUTS_NOT_MODEL_CERTIFIED',
  exactSourceInputId:(status==='INDEPENDENT_VS_SLASH_150_UI_OBSERVED__OUTPUTS_NOT_MODEL_CERTIFIED'||status==='INDEPENDENT_VS_SLASH_150_FRESH_TABLE_OBSERVED__NO_GAME_CERTIFICATION')?'VS Slash':null,
  sourceTableExplicitlyReopened:status==='INDEPENDENT_VS_SLASH_150_UI_OBSERVED__OUTPUTS_NOT_MODEL_CERTIFIED'?
   Boolean(a.independentSlash150.explicitTableReopen?.show&&b.independentSlash150.explicitTableReopen?.show):false,
  observedSlash150Hits:status==='INDEPENDENT_VS_SLASH_150_UI_OBSERVED__OUTPUTS_NOT_MODEL_CERTIFIED'||
   status==='INDEPENDENT_VS_SLASH_150_FRESH_TABLE_OBSERVED__NO_GAME_CERTIFICATION'?
   a.independentSlash150.fourHitNumbers:null,
  freshSourceSlash150FirstRenderConfirmed:status==='INDEPENDENT_VS_SLASH_150_FRESH_TABLE_OBSERVED__NO_GAME_CERTIFICATION',
  freshSourceSlash150Hits:status==='INDEPENDENT_VS_SLASH_150_FRESH_TABLE_OBSERVED__NO_GAME_CERTIFICATION'?
   a.independentSlash150FreshFirstRender.fourHitNumbers:null,
  sameInputSlash150ParityEstablished:false,
  actualGameClientValidation:false,
  rightsAndPublicationApproved:false,
  note:status==='INDEPENDENT_VS_SLASH_150_FRESH_TABLE_OBSERVED__NO_GAME_CERTIFICATION'?
   'Two independent new Chromium pages explicitly set source VS Slash 150 BEFORE the FIRST Show Table click and recorded four live hits under generic Physical100 / Slash Negation0. This is source-UI output evidence, not in-game damage or proof of the website internal formula.':
   status==='NO_EDITABLE_INDEPENDENT_SLASH_DEFENSE_CONTROL_OBSERVED'?
   'Two independent public Chrome sessions found no independent visible slash field; no equal-input source sample can be asserted.':
   'Post-table source control changes are observed, but without a fresh first-table render they are not independent same-input damage evidence.'
 };
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const load=async pass=>JSON.parse(await readFile(
  resolve('.audit/v117-slash-control-damage-pass-'+pass+'.json'),'utf8'));
 const result=comparePublicSlashSourceSnapshots(await load(1),await load(2));
 await mkdir(resolve('.audit'),{recursive:true});
 await writeFile(resolve('.audit/v117-public-slash-control-consensus.json'),
  JSON.stringify(result,null,2)+'\n');
 console.log('[V117 TWO CHROME REAL SLASH CONTROL CONSENSUS] '+JSON.stringify(result));
}
