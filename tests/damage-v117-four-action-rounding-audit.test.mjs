import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {auditV117FourActionRounding}
 from '../public/src/damage-v117-four-action-rounding-audit.mjs';
import {calculateManualDamage,ENEMY_TYPES}
 from '../public/src/damage-reference-model.mjs';
import {V117_UCHI_R1_1_REFERENCE}
 from '../public/src/v117-damage-uchi-first-r1.mjs';
import {V117_FOUR_UCHI_ACTIONS,V117_FOUR_ACTIONS_SCENE}
 from '../public/src/v117-four-uchi-real-moves.mjs';
import {V117_FRESH_SLASH150_SOURCE}
 from '../public/src/v117-fresh-slash150-site-goldens.mjs';
const actualReference=[294,298,389,526];
const localUnobservedSlash150=[263,267,349,479];

test('four archived results reproduce under effective SLASH defense 100, not assumed GENERIC Physical defense',()=>{
 const a=auditV117FourActionRounding();
 assert.equal(a.status,'FOUR_ARCHIVED_SOURCE_DISPLAY_MATCHES_UNDER_SLASH_100__CAUSALITY_UNPROVEN');
 assert.equal(a.sourceComparable,true);
 assert.equal(a.effectiveDefenseChannel,'slash');
 assert.equal(a.effectiveDefenseValue,100);
 assert.equal(a.scene.attackPhysicalType,'slash');
 assert.deepEqual(a.rows.map(x=>x.publishedSiteHit),actualReference);
 assert.deepEqual(a.rows.map(x=>x.stagedModelDisplayedInteger),actualReference);
 assert.deepEqual(a.rows.map(x=>x.manualModelDisplayedInteger),[294,297,389,526]);
 assert.deepEqual(a.rows.map(x=>x.stagedIntegerAttack),[376,380,470,602]);
 assert.deepEqual(a.rows.map(x=>x.motionValue),[100,101,125,160]);
 assert.equal(a.continuousRoundedMatches,3);
 assert.equal(a.stagedRoundedMatches,4);
 assert.equal(a.numberOfRecordedActions,4);
 assert.equal(a.scene.sourceWorkflow,41379244818);
 assert.equal(a.scene.singleR1IndependentSourceRun,41376804251);
 assert.equal(a.independentlyObservedLiveThisRun,false);
 assert.equal(a.sameInputGameClientVerified,false);
 assert.equal(a.externalDefenseControlSemanticsVerified,false);
 assert.equal(a.allFourAttacksSlashTypeSiteVerified,false);
 assert.equal(a.independentFrameDpsVerified,false);
 assert.equal(a.publicationApproved,false);
});
test('source site physical readout 150 did NOT change the effective Slash-100 arithmetic',()=>{
 const a=auditV117FourActionRounding({displayedPhysicalDefense:100,modelSlashDefense:100});
 const b=auditV117FourActionRounding({displayedPhysicalDefense:150,modelSlashDefense:100});
 assert.equal(b.sourceComparable,true);
 assert.deepEqual(b.rows.map(x=>x.publishedSiteHit),actualReference);
 assert.deepEqual(b.rows.map(x=>x.stagedModelDisplayedInteger),actualReference);
 assert.deepEqual(b.rows.map(x=>x.manualModelDisplayedInteger),[294,297,389,526]);
 assert.equal(b.continuousRoundedMatches,3);
 assert.equal(b.stagedRoundedMatches,4);
 assert.deepEqual(b.rows.map(x=>x.stagedModelDisplayedInteger),
  a.rows.map(x=>x.stagedModelDisplayedInteger));
 for(const p of b.rows){
  assert.equal(p.displayedGenericPhysicalDefense,150);
  assert.equal(p.activeDefenseChannel,'slash');
  assert.equal(p.activeDefense,100);
 }
 assert.match(b.note,/Archived public v1.17 hit values/);
 assert.equal(V117_UCHI_R1_1_REFERENCE.physicalType,'slash');
 assert.equal(V117_UCHI_R1_1_REFERENCE.physicalDefense,150);
 assert.equal(V117_UCHI_R1_1_REFERENCE.slashDefense,100);
 assert.equal(V117_UCHI_R1_1_REFERENCE.siteHitDamage,294);
 assert.equal(V117_FOUR_ACTIONS_SCENE.actualAttackOutputsIdenticalDespiteDefenseChange,true);
});
test('new TWICE-OBSERVED first-table Slash150 source outputs remain unchanged while local model predicts different site integers',()=>{
 const b=auditV117FourActionRounding({displayedPhysicalDefense:100,modelSlashDefense:150});
 assert.equal(b.status,'FOUR_NEW_SOURCE_SLASH150_FIRST_TABLE_HITS__LOCAL_MODEL_DIVERGES');
 assert.equal(b.sourceComparable,true);
 assert.equal(b.hasFreshSlash150SiteObservation,true);
 assert.equal(b.siteTableFromFreshBrowserFirstRender,true);
 assert.equal(b.sourceWorkflowUsed,41553272189);
 assert.equal(V117_FRESH_SLASH150_SOURCE.sourceWorkflow,41553272189);
 assert.equal(V117_FRESH_SLASH150_SOURCE.independentChromeProfiles,2);
 assert.equal(V117_FRESH_SLASH150_SOURCE.enemyPhysicalDefense,100);
 assert.equal(V117_FRESH_SLASH150_SOURCE.enemySlashDefense,150);
 assert.equal(V117_FRESH_SLASH150_SOURCE.enemySlashNegation,0);
 assert.deepEqual(b.rows.map(x=>x.publishedSiteHit),actualReference);
 assert.deepEqual(b.rows.map(x=>x.stagedModelDisplayedInteger),localUnobservedSlash150);
 assert.deepEqual(b.rows.map(x=>x.stagedDeltaVsSite),[-31,-31,-40,-47]);
 assert.equal(b.stagedRoundedMatches,0);
 assert.equal(b.continuousRoundedMatches,0);
 assert.equal(b.sourceWebsiteAppliesEnemySlashDefenseCausallyVerified,false);
 assert.equal(b.sameInputGameClientVerified,false);
 assert.equal(b.publicationApproved,false);
 assert.match(b.note,/NEW TWICE-OBSERVED SOURCE WEBSITE BEHAVIOR/);
 assert.match(b.note,/NOT evidence of actual in-game damage/);
 assert.match(b.evidenceLink,/41553272189/);
});
test('generic Physical150 PLUS Slash150 still has no same-input freshly observed source data',()=>{
 const b=auditV117FourActionRounding({displayedPhysicalDefense:150,modelSlashDefense:150});
 assert.equal(b.status,'GENERIC_PHYSICAL150_PLUS_SLASH150__NO_SAME_INPUT_SITE_DATA');
 assert.equal(b.sourceComparable,false);
 assert.equal(b.hasFreshSlash150SiteObservation,false);
 assert.deepEqual(b.rows.map(x=>x.stagedModelDisplayedInteger),localUnobservedSlash150);
 assert.deepEqual(b.rows.map(x=>x.publishedSiteHit),[null,null,null,null]);
 assert.deepEqual(b.rows.map(x=>x.stagedDeltaVsSite),[null,null,null,null]);
 assert.deepEqual(b.rows.map(x=>x.archivedBaselineSiteHit),actualReference);
 assert.equal(b.stagedRoundedMatches,null);
 assert.equal(b.continuousRoundedMatches,null);
 assert.equal(b.externalDefenseControlSemanticsVerified,false);
 assert.match(b.note,/NO SAME-INPUT SOURCE/);
});
test('source-independent manual formula really uses SLASH defense when physical style is Slash',()=>{
 const b=auditV117FourActionRounding({displayedPhysicalDefense:150,modelSlashDefense:100});
 for(let i=0;i<b.rows.length;i++){
  const spec=V117_FOUR_UCHI_ACTIONS[i],row=b.rows[i];
  const enemy=Object.fromEntries(ENEMY_TYPES.map(x=>[x,{defense:x==='physical'?150:100,negation:0}]));
  const result=calculateManualDamage({
   attack:{physical:376,magic:0,fire:0,lightning:0,holy:0},
   enemy,physicalType:'slash',motionValue:spec.mv,attacksPerSecond:1
  });
  assert.equal(row.manualModelHit,result.damagePerHit);
  assert.equal(result.perType[0].defenseType,'slash');
  assert.equal(result.perType[0].enemyDefense,100);
  assert.equal(row.manualModelDisplayedInteger,Math.round(result.damagePerHit));
 }
});
test('reject defense values outside finite archived generic source and local Slash sensitivity cases',()=>{
 for(const val of [0,75,99,101,149,151,'100',null,NaN,100.1,-100,Infinity]){
  assert.throws(()=>auditV117FourActionRounding({displayedPhysicalDefense:val}),RangeError);
  assert.throws(()=>auditV117FourActionRounding({modelSlashDefense:val}),RangeError);
 }
 assert.throws(()=>auditV117FourActionRounding(null),TypeError);
});
test('research UI separates Physical readout from active Slash channel, noindex, no invented site sample',()=>{
 const html=readFileSync(new URL('../public/damage-calculator/index.html',import.meta.url),'utf8');
 const app=readFileSync(new URL('../public/src/damage-reference-app.mjs',import.meta.url),'utf8');
 const css=readFileSync(new URL('../public/assets/damage-reference.css',import.meta.url),'utf8');
 for(const id of ['damage-v117-rounding-audit','damage-rounding-display-defense',
  'damage-rounding-slash-defense','damage-rounding-run','damage-rounding-results',
  'damage-rounding-routing','damage-rounding-status','damage-rounding-r1-proof',
  'damage-rounding-continuous-count','damage-rounding-staged-count',
  'damage-rounding-rows','damage-rounding-note','damage-physical-defense-routing']){
  assert.equal(html.split('id="'+id+'"').length-1,1,id);
 }
 assert.match(html,/id="damage-rounding-results" hidden/);
 assert.match(html,/Physical Defense 150, Slash Defense 100, hit 294/);
 assert.match(html,/noindex,follow/);
 assert.match(html,/two fresh VS Slash 150 source runs/);
 assert.match(app,/auditV117FourActionRounding\(\{/);
 assert.match(app,/modelSlashDefense:Number\(\$\('damage-rounding-slash-defense'\)\.value\)/);
 assert.match(app,/profile\.sourceComparable\?/);
 assert.match(app,/row\.publishedSiteHit===null\?'— \(not observed\)'/);
 assert.match(app,/damage-physical-defense-routing'\)\.textContent/);
 assert.match(app,/cell\.textContent=String\(txt\)/);
 assert.match(css,/damage-rounding-table-wrap\{overflow-x:auto/);
 assert.match(css,/@media\(max-width:520px\)/);
});
