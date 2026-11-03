import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {V117_WRETCH_NO_GEAR_CURVES} from '../public/src/v117-base-vitals-direct.mjs';
import {ENDURANCE_ROLL_TARGETS,ENDURANCE_DISPLAY_BUFFER,
 findReferenceEnduranceForRoll} from '../public/src/equip-endurance-target.mjs';
import {getEnduranceSeoExamples,renderEnduranceSeoExamples,
 injectEnduranceSeoExamples,ENDURANCE_SEO_MARKER}
 from '../scripts/equip-endurance-seo.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Endurance target planner reuses PREVIOUSLY sampled 10–99 source values and tests strictly below tier boundaries',()=>{
 const arr=V117_WRETCH_NO_GEAR_CURVES.maxEquipLoad;
 assert.equal(arr.length,90);
 assert.equal(arr[0],48.2);
 assert.equal(arr[89],160);
 assert.equal(ENDURANCE_DISPLAY_BUFFER,0.1);
 assert.equal(ENDURANCE_ROLL_TARGETS.light.strictFraction,0.3);
 assert.equal(ENDURANCE_ROLL_TARGETS.medium.strictFraction,0.7);
 const initial=findReferenceEnduranceForRoll('14','light');
 assert.equal(initial.requiredEndurance,10);
 assert.equal(initial.previous,null);
 assert.equal(initial.candidate.displayedBaseMaxLoad,48.2);
 assert.equal(initial.status,'SOURCE_DISPLAY_PLANNING_ESTIMATE');
 assert.equal(initial.observedClientGameRollTier,false);
 const light=findReferenceEnduranceForRoll('21','light');
 assert.equal(light.requiredEndurance,24);
 assert.equal(light.candidate.displayedBaseMaxLoad,70.4);
 assert.equal(light.previous.endurance,23);
 assert.equal(light.previous.displayedBaseMaxLoad,68.8);
 assert.ok(21<light.candidate.planningLimit);
 assert.ok(21>=light.previous.planningLimit);
 const medium=findReferenceEnduranceForRoll('60','medium');
 assert.equal(medium.requiredEndurance,37);
 assert.equal(medium.candidate.displayedBaseMaxLoad,86.8);
 assert.ok(60<medium.candidate.planningLimit);
 const unsupported=findReferenceEnduranceForRoll('50','light');
 assert.equal(unsupported.status,'NO_SAMPLED_ENDURANCE_MATCH');
 assert.equal(unsupported.requiredEndurance,null);
 assert.equal(unsupported.lastSample.displayedBaseMaxLoad,160);
 assert.equal(unsupported.observedClientGameRollTier,false);
});
test('strictly below display-derived target, never call exact 30/70 boundaries safe',()=>{
 const lightAt10=findReferenceEnduranceForRoll('14.43','light');
 assert.ok(lightAt10.requiredEndurance>10,
  'At 30% of buffered 48.1 load should not remain light at 10 END');
 const mediumAt10=findReferenceEnduranceForRoll('33.67','medium');
 assert.ok(mediumAt10.requiredEndurance>10,
  'At 70% of buffered 48.1 load should not remain medium at 10 END');
 const zero=findReferenceEnduranceForRoll('0','light');
 assert.equal(zero.requiredEndurance,10);
 assert.equal(zero.thresholdPercent,30);
});
test('bad user weight, target or unmeasured levels fail instead of silent numeric assumptions',()=>{
 for(const v of ['',null,undefined,'-1','1e2','1.234','01','NaN','Infinity',
  [],{},1000,0.001,'999.999'])
  assert.throws(()=>findReferenceEnduranceForRoll(v,'light'),RangeError,
   'invalid weight '+String(v));
 for(const tier of ['heavy','none','prototype','__proto__','',null])
  assert.throws(()=>findReferenceEnduranceForRoll('20',tier),RangeError,
   'invalid target '+String(tier));
});
test('four meaningful static examples come from actual existing source-derived calculator, not fabricated tables',()=>{
 const a=getEnduranceSeoExamples();
 assert.deepEqual(a.map(x=>[x.weight,x.tier,x.result.requiredEndurance]),[
  [14,'light',10],[21,'light',24],[60,'medium',37],[50,'light',null]]);
 assert.deepEqual(a.map(x=>x.result.observedClientGameRollTier),[false,false,false,false]);
 const output=renderEnduranceSeoExamples();
 assert.equal((output.match(/<tr><th scope="row">/g)||[]).length,4);
 for(const phrase of ['Endurance roll planning: four worked weight examples',
  'Not found in sampled Endurance 10–99','END 24','END 37',
  'Wretch base-load values','not an exact in-game guarantee','Endurance below 10'])
  assert.ok(output.includes(phrase),'static HTML missing '+phrase);
 assert.ok(output.includes('41281685407'));
 assert.ok(output.includes('href="#load-tier"'));
});
test('already-indexed Equip page gets single static SEO section, unchanged main manual roll checker and no new indexed URL',()=>{
 const html=read('public/equip-load-calculator/index.html');
 const app=read('public/src/equip-endurance-target-app.mjs');
 const build=read('scripts/build.mjs');
 assert.equal(html.split(ENDURANCE_SEO_MARKER).length-1,1);
 assert.equal(html.split('id="endurance-target-planner"').length-1,1);
 assert.equal(html.split('id="endurance-target-weight"').length-1,1);
 assert.equal(html.split('id="endurance-target-tier"').length-1,1);
 assert.equal(html.split('id="endurance-target-calculate"').length-1,1);
 assert.equal(html.split('id="endurance-target-feedback"').length-1,1);
 assert.ok(html.includes('src="../src/equip-endurance-target-app.mjs"'));
 assert.match(html,/not guaranteed safety/);
 assert.ok(html.includes('id="gear-weight"'));
 assert.ok(html.includes('id="max-load"'));
 assert.ok(html.includes('id="equipment-confirm"'));
 assert.ok(app.includes('findReferenceEnduranceForRoll'));
 assert.ok(!app.includes("$('gear-weight').value="));
 assert.ok(!app.includes("$('max-load').value="));
 assert.ok(!app.includes('fetch('));
 assert.ok(build.includes('injectEnduranceSeoExamples(await readFile(equipFile'));
 assert.equal((build.match(/'equip-load-calculator'/g)||[]).length,2,
  'Existing reviewed route plus single build-time markup injection only');
 const published=injectEnduranceSeoExamples(html);
 assert.ok(published.includes('Endurance roll planning: four worked weight examples'));
 assert.equal(published.includes(ENDURANCE_SEO_MARKER),false);
 assert.throws(()=>injectEnduranceSeoExamples(html.replace(ENDURANCE_SEO_MARKER,'')));
 assert.throws(()=>injectEnduranceSeoExamples(html+ENDURANCE_SEO_MARKER));
});
