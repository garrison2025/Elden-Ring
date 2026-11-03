import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SEO_PAGE_INTENT,injectReviewedSeo} from '../scripts/seo-reviewed-metadata.mjs';

const origin='https://reviewed-site.example.org';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const decode=s=>s.replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>');
const slugs=Object.keys(SEO_PAGE_INTENT);

test('every released non-home route has one accessible visible breadcrumb matching JSON-LD',()=>{
 assert.equal(slugs.length,10,'The reviewed route allowlist is unchanged.');
 for(const slug of slugs){
  const html=injectReviewedSeo(read('public/'+(slug?slug+'/':'')+'index.html'),slug,origin);
  const graphs=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.equal(graphs.length,1,'One JSON-LD graph for '+(slug||'/'));
  const graph=JSON.parse(graphs[0][1])['@graph'];
  const page=graph.find(x=>x['@type']==='WebPage');
  const structured=graph.filter(x=>x['@type']==='BreadcrumbList');
  const visible=[...html.matchAll(/<nav class="seo-breadcrumb" aria-label="Breadcrumb"><ol><li><a href="\.\.\/">([^<]+)<\/a><\/li><li aria-current="page">([^<]+)<\/li><\/ol><\/nav>/g)];
  if(!slug){
   assert.equal(visible.length,0,'Homepage has no breadcrumb');
   assert.equal(structured.length,0,'Homepage must not advertise a false trail');
   assert.equal(page.breadcrumb,undefined);
   continue;
  }
  assert.equal(visible.length,1,'One readable breadcrumb for '+slug);
  assert.equal(structured.length,1,'One structured breadcrumb for '+slug);
  assert.deepEqual(structured[0].itemListElement.map(x=>[x.position,x.name,x.item]),[
   [1,'Elden Ring Calculator',origin+'/'],
   [2,SEO_PAGE_INTENT[slug].name,origin+'/'+slug+'/']
  ]);
  assert.equal(decode(visible[0][1]),structured[0].itemListElement[0].name);
  assert.equal(decode(visible[0][2]),structured[0].itemListElement[1].name);
  assert.deepEqual(page.breadcrumb,{'@id':origin+'/'+slug+'/#breadcrumbs'});
  assert.ok(html.indexOf('class="seo-breadcrumb"')<html.indexOf('<section class="hero"'),
   'Breadcrumb is before visible hero on '+slug);
  assert.ok(html.includes('<main class="container"><nav class="seo-breadcrumb"'));
 }
});

test('breadcrumb injection is fail-closed on unsupported layouts and duplicates',()=>{
 const original=read('public/build-planner/index.html');
 assert.throws(()=>injectReviewedSeo(original.replace('<main class="container">','<main>'),
  'build-planner',origin),/one main/);
 assert.throws(()=>injectReviewedSeo(original.replace('<main class="container">',
  '<main class="container"><nav class="seo-breadcrumb">duplicate</nav>'),
  'build-planner',origin),/duplicate breadcrumb/);
 assert.throws(()=>injectReviewedSeo(original,'damage-calculator',origin),/reviewed route/);
});

test('homepage answers distinct live tool intents without research doorway URLs',()=>{
 const page=read('public/index.html');
 const section=page.match(/<section class="panel info home-intent-guide"([\s\S]*?)<\/section>/)?.[0];
 assert.ok(section,'Static guide should exist without JavaScript');
 assert.match(section,/<h2 id="home-intent-guide-title">Which Elden Ring calculator should I use first\?/);
 assert.equal((section.match(/<h3>/g)||[]).length,3);
 for(const target of ['build-planner/','class-optimizer/','level-rune-calculator/',
  'weapon-upgrade-calculator/','equip-load-calculator/','respec-planner/','soft-caps/'])
  assert.ok(section.includes('href="'+target+'"'),'Link to reviewed intent '+target);
 assert.ok(section.includes('does not calculate smithing rune fees'));
 const css=read('public/assets/style.css');
 assert.ok(css.includes('.seo-breadcrumb li[aria-current="page"]'));
 assert.ok(css.includes('body[data-page="home"] .home-intent-grid'));
 assert.ok(css.includes('@media(max-width:900px)'));
});
