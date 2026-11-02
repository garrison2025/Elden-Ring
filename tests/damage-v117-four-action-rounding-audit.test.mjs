import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {auditV117FourActionRounding}
 from '../public/src/damage-v117-four-action-rounding-audit.mjs';
import {calculateManualDamage,ENEMY_TYPES}
 from '../public/src/damage-reference-model.mjs';
import {V117_FOUR_UCHI_ACTIONS,V117_FOUR_ACTIONS_SCENE}
 from '../public/src/v117-four-uchi-real-moves.mjs';

test('the FOUR archived twice-observed source hits match the staged integer attack model only in the recorded 100 defense-input interpretation',()=>{
 const r=auditV117FourActionRounding();
 assert.equal(r.status,'FOUR_ACTIONS_NUMERIC_SITE_DISPLAY_MATCH_AT_RECORDED_100');
 assert.deepEqual(r.rows.map(x=>x.publishedSiteHit),[294,298,389,526]);
 assert.deepEqual(r.rows.map(x=>x.stagedModelDisplayedInteger),[294,298,389,526]);
 assert.deepEqual(r.rows.map(x=>x.manualModelDisplayedInteger),[294,297,389,526]);
 assert.deepEqual(r.rows.map(x=>x.stagedIntegerAttack),[376,380,470,602]);
 assert.deepEqual(r.rows.map(x=>x.motionValue),[100,101,125,160]);
 assert.equal(r.continuousRoundedMatches,3);
 assert.equal(r.stagedRoundedMatches,4);
 assert.equal(r.numberOfRecordedActions,4);
 assert.equal(r.scene.sourceWorkflow,41379244818);
 assert.equal(r.independentlyObservedLiveThisRun,false);
 assert.equal(r.sameInputGameClientVerified,false);
 assert.equal(r.externalDefenseControlSemanticsVerified,false);
 assert.equal(r.independentFrameDpsVerified,false);
 assert.equal(r.publicationApproved,false);
 assert.match(r.note,/NOT prove the game engine/);
});
test('unrounded computation uses existing source-independent community damage formula not a hidden lookup',()=>{
 const a=auditV117FourActionRounding({displayedPhysicalDefense:100});
 for(let i=0;i<a.rows.length;i++){
  const row=a.rows[i],source=V117_FOUR_UCHI_ACTIONS[i];
  const e=Object.fromEntries(ENEMY_TYPES.map(x=>[x,{defense:100,negation:0}]));
  const model=calculateManualDamage({attack:{physical:376,magic:0,fire:0,lightning:0,holy:0},
   enemy:e,physicalType:'physical',motionValue:source.mv,
   damageMultiplier:1,afterNegationMultiplier:1,attacksPerSecond:1});
  assert.equal(row.manualModelHit,model.damagePerHit);
  assert.equal(row.manualModelDisplayedInteger,Math.round(model.damagePerHit));
  assert.equal(row.attackBeforeDefense,Math.round(376*source.mv/100*1e6)/1e6);
 }
 assert.equal(a.rows[1].manualDeltaVsSite,-1);
 assert.equal(a.rows[1].stagedDeltaVsSite,0);
});
test('site UI showed identical hits at 100 and 150 but hypothetical local actual-defense=150 does NOT: never promote 150 to equal-input evidence',()=>{
 const a=auditV117FourActionRounding({displayedPhysicalDefense:100});
 const b=auditV117FourActionRounding({displayedPhysicalDefense:150});
 assert.equal(b.status,'DISPLAYED_150_INPUT_MAPPING_UNRESOLVED');
 assert.deepEqual(b.rows.map(x=>x.publishedSiteHit),a.rows.map(x=>x.publishedSiteHit));
 assert.deepEqual(b.rows.map(x=>x.stagedModelDisplayedInteger),[263,267,349,479]);
 assert.equal(b.stagedRoundedMatches,0);
 assert.equal(b.continuousRoundedMatches,0);
 assert.equal(b.sourceOutputsReadIdenticallyAt100And150,true);
 assert.equal(b.externalDefenseControlSemanticsVerified,false);
 assert.match(b.note,/NOT a proven game-client algorithm failure/);
 assert.equal(V117_FOUR_ACTIONS_SCENE.actualAttackOutputsIdenticalDespiteDefenseChange,true);
});
test('no unobserved defense values or malformed strings can be accidentally promoted to site reference coverage',()=>{
 for(const value of [0,75,99,101,149,151,'100',null,NaN,100.1,-100,Infinity]){
  assert.throws(()=>auditV117FourActionRounding({displayedPhysicalDefense:value}),RangeError,
   'Invalid unobserved displayed defense '+value);
 }
 assert.throws(()=>auditV117FourActionRounding(null),TypeError);
});
test('UI evidence is opt-in and isolated, four explicit rows, safe text-only rendering and original research noindex retained',()=>{
 const html=readFileSync(new URL('../public/damage-calculator/index.html',import.meta.url),'utf8');
 const app=readFileSync(new URL('../public/src/damage-reference-app.mjs',import.meta.url),'utf8');
 const css=readFileSync(new URL('../public/assets/damage-reference.css',import.meta.url),'utf8');
 for(const id of ['damage-v117-rounding-audit','damage-rounding-display-defense',
  'damage-rounding-run','damage-rounding-results','damage-rounding-status',
  'damage-rounding-source-count','damage-rounding-continuous-count',
  'damage-rounding-staged-count','damage-rounding-rows','damage-rounding-note']){
  assert.equal(html.split('id="'+id+'"').length-1,1,id);
 }
 assert.match(html,/id="damage-rounding-results" hidden/);
 assert.match(html,/cannot yet be treated as a verified target-defense input mapping|not a certified same-input match/);
 assert.match(html,/noindex,follow/);
 assert.match(app,/auditV117FourActionRounding\(\{/);
 assert.match(app,/cell\.textContent=String\(txt\)/);
 assert.match(app,/damage-rounding-display-defense'\)\.addEventListener\('change',invalidateRoundingAudit\)/);
 assert.match(app,/independentlyObservedLiveThisRun/);
 assert.match(css,/damage-rounding-table-wrap\{overflow-x:auto/);
 assert.match(css,/@media\(max-width:520px\)/);
});
