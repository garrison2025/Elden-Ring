import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeQuickArCalculatorUrl,parseArWorkbenchHandoff} from '../public/src/ar-workbench-navigation.mjs';
import {SPELL_MODEL_NAMES,makeSpellModelUrl,parseSpellModelHandoff} from '../public/src/spell-model-handoff.mjs';
import {V117_SIMPLE_SORCERIES} from '../public/src/v117-spell-scaling-engine.mjs';
import {HUB_ROUTES,renderKeywordHub} from '../scripts/keyword-hubs.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const catalog=JSON.parse(read('public/data/community-weapon-catalog.json'));
test('spell URL handoff only permits seven source-scoped magic attacks, never an incantation',()=>{
 assert.deepEqual([...SPELL_MODEL_NAMES].sort(),Object.keys(V117_SIMPLE_SORCERIES).sort());
 for(const name of SPELL_MODEL_NAMES){
  const u=makeSpellModelUrl(name);
  assert.match(u,/^\.\.\/spell-calculator\/\?spell=/);
  assert.deepEqual(parseSpellModelHandoff(new URL(u,'https://eldenringcalculator.com/spells/').search),
   {status:'supported',spell:name});
 }
 assert.deepEqual(parseSpellModelHandoff(''),{status:'none',spell:null});
 for(const wrong of ['Black Flame',"Ranni's Dark Moon",'<img>','Comet ','',null,undefined])
  assert.throws(()=>makeSpellModelUrl(wrong),RangeError);
 for(const q of ['?spell=Black%20Flame','?spell=%3Cimg%3E','?spell=',
  '?spell=Comet&spell=Night%20Comet'])
  assert.deepEqual(parseSpellModelHandoff(q),{status:'invalid',spell:null},q);
});
test('weapon SEO result reuses the established name/stat-only AR handoff',()=>{
 const w=catalog.weapons.find(x=>x.name==='Uchigatana');
 assert.ok(w&&w.requirements.length===5);
 const bare=makeQuickArCalculatorUrl(w.name);
 const chosen=makeQuickArCalculatorUrl(w.name,[11,15,10,10,10]);
 assert.deepEqual(parseArWorkbenchHandoff(new URL(bare,'https://eldenringcalculator.com/weapons/').search),
  {weapon:'Uchigatana',stats:null,upgrade:null});
 assert.deepEqual(parseArWorkbenchHandoff(new URL(chosen,'https://eldenringcalculator.com/weapons/').search),
  {weapon:'Uchigatana',stats:[11,15,10,10,10],upgrade:null});
 assert.equal(chosen.includes('damage='),false);
 assert.equal(chosen.includes('affinity='),false);
 assert.throws(()=>makeQuickArCalculatorUrl(w.name,[0,15,10,10,10]),RangeError);
});
test('new user pathways stay on existing indexable URLs; source downloads remain opt-in',()=>{
 const weapons=renderKeywordHub('weapons',catalog),spells=renderKeywordHub('spells',catalog);
 assert.match(weapons,/click Calculate source AR beside any loaded result/);
 assert.match(weapons,/five explicitly entered attributes/);
 assert.match(weapons,/requires an explicit pinned v1\.17 source download/);
 assert.match(spells,/id="hub-spell-open-model"/);
 assert.match(spells,/only the selected supported spell name/);
 assert.match(spells,/not incantations/);
 const app=read('public/src/keyword-hubs-client.mjs');
 assert.match(app,/makeQuickArCalculatorUrl\(w.name,forwarded\)/);
 assert.match(app,/makeSpellModelUrl\(select.value\)/);
 assert.match(app,/statsTouched=true/);
 assert.match(read('public/spell-calculator/index.html'),/id="spell-model-handoff-status"/);
 assert.match(read('public/src/spell-reference-app.mjs'),/parseSpellModelHandoff\(location.search\)/);
 assert.match(read('public/weapon-ar-calculator/index.html'),/id="qar-incoming-context"/);
 assert.match(read('public/src/weapon-ar-calculator-app.mjs'),/Some newer community weapons may be absent/);
 assert.equal(HUB_ROUTES.length,7);
});
