import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compareV117NegationSensitivity}
 from '../scripts/check-v117-slash-negation-sensitivity.mjs';
const hits=[294,298,389,526];
function fixture(pass){
 return {pass,reference:'Tarnished.dev PUBLIC v1.17',analysis:{
  status:'FRESH_CHROMIUM_FIRST_TABLE_SLASH_NEGATION_RAW_0_5_HITS_CAPTURED',
  sourceVersion:'Elden Ring Version: v1.17',
  weaponConfirmed:true,
  clickedFirstShowTable:true,
  tableBeforeClick:false,
  sourceReferenceOnly:true,
  gameClientParityCertified:false,
  stats:[{ok:true},{ok:true}],
  selectedMoves:['1-Handed R1 1','1-Handed R1 2','1-Handed R2 1',
   '1-Handed Charged R2 1'].map(name=>({name,ok:true})),
  negationInputChange:{found:true,valid:true,old:'0.000',value:'0.500'},
  inputBeforeFirstTable:{
   renderedOutputBeforeClick:false,
   inputs:[
    {id:'Physical Defense',value:'100',valid:true},
    {id:'VS Slash',value:'100',valid:true,label:'Slash Def.'},
    {id:'Slash Dmg Negation',value:'0.5',valid:true,label:'Slash Neg.'}
   ]
  },
  afterFirstTable:{finalControls:[
   {id:'VS Slash',value:'100'},
   {id:'Slash Dmg Negation',value:'0.5'}
  ]},
  visibleReferenceHits:[...hits]
 }};
}
test('two actual first-render site snapshots can validate source display only, not raw input units or game accuracy',()=>{
 const data=compareV117NegationSensitivity(fixture(1),fixture(2));
 assert.equal(data.independentChromeSessions,2);
 assert.equal(data.sourceRawSlashNegationInput,0.5);
 assert.equal(data.sourceRawSlashNegationUnitsVerified,false);
 assert.equal(data.sourceEnemySlashDefense,100);
 assert.deepEqual(data.sourceObservedFourHits,hits);
 assert.deepEqual(data.sourceDisplayedHitDeltas,[0,0,0,0]);
 assert.equal(data.sourceInputToOutputCausalityVerified,false);
 assert.equal(data.gameClientDamageValidated,false);
 assert.equal(data.seoIndexApproved,false);
});
test('two browser sessions must be distinct and sample the same version and exactly same four move names',()=>{
 assert.throws(()=>compareV117NegationSensitivity(fixture(1),fixture(1)));
 assert.throws(()=>compareV117NegationSensitivity(fixture(2),fixture(1)));
 const b=fixture(2);b.analysis.selectedMoves[0].name='Some Other Attack';
 assert.throws(()=>compareV117NegationSensitivity(fixture(1),b));
});
test('invalid or missing source UI negation input prevents any displayed-site conclusion',()=>{
 for(const change of [
  x=>x.analysis.negationInputChange.found=false,
  x=>x.analysis.negationInputChange.old='0.5',
  x=>x.analysis.inputBeforeFirstTable.inputs[2].value='50',
  x=>x.analysis.inputBeforeFirstTable.inputs[2].valid=false,
  x=>x.analysis.afterFirstTable.finalControls[1].value='0.000',
  x=>x.analysis.inputBeforeFirstTable.renderedOutputBeforeClick=true,
  x=>x.analysis.tableBeforeClick=true,
  x=>x.analysis.clickedFirstShowTable=false,
  x=>x.analysis.sourceVersion='Elden Ring Version: v1.18',
  x=>x.analysis.gameClientParityCertified=true,
  x=>x.analysis.visibleReferenceHits=[294,298,389],
  x=>x.analysis.visibleReferenceHits=[294,Infinity,389,526]
 ]){
  const a=fixture(1);change(a);
  assert.throws(()=>compareV117NegationSensitivity(a,fixture(2)));
 }
});
test('two site observations with divergent hit numbers cannot be merged into a synthetic golden',()=>{
 const a=fixture(1),b=fixture(2);b.analysis.visibleReferenceHits[1]=297;
 assert.throws(()=>compareV117NegationSensitivity(a,b),/disagree/);
});
test('real source workflow triggers only two public source observations with explicit consent to no game certification',()=>{
 const probe=readFileSync(new URL('../scripts/probe-v117-slash-negation-sensitivity.mjs',import.meta.url),'utf8');
 const yaml=readFileSync(new URL('../.github/workflows/v117-slash-negation-sensitivity.yml',import.meta.url),'utf8');
 assert.match(yaml,/pass: \[1, 2\]/);
 assert.match(yaml,/needs: observe/);
 assert.match(yaml,/node scripts\/check-v117-slash-negation-sensitivity.mjs/);
 assert.match(probe,/keyboard\('Slash Dmg Negation',0\.5\)/);
 assert.match(probe,/button\('Show Table'\)/);
 assert.match(probe,/gameClientParityCertified:false/);
});
