import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyBuildLoadout} from '../public/src/build-loadout.mjs';
import {previewSelectedRunePhysickArithmetic} from '../public/src/v117-rune-physick-selected-combo.mjs';
import {readFileSync} from 'node:fs';
function selected(){const x=emptyBuildLoadout();x.greatRune="Godrick's Great Rune";x.crystalTears[0]='Intelligence-knot Crystal Tear';return x;}
test('both activation OFF means NO inherited bonus despite selected items',()=>{
 const x=previewSelectedRunePhysickArithmetic(Array(8).fill(10),selected());
 assert.equal(x.status,'EXACT_V117_ACTIVATION_STATE_MATCH');
 assert.deepEqual(x.final,Array(8).fill(10));
});
test('new changed-base preview computes a REAL arithmetic result, but never grants source-site parity',()=>{
 const x=previewSelectedRunePhysickArithmetic([20,20,20,20,20,40,20,20],selected(),{origin:'Astrologer'});
 assert.equal(x.status,'DEACTIVATED_NO_EFFECT_PREVIEW');
 assert.deepEqual(x.final,[20,20,20,20,20,40,20,20]);
 assert.equal(x.actualReference,null);
 assert.match(x.warning,/No effect activated/);
});
test('active effects, stat overflow, other equipment and unmeasured tear must fail closed',()=>{
 const base=Array(8).fill(10),state=selected();
 assert.equal(previewSelectedRunePhysickArithmetic(base,state,{activatedRune:true}).status,'EXACT_V117_ACTIVATION_STATE_MATCH');
 assert.equal(previewSelectedRunePhysickArithmetic(base,state,{activatedPhysick:true}).status,'EXACT_V117_ACTIVATION_STATE_MATCH');
 assert.equal(previewSelectedRunePhysickArithmetic([95,10,10,10,10,95,10,10],state).status,'DEACTIVATED_NO_EFFECT_PREVIEW');
 state.armorSlots[0].name='Different equipment';
 assert.equal(previewSelectedRunePhysickArithmetic(base,state).status,'ADDITIONAL_EQUIPMENT_UNMODELED');
 state.armorSlots[0].name='';
 state.crystalTears[0]='Unmeasured';
 assert.equal(previewSelectedRunePhysickArithmetic(base,state).status,'UNKNOWN_RUNE_PHYSICK_EFFECT');
});
test('Build UI uses ACTUAL two-browser activation switch evidence, not selection-only derived estimates',()=>{
 const app=readFileSync(new URL('../public/src/build-loadout-app.mjs',import.meta.url),'utf8');
 assert.match(app,/exactV117ActivationState\(topStats\(\),evaluated\.state/);
 assert.match(app,/id:'build-v117-active-rune-physick'/);
 assert.match(app,/runeActive:activeRune,physickActive:activePhysick/);
 assert.doesNotMatch(app,/id:'build-rune-physick-arithmetic-preview'/);
});
