import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getV117SourceDamageReactivityEvidence,V117_SLASH_NEGATION_RAW05_SOURCE}
 from '../public/src/damage-v117-source-reactivity.mjs';
import {V117_FRESH_SLASH150_SOURCE}
 from '../public/src/v117-fresh-slash150-site-goldens.mjs';
test('three separate public-site source contexts preserve exact real site values and provenance without client-game assumptions',()=>{
 const r=getV117SourceDamageReactivityEvidence();
 assert.equal(r.source,'Tarnished.dev public v1.17 site outputs only');
 assert.deepEqual(r.rows.map(x=>x.id),['archived-baseline','slash150','negation-raw05']);
 assert.deepEqual(r.rows.map(x=>x.values),[
  [294,298,389,526],[294,298,389,526],[294,298,389,526]
 ]);
 assert.deepEqual(r.rows.map(x=>x.sourceWorkflow),[
  41379244818,41553272189,41555430297
 ]);
 assert.equal(r.rows[0].strictPerTypeSourceInputsRecorded,false,
  'Historical four-action source did not record all eight enemy controls');
 assert.equal(r.rows[1].strictPerTypeSourceInputsRecorded,true);
 assert.equal(r.rows[2].strictPerTypeSourceInputsRecorded,true);
 assert.deepEqual(r.rows[1].displayedHitDeltasFromArchived,[0,0,0,0]);
 assert.deepEqual(r.rows[2].displayedHitDeltasFromArchived,[0,0,0,0]);
 assert.ok(r.rows.every(x=>x.twoIndependentChromeProfiles===true));
 assert.ok(r.rows.every(x=>x.sourceUrl.endsWith(String(x.sourceWorkflow))));
 assert.equal(r.observedSourceWebsiteOutputsUnchangedAcrossTheseCases,true);
 assert.equal(r.exactMatchingSiteBaselineInputConditionsProven,false);
 assert.equal(r.siteInputToOutputCausalityTestPassed,false);
 assert.equal(r.sourceRawNegationUnitsVerified,false);
 assert.equal(r.websiteBugDiagnosed,false);
 assert.equal(r.sourceFormulaParityEstablished,false);
 assert.equal(r.gameClientDamageVerified,false);
 assert.equal(r.gameClientRegulation1173Verified,false);
 assert.equal(r.publicationApproved,false);
 assert.match(r.caveat,/do not prove the website ignores parameters/);
 assert.match(r.caveat,/Do not infer 0.500 means 50%/);
});
test('new raw source negation experiment and source Slash150 experiment remain different, site-only input contexts',()=>{
 assert.equal(V117_SLASH_NEGATION_RAW05_SOURCE.sourceWorkflow,41555430297);
 assert.equal(V117_SLASH_NEGATION_RAW05_SOURCE.independentChromeProfiles,2);
 assert.equal(V117_SLASH_NEGATION_RAW05_SOURCE.sourceRawNegationInput,undefined);
 assert.equal(V117_SLASH_NEGATION_RAW05_SOURCE.typedValue,0.5);
 assert.equal(V117_SLASH_NEGATION_RAW05_SOURCE.renderedInput,'0.500');
 assert.equal(V117_SLASH_NEGATION_RAW05_SOURCE.sourceVsSlashDefense,100);
 assert.equal(V117_SLASH_NEGATION_RAW05_SOURCE.sourceRawNegationUnitsVerified,undefined);
 assert.equal(V117_SLASH_NEGATION_RAW05_SOURCE.sourceInputUnitsConfirmed,false);
 assert.equal(V117_SLASH_NEGATION_RAW05_SOURCE.currentGameClientVerified,false);
 assert.equal(V117_FRESH_SLASH150_SOURCE.enemySlashDefense,150);
 assert.equal(V117_FRESH_SLASH150_SOURCE.enemySlashNegation,0);
 assert.equal(V117_SLASH_NEGATION_RAW05_SOURCE.siteCalculationInputReactivenessConfirmed,false);
});
test('evidence-ledger panel uses per-record safe link and text output, leaves noindex and manual calculation intact',()=>{
 const html=readFileSync(new URL('../public/damage-calculator/index.html',import.meta.url),'utf8');
 const app=readFileSync(new URL('../public/src/damage-reference-app.mjs',import.meta.url),'utf8');
 const css=readFileSync(new URL('../public/assets/damage-reference.css',import.meta.url),'utf8');
 for(const id of ['damage-v117-source-reactivity','damage-v117-reactivity-heading',
  'damage-reactivity-status','damage-reactivity-rows','damage-reactivity-caveat'])
  assert.equal(html.split('id="'+id+'"').length-1,1,'One evidence-ledger DOM element: '+id);
 assert.match(html,/noindex,follow/);
 assert.match(html,/two independent, new Chrome profiles/);
 assert.match(html,/historical baseline did not capture every type-specific enemy field/i);
 assert.match(app,/getV117SourceDamageReactivityEvidence\(\)/);
 assert.match(app,/proof\.href=scenario\.sourceUrl/);
 assert.match(app,/make\('td',tr\)\.textContent=String\(hit\)/);
 assert.match(css,/damage-reactivity-table-wrap\{overflow-x:auto/);
 assert.match(css,/min-width:850px/);
 assert.doesNotMatch(app,/fetch\([^)]*source-reactivity/);
});
