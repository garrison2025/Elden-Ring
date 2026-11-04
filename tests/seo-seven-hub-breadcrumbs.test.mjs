import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {HUB_ROUTES,renderKeywordHub} from '../scripts/keyword-hubs.mjs';
import {injectPublicResearchSeo} from '../scripts/seo-public-research.mjs';
const catalog=JSON.parse(readFileSync(new URL('../public/data/community-weapon-catalog.json',import.meta.url),'utf8'));
const origin='https://eldenringcalculator.com';
const extract=html=>JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
test('seven actual readable hub breadcrumbs exactly agree with current titles, canonical urls and JSON-LD',()=>{
 assert.equal(HUB_ROUTES.length,7);
 for(const slug of HUB_ROUTES){
  const raw=renderKeywordHub(slug,catalog),html=injectPublicResearchSeo(raw,slug,origin);
  const url=origin+'/'+slug+'/';
  assert.equal((html.match(/class="seo-breadcrumb"/g)||[]).length,1,slug);
  assert.equal((html.match(/<script type="application\/ld\+json">/g)||[]).length,1,slug);
  const graph=extract(html),page=graph.find(x=>x['@type']==='WebPage');
  const title=page.name;
  const crumbs=graph.filter(x=>x['@type']==='BreadcrumbList');
  assert.equal(crumbs.length,1,slug);
  assert.equal(crumbs[0]['@id'],url+'#breadcrumbs');
  assert.deepEqual(page.breadcrumb,{'@id':url+'#breadcrumbs'});
  assert.deepEqual(crumbs[0].itemListElement.map(x=>[x.position,x.name,x.item]),[
   [1,'Elden Ring Calculator',origin+'/'],
   [2,title,url]
  ],slug);
  assert.ok(html.includes('<main class="container hub-page"><nav class="seo-breadcrumb"'),slug);
  assert.ok(html.includes('<a href="../">Elden Ring Calculator</a>'),slug);
  assert.ok(!html.includes('FAQPage')&&!html.includes('aggregateRating'),slug);
 }
});
test('the structured hierarchy rejects missing or duplicated visible breadcrumbs',()=>{
 const original=renderKeywordHub('spells',catalog);
 const crumb=original.match(/<nav class="seo-breadcrumb"[\s\S]*?<\/nav>/)?.[0];
 assert.ok(crumb);
 assert.throws(()=>injectPublicResearchSeo(original.replace(crumb,''),'spells',origin),/breadcrumb/);
 assert.throws(()=>injectPublicResearchSeo(original.replace(crumb,crumb+crumb),'spells',origin),/breadcrumb/);
 assert.throws(()=>injectPublicResearchSeo(original.replace('aria-current="page">','aria-current="page">Wrong!'),'spells',origin),/breadcrumb/);
});
test('non-hub research pages keep plain WebPage schema, not a fake breadcrumb',()=>{
 const raw=readFileSync(new URL('../public/weapon-ar-calculator/index.html',import.meta.url),'utf8');
 const html=injectPublicResearchSeo(raw,'weapon-ar-calculator',origin);
 const graph=extract(html);
 assert.equal(graph.filter(x=>x['@type']==='BreadcrumbList').length,0);
 assert.equal(graph.find(x=>x['@type']==='WebPage').breadcrumb,undefined);
});
test('homepage links to seven hubs with descriptions of the actual new task',()=>{
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 for(const slug of HUB_ROUTES)assert.ok(html.includes('href="'+slug+'/"'));
 for(const phrase of [
  'Strength, Dexterity and Faith minimum requirements',
  'How to cast incantations',
  'Strength, Faith and bleed build decision paths'
 ])assert.ok(html.includes(phrase));
 assert.ok(html.includes('id="research-title"'));
 assert.equal((html.match(/class="panel hub-home-card"/g)||[]).length,7);
});
