import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {comparePublicSlashSourceSnapshots} from
 '../scripts/check-v117-public-slash-controls.mjs';
const hits=[294,298,389,526];
const rows=(physical,slash=false)=>[
 {id:'Physical Defense',value:String(physical),valid:true},
 {id:'Magic Defense',value:'100',valid:true},
 {id:'Fire Defense',value:'100',valid:true},
 {id:'Lightning Defense',value:'100',valid:true},
 {id:'Holy Defense',value:'100',valid:true},
 ...(slash?[{id:'Slash Defense',value:slash===true?'100':'150',valid:true}]:[])
];
const mock=(pass,status='NO_EDITABLE_INDEPENDENT_SLASH_DEFENSE_CONTROL_OBSERVED')=>({
 pass,reference:'Tarnished.dev PUBLIC v1.17',analysis:{
  sourceVersion:'Elden Ring Version: v1.17',status,
  weaponSelectionConfirmed:true,
  statChanges:[{ok:true},{ok:true}],
  actualMoveSelection:Array.from({length:4},()=>({selected:true})),
  sourceBaseline:{genericPhysical:100,fields:rows(100),fiveHitColumns:[...hits],
   slashEditableControls:[]},
  sourceGenericPhysical150:{genericPhysical:150,actualKeyboardEdit:{ok:true},
   fields:rows(150),fiveHitColumns:[...hits]},
  independentSlash150:null,
  resultRowsRecordedFromLiveSite:true,rightsAndPublicationApproved:false
 }
});
test('two independent pass markers must agree source public no-Slash-input observability',()=>{
 const r=comparePublicSlashSourceSnapshots(mock(1),mock(2));
 assert.equal(r.independentBrowserSessions,2);
 assert.equal(r.editableSlashControlPresent,false);
 assert.equal(r.observedSlash150Hits,null);
 assert.deepEqual(r.observedBaselineHits,hits);
 assert.deepEqual(r.sourceDefenseFieldNames,rows(100).map(x=>x.id));
 assert.match(r.note,/Generic Physical Defense 150 is NOT Slash 150/);
 assert.equal(r.sameInputSlash150ParityEstablished,false);
 assert.equal(r.actualGameClientValidation,false);
 assert.equal(r.rightsAndPublicationApproved,false);
});
test('missing or misidentified independent Chrome sessions reject even if numbers match',()=>{
 assert.throws(()=>comparePublicSlashSourceSnapshots(mock(1),mock(1)));
 assert.throws(()=>comparePublicSlashSourceSnapshots(mock(2),mock(1)));
 const a=mock(1);a.reference='some other website';
 assert.throws(()=>comparePublicSlashSourceSnapshots(a,mock(2)));
});
test('stale site, failed input, missing damage rows or altered source readout cannot be accepted',()=>{
 for(const tweak of [
  x=>x.analysis.sourceVersion='Elden Ring Version: v1.18',
  x=>x.analysis.statChanges[0].ok=false,
  x=>x.analysis.sourceBaseline.fiveHitColumns=[294,298,389],
  x=>x.analysis.sourceGenericPhysical150.fiveHitColumns=[294,NaN,389,526],
  x=>x.analysis.sourceBaseline.fields=[{id:'Slash Defense',value:'100'}],
  x=>x.analysis.sourceGenericPhysical150.actualKeyboardEdit.ok=false,
  x=>x.analysis.actualMoveSelection[1].selected=false,
  x=>x.analysis.rightsAndPublicationApproved=true
 ]){
  const a=mock(1);tweak(a);
  assert.throws(()=>comparePublicSlashSourceSnapshots(a,mock(2)));
 }
});
test('two source sessions must agree on actual result rows, not merely a status string',()=>{
 const a=mock(1);a.analysis.sourceGenericPhysical150.fiveHitColumns[0]=263;
 assert.throws(()=>comparePublicSlashSourceSnapshots(a,mock(2)),/disagree/);
});
test('source cannot be called Slash150-read when no independently editable input was shown',()=>{
 const a=mock(1),b=mock(2);
 a.analysis.independentSlash150={fourHitNumbers:[263,267,349,479]};
 assert.throws(()=>comparePublicSlashSourceSnapshots(a,b));
 a.analysis.independentSlash150=null;
 a.analysis.sourceBaseline.slashEditableControls=[{id:'Slash Defense',value:'100'}];
 assert.throws(()=>comparePublicSlashSourceSnapshots(a,b));
});
test('genuine two-browser Slash source experiment needs exact visible Slash Defense field and two matching 4-hit outputs',()=>{
 const a=mock(1),b=mock(2);
 for(const x of [a,b]){
  x.analysis.status='INDEPENDENT_VS_SLASH_150_UI_OBSERVED__OUTPUTS_NOT_MODEL_CERTIFIED';
  x.analysis.sourceBaseline.slashEditableControls=[{id:'VS Slash',value:'100'},
   {id:'Slash Dmg Negation',value:'0.000'}];
  x.analysis.independentSlash150={actualVisibleSlashControl:[{id:'VS Slash',value:'150'},
   {id:'Slash Dmg Negation',value:'0.000'}],
   actualKeyboardEdit:{ok:true},explicitTableReopen:{hide:true,show:true},
   fourHitNumbers:[263,267,349,479]};
 }
 const r=comparePublicSlashSourceSnapshots(a,b);
 assert.deepEqual(r.observedSlash150Hits,[263,267,349,479]);
 assert.equal(r.editableSlashControlPresent,true);
 assert.equal(r.sameInputSlash150ParityEstablished,false,
  'Even two source reads cannot certify current game or model parity without analysis');
 b.analysis.independentSlash150.fourHitNumbers[0]=264;
 assert.throws(()=>comparePublicSlashSourceSnapshots(a,b),/disagree/);
});
test('actual PR workflow requires TWO fresh Chromium sessions and reserves no invented site goldens',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
 const probe=read('scripts/probe-v117-public-slash-control.mjs');
 const yml=read('.github/workflows/v117-public-slash-controls.yml');
 assert.match(yml,/pass: \[1, 2\]/);
 assert.match(yml,/needs: observe/);
 assert.match(yml,/node scripts\/check-v117-public-slash-controls.mjs/);
 assert.match(probe,/if\(sourceVsSlash&&sourceSlashNegation/);
 assert.match(probe,/NO_EDITABLE_INDEPENDENT_SLASH_DEFENSE_CONTROL_OBSERVED/);
 assert.match(probe,/keyboard\('VS Slash',150\)/);
 assert.match(probe,/resultRowsRecordedFromLiveSite:true/);
 assert.doesNotMatch(probe,/sourceHitsVerified:\s*true/);
});
