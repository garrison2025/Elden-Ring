import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CLASSES,validateStats,buildLevel} from '../public/src/core.mjs';
import {getReviewedBuildExamples} from '../public/src/build-seo-examples.mjs';
import {getClassRunePresetSummaries} from '../public/src/class-rune-compare.mjs';
import {renderKeywordHub} from '../scripts/keyword-hubs.mjs';
import {makeWeaponCompareCandidatesUrl,parseWeaponCompareCandidates} from '../public/src/weapon-compare-candidate-handoff.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const catalog=JSON.parse(read('public/data/community-weapon-catalog.json'));
const known=(...names)=>{for(const name of names)assert.ok(catalog.weapons.some(w=>w.name===name),'Sourced candidate '+name);return names};
test('exact 2-4 source candidate names and optional explicit combat stats make bounded links',()=>{
 const names=known('Uchigatana','Claymore','Blasphemous Blade','Greatsword');
 for(let k=2;k<=4;k++){
  const q=new URL(makeWeaponCompareCandidatesUrl(names.slice(0,k)), 'https://eldenringcalculator.com/weapons/');
  assert.equal(q.pathname,'/weapon-compare/');
  assert.deepEqual(parseWeaponCompareCandidates(q.search),{status:'ready',names:names.slice(0,k),stats:null});
  assert.equal(q.searchParams.has('upgrade'),false);
  assert.equal(q.searchParams.has('affinity'),false);
  assert.equal(q.searchParams.has('ar'),false);
 }
 const q=makeWeaponCompareCandidatesUrl(names.slice(0,2),[11,15,10,10,10]);
 assert.deepEqual(parseWeaponCompareCandidates(new URL(q,'https://eldenringcalculator.com/weapons/').search),{
  status:'ready',names:names.slice(0,2),stats:[11,15,10,10,10]
 });
 assert.equal(parseWeaponCompareCandidates('?weapon=Uchigatana&upgrade=25').status,'none',
  'Existing fully verified variant share format must remain independent');
});
test('malformed user query cannot sneak in upgrade, arbitrary HTML, duplicate candidates or invented stats',()=>{
 const two=known('Uchigatana','Claymore');
 for(const candidate of [
  ['Uchigatana'],['Uchigatana','Uchigatana'],[...two,...two,'Greatsword'],
  ['<svg>','Claymore'],['\nClaymore','Uchigatana']
 ])assert.throws(()=>makeWeaponCompareCandidatesUrl(candidate),RangeError);
 for(const values of [[0,15,10,10,10],[11,100,10,10,10],[11,15,10,10],['11',15,10,10,10]])
  assert.throws(()=>makeWeaponCompareCandidatesUrl(two,values),RangeError);
 for(const search of [
  '?prefill=1&candidate=Uchigatana','?prefill=1&candidate=Uchigatana&candidate=Uchigatana',
  '?prefill=1&candidate=Uchigatana&candidate=Claymore&upgrade=25',
  '?prefill=1&candidate=Uchigatana&candidate=Claymore&player=11,15,10,10,0',
  '?prefill=1&candidate=Uchigatana&candidate=Claymore&player=11,15,10,10,10&player=10,10,10,10,10',
  '?prefill=1&candidate=%3Csvg%3E&candidate=Claymore',
  '?prefill=1&candidate=Uchigatana&candidate=Claymore&candidate=Uchigatana'
 ])assert.equal(parseWeaponCompareCandidates(search).status,'invalid',search);
});
test('seven crawlable Build examples are fully valid same-origin eight-stat planner URLs',()=>{
 const html=renderKeywordHub('builds',catalog);
 const links=[...html.matchAll(/href="(\.\.\/build-planner\/\?origin=[^"]+)"[^>]*>[^<]*(?:Build Planner)[^<]*<\/a>/g)]
  .map(m=>m[1].replaceAll('&amp;','&'));
 assert.equal(links.length,7);
 const examples=[...getReviewedBuildExamples(),...getClassRunePresetSummaries()];
 assert.equal(examples.length,7);
 links.forEach((href,i)=>{
  const u=new URL(href,'https://eldenringcalculator.com/builds/');
  assert.equal(u.pathname,'/build-planner/');
  const source=examples[i],origin=i<3?source.origin:source.minimumLevelClass;
  assert.equal(u.searchParams.get('origin'),origin);
  if(i<3)assert.equal(u.searchParams.get('stats'),source.stats.join(','));
  else assert.ok(source.stats.every((v,j)=>Number(u.searchParams.get('stats').split(',')[j])>=v),
   'Optimized class target preserves every requested minimum');
  const cls=CLASSES.find(x=>x.name===origin&&!x.dlc);
  assert.ok(cls,'Must not assume optional DLC unlock');
  const valid=source.stats.map((value,j)=>Math.max(value,cls.stats[j]));
  assert.deepEqual(validateStats(valid,cls),valid);
  assert.deepEqual(u.searchParams.get('stats').split(',').map(Number),valid,
   'Class optimizer targets below origin starting stats must be raised in the real Build link');
  assert.equal(buildLevel(cls,valid),i<3?source.level:source.minimumLevel);
  for(const unsupported of ['weapon','affinity','upgrade','damage','ar','tarnished','sote'])
   assert.equal(u.searchParams.has(unsupported),false,unsupported);
 });
});
test('existing SEO URLs, opt-in source and 2-4 slot UI are preserved',()=>{
 const weapons=renderKeywordHub('weapons',catalog),builds=renderKeywordHub('builds',catalog);
 for(const id of ['hub-weapon-compare-open','hub-weapon-compare-clear','hub-weapon-compare-status'])
  assert.ok(weapons.includes('id="'+id+'"'));
 assert.match(weapons,/Select 2–4 weapon names from the local catalog table/);
 assert.match(builds,/planner link raises any attributes below that class/);
 assert.equal((builds.match(/data-hub-build=/g)||[]).length,7);
 assert.ok(weapons.includes('href="../weapon-compare/"'));
 const compareHtml=read('public/weapon-compare/index.html'),app=read('public/src/weapon-compare-app.mjs');
 assert.match(compareHtml,/id="wc-prefill-note"/);
 assert.match(app,/parseWeaponCompareCandidates\(raw\)/);
 assert.match(app,/No affinity, upgrade level or AR was transferred/);
 assert.match(app,/sourceButton\?\.addEventListener\('click'/);
 assert.match(read('public/src/keyword-hubs-client.mjs'),/makeWeaponCompareCandidatesUrl\(\[\.\.\.chosen.values\(\)\]/);
 assert.ok(!weapons.includes('rel="nofollow" href="../weapon-compare/"'));
});
