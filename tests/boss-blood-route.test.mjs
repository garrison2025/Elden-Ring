import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeBossBloodRouteUrl,readBossBloodRoute,BOSS_BLOOD_ROUTE_PARAM}
 from '../public/src/boss-blood-route.mjs';
import {createDamageHandoffUrl,AR_CONTEXT_SOURCE,parseDamageHandoffContext}
 from '../public/src/damage-ar-handoff.mjs';
import {BOSS_BLEED_REFERENCES} from '../public/src/damage-boss-bleed-references.mjs';

const base='https://elden-ring-5i9.pages.dev/weapon-ar-calculator/';
const context={source:AR_CONTEXT_SOURCE,weapon:'Uchigatana',
 variant:'Uchigatana Standard',upgrade:25,grip:'2h',stats:[15,20,10,10,10]};
const arUrl=()=>createDamageHandoffUrl(base,[{element:'physical',displayed:376}],context);
test('two source-known NG solo Boss routes preserve exact AR and weapon source inputs',()=>{
 assert.equal(BOSS_BLOOD_ROUTE_PARAM,'boss_ngsolo');
 assert.equal(BOSS_BLEED_REFERENCES.length,2);
 for(const boss of BOSS_BLEED_REFERENCES){
  const route=new URL(makeBossBloodRouteUrl(arUrl(),boss.id));
  assert.equal(route.pathname,'/damage-calculator/');
  assert.equal(route.hash,'#damage-boss-status-reference');
  assert.equal(route.searchParams.get('physical'),'376');
  assert.equal(route.searchParams.get('magic'),'0');
  assert.equal(route.searchParams.get('fire'),'0');
  assert.equal(route.searchParams.get('lightning'),'0');
  assert.equal(route.searchParams.get('holy'),'0');
  assert.equal(route.searchParams.get('ar_variant'),'Uchigatana Standard');
  assert.deepEqual(parseDamageHandoffContext(route.search),context);
  assert.equal(readBossBloodRoute(route.search),boss.id);
  assert.equal(route.searchParams.get('effectiveBuildup'),null);
  assert.equal(route.searchParams.get('bloodThreshold'),null);
  assert.equal(route.searchParams.get('damage-timeline-threshold'),null);
 }
});
test('only exact source Boss ID may be suggested; never use substring or extras',()=>{
 for(const invalid of ['godrick','Godrick the Grafted','malenia-phase2-ng','malenia-phase1-ng-more','__proto__','','boss-unknown',null,{},undefined]){
  assert.throws(()=>makeBossBloodRouteUrl(arUrl(),invalid),RangeError,String(invalid));
 }
 for(const url of ['file:///tmp/damage-calculator/','https://example.com/weapon-ar-calculator/',
  'https://example.com/damage-calculator/fake/','not a URL']){
  assert.throws(()=>makeBossBloodRouteUrl(url,BOSS_BLEED_REFERENCES[0].id),RangeError,url);
 }
 const id=BOSS_BLEED_REFERENCES[0].id;
 for(const qs of ['?boss_ngsolo=godrick','?boss_ngsolo='+id+'&boss_ngsolo='+id,
  '?boss_ngsolo=', '?boss_ngsolo=__proto__']){
  assert.equal(readBossBloodRoute(qs),null,qs);
 }
 assert.equal(readBossBloodRoute('?'+'x'.repeat(1801)),null);
 assert.equal(readBossBloodRoute('?ar_weapon=Uchigatana'),null);
 assert.equal(readBossBloodRoute('?boss_ngsolo='+id),id);
});
test('weapon-side Boss UI is source-gated and opens only after a successful AR result',()=>{
 const html=readFileSync(new URL('../public/weapon-ar-calculator/index.html',import.meta.url),'utf8');
 const js=readFileSync(new URL('../public/src/weapon-ar-calculator-app.mjs',import.meta.url),'utf8');
 for(const id of ['qar-boss-direct','qar-boss-direct-title',
  'qar-boss-direct-links','qar-boss-source-note'])
  assert.equal(html.split('id="'+id+'"').length-1,1,id);
 assert.match(html,/id="qar-boss-direct" hidden/);
 assert.match(js,/sourceKind==='pinned'&&!unmet\.length/);
 assert.match(js,/makeBossBloodRouteUrl\(damageLink\.href,id\)/);
 assert.match(js,/resolveSourcedWeaponBaseBlood\(sourceRefId\)/);
 assert.match(js,/\$\('qar-boss-direct'\)\.hidden=true/);
 assert.match(js,/No individually cited innate base Blood Loss reference/);
 assert.match(html,/not<\/strong> automatically fill effective per-hit buildup/);
});
test('landing route remains preview-only, never applies Boss threshold or hit buildup',()=>{
 const html=readFileSync(new URL('../public/damage-calculator/index.html',import.meta.url),'utf8');
 const js=readFileSync(new URL('../public/src/damage-reference-app.mjs',import.meta.url),'utf8');
 assert.equal(html.split('id="damage-boss-route-feedback"').length-1,1);
 assert.match(js,/readBossBloodRoute\(location\.search\)/);
 assert.match(js,/bossReferenceSelect\.dispatchEvent\(new Event\('change'/);
 assert.match(js,/This is only a community NG-solo Blood Loss threshold PREVIEW/);
 assert.match(js,/actual effective hit buildup remains/);
 assert.match(js,/shareUrl=makeBossBloodRouteUrl\(shareUrl,bossReferenceSelect\.value\)/);
 assert.match(js,/Scenario URL exceeds the safe length cap after adding source context/);
 assert.match(html,/noindex,follow/);
});
