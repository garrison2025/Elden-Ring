import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SEO_PAGE_INTENT,injectReviewedSeo} from '../scripts/seo-reviewed-metadata.mjs';
import {CLASSES,buildLevel,runeRange,runeCostForLevel,farmingRunsNeeded,loadTier} from '../public/src/core.mjs';

const origin='https://elden-test.example.org';
const approved=['','build-planner','class-optimizer','equip-load-calculator',
 'level-rune-calculator','about','privacy','respec-planner','soft-caps','weapon-upgrade-calculator','weapon-requirements'];
const read=slug=>readFileSync(new URL('../public/'+(slug?slug+'/':'')+'index.html',import.meta.url),'utf8');
test('exact eleven reviewed page intents are original, canonical and without review/ratings inflation',()=>{
 assert.deepEqual(Object.keys(SEO_PAGE_INTENT).sort(),approved.slice().sort());
 for(const slug of approved){
  const html=injectReviewedSeo(read(slug),slug,origin);
  const pathname=slug?'/'+slug+'/':'/';
  assert.equal((html.match(/<script type="application\/ld\+json">/g)||[]).length,1);
  const match=html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  const parsed=JSON.parse(match[1]);
  assert.equal(parsed['@context'],'https://schema.org');
  const graph=parsed['@graph'];
  const webpage=graph.find(x=>x['@type']==='WebPage');
  assert.equal(webpage.url,origin+pathname);
  assert.equal(webpage.inLanguage,'en-US');
  assert.equal(webpage.name,SEO_PAGE_INTENT[slug].name);
  assert.equal(graph.find(x=>x['@type']==='WebSite').url,origin+'/');
  assert.equal(graph.filter(x=>x['@type']==='BreadcrumbList').length,slug?1:0);
  assert.equal(graph.filter(x=>x['@type']==='WebApplication').length,SEO_PAGE_INTENT[slug].kind==='tool'?1:0);
  if(SEO_PAGE_INTENT[slug].kind==='tool'){
   const app=graph.find(x=>x['@type']==='WebApplication');
   assert.equal(app.isAccessibleForFree,true);
   assert.equal(app.offers.price,'0');
   assert.equal(app.applicationCategory,'GameApplication');
  }
  assert.equal(html.includes('aggregateRating'),false);
  assert.equal(html.includes('"review"'),false);
  assert.equal(html.includes('og:image'),false,'No fabricated image URL');
  assert.equal(html.includes('ratingValue'),false,'No fabricated ratings');
  assert.ok(html.includes('property="og:url" content="'+origin+pathname+'"'));
  assert.ok(html.includes('name="twitter:card" content="summary"'));
  assert.equal((html.match(/property="og:title"/g)||[]).length,1);
 }
});
test('withheld pages and malformed origins cannot gain SEO markup',()=>{
 const html=read('class-optimizer');
 for(const slug of ['weapon-ar-calculator','damage-calculator','validation-status','updates',
  'weapon-database','unknown','__proto__'])
  assert.throws(()=>injectReviewedSeo(html,slug,origin),RangeError,slug);
 for(const o of ['http://example.org','https://evil.org/path','javascript:alert(1)',''])
  assert.throws(()=>injectReviewedSeo(html,'class-optimizer',o),RangeError,o);
 assert.throws(()=>injectReviewedSeo('<html lang="en"><h1>Fake</h1></html>','class-optimizer',origin),Error);
});
test('new original worked examples match actual shipped formulas and link to another indexed tool',()=>{
 const rune=read('level-rune-calculator');
 const equipment=read('equip-load-calculator');
 const classes=read('class-optimizer');
 const build=read('build-planner');
 assert.equal(runeCostForLevel(10),829);
 assert.equal(runeRange(10,20),16005);
 assert.equal(farmingRunsNeeded(10,20,0,3500),5);
 for(const value of ['829','16,005','3,500','5 whole runs'])
  assert.ok(rune.includes(value),'Rune worked example '+value);
 assert.equal(loadTier(21,70).tier,'Medium');
 assert.equal(loadTier(49,70).tier,'Heavy');
 assert.equal(loadTier(70,70).tier,'Overloaded');
 for(const value of ['21 ÷ 70 = 30%','49','heavy','70'])
  assert.ok(equipment.includes(value),'Equip load worked example '+value);
 const wretch=CLASSES.find(x=>x.name==='Wretch');
 assert.equal(buildLevel(wretch,[15,10,10,10,10,10,10,10]),6);
 assert.equal(buildLevel(wretch,[15,10,10,15,10,10,10,10]),11);
 assert.ok(classes.includes('level 6'));
 assert.ok(build.includes('level 11'));
 for(const content of [rune,equipment,classes,build]){
  assert.ok(content.includes('Worked example'));
  assert.ok(content.includes('../build-planner/')||content.includes('../class-optimizer/'));
 }
});
