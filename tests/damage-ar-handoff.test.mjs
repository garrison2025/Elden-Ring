import test from 'node:test';
import assert from 'node:assert/strict';
import {createDamageHandoffUrl,AR_DAMAGE_CHANNELS,AR_CONTEXT_SOURCE,parseDamageHandoffContext,makeReturnToArUrl,appendDamageHandoffContext} from '../public/src/damage-ar-handoff.mjs';
const base='https://elden-ring-5i9.pages.dev/weapon-ar-calculator/?weapon=Moonveil';
test('magic-only weapon AR hands off physical=0, not damage page fictional 500 default',()=>{
 const u=new URL(createDamageHandoffUrl(base,[{element:'magic',displayed:250}]));
 assert.equal(u.pathname,'/damage-calculator/');
 assert.deepEqual(AR_DAMAGE_CHANNELS.map(k=>u.searchParams.get(k)),['0','250','0','0','0']);
 assert.equal(u.searchParams.has('weapon'),false);
});
test('split elemental AR values are complete and retain all five channels',()=>{
 const u=new URL(createDamageHandoffUrl(base,[
  {element:'physical',displayed:320},{element:'fire',displayed:98},
  {element:'magic',displayed:0}
 ]));
 assert.deepEqual(AR_DAMAGE_CHANNELS.map(k=>u.searchParams.get(k)),['320','0','98','0','0']);
});
test('invalid, ambiguous, duplicate, negative and empty component sets are rejected',()=>{
 for(const entries of [
  [],[{element:'physical',displayed:0}],
  [{element:'other',displayed:200}],
  [{element:'magic',displayed:200},{element:'magic',displayed:30}],
  [{element:'fire',displayed:-1}],
  [{element:'fire',displayed:2.5}],
  [{element:'fire',displayed:10001}],
  null
 ])assert.throws(()=>createDamageHandoffUrl(base,entries),RangeError);
});

const sourceContext={source:AR_CONTEXT_SOURCE,weapon:'Uchigatana',
 variant:'Uchigatana · Standard',upgrade:25,grip:'2h',stats:[15,20,10,10,10]};
const withContext=()=>createDamageHandoffUrl(base,[{element:'physical',displayed:376}],sourceContext);
test('optional weapon context includes weapon, source variant, smithing, grip and all five stats',()=>{
 const result=new URL(withContext());
 assert.equal(result.pathname,'/damage-calculator/');
 assert.deepEqual(AR_DAMAGE_CHANNELS.map(k=>result.searchParams.get(k)),['376','0','0','0','0']);
 assert.deepEqual(parseDamageHandoffContext(result.search),sourceContext);
 const returned=new URL(makeReturnToArUrl(result.href,sourceContext));
 assert.equal(returned.pathname,'/weapon-ar-calculator/');
 assert.equal(returned.searchParams.get('weapon'),'Uchigatana');
 assert.equal(returned.searchParams.get('variant'),'Uchigatana · Standard');
 assert.equal(returned.searchParams.get('upgrade'),'25');
 assert.equal(returned.searchParams.get('grip'),'2h');
 assert.equal(returned.searchParams.get('player'),'15,20,10,10,10');
});
test('context is rejected if any channel, metadata or numeric source field is omitted, duplicated or malformed',()=>{
 const good=new URL(withContext());
 const alter=fn=>{const u=new URL(good);fn(u.searchParams);return parseDamageHandoffContext(u.search)};
 for(const x of [
  p=>p.delete('magic'),p=>p.append('physical','9999'),
  p=>p.delete('ar_variant'),p=>p.append('ar_source','bad'),
  p=>p.set('ar_source','unknown'),p=>p.set('ar_upgrade','26'),
  p=>p.set('ar_stats','99,99,100,10,10'),p=>p.set('ar_stats','0,20,10,10,10'),
  p=>p.set('ar_grip','3h'),p=>p.set('ar_weapon','<img src=x>'),
  p=>p.set('physical','010'),p=>p.set('physical','10001'),
  p=>p.set('ar_variant',''),
 ])assert.equal(alter(x),null,String(x));
 assert.equal(parseDamageHandoffContext('?physical=376'),null);
 assert.equal(parseDamageHandoffContext('?'+'x'.repeat(1900)),null);
 for(const k of [
  {...sourceContext,upgrade:26},
  {...sourceContext,stats:[15,20,10]},
  {...sourceContext,stats:[15,20,0,10,10]},
  {...sourceContext,source:'locally-imported'},
  {...sourceContext,weapon:'<script>alert(1)</script>'},
  {...sourceContext,grip:'other'},
 ])assert.throws(()=>createDamageHandoffUrl(base,[{element:'physical',displayed:376}],k),RangeError);
});
test('shared scenarios preserve only explicitly provided display-only context, without altering AR',()=>{
 const u=new URL('https://elden-ring-5i9.pages.dev/damage-calculator/?physical=376&magic=0&fire=0&lightning=0&holy=0&d_physical=100');
 const merged=new URL(appendDamageHandoffContext(u.href,sourceContext));
 assert.equal(merged.searchParams.get('d_physical'),'100');
 assert.equal(merged.searchParams.get('physical'),'376');
 assert.deepEqual(parseDamageHandoffContext(merged.search),sourceContext);
});
test('AR calculator and Damage page keep source metadata untrusted and show clear undo behavior',()=>{
 const fs=await import('node:fs');
 const ar=fs.readFileSync(new URL('../public/src/weapon-ar-calculator-app.mjs',import.meta.url),'utf8');
 const damage=fs.readFileSync(new URL('../public/src/damage-reference-app.mjs',import.meta.url),'utf8');
 const html=fs.readFileSync(new URL('../public/damage-calculator/index.html',import.meta.url),'utf8');
 assert.match(ar,/createDamageHandoffUrl\(location\.href,elements,context\)/);
 assert.match(ar,/m\.result\.names\.includes\(returnVariant\)/);
 assert.match(damage,/parseDamageHandoffContext\(location\.search\)/);
 assert.match(damage,/forgetLinkedArContext\(\)/);
 assert.match(damage,/appendDamageHandoffContext\(url\.toString\(\),linkedArContext\)/);
 for(const key of ['damage-ar-context','damage-ar-context-summary','damage-ar-context-stats','damage-ar-context-return','damage-ar-entry','damage-enemy-settings'])
  assert.equal(html.split('id="'+key+'"').length-1,1,key);
 assert.match(html,/untrusted shared URL/);
 assert.match(html,/NOT authenticated v1.17 source evidence/);
 assert.match(html,/noindex,follow/);
});
