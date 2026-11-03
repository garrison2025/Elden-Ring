import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SEO_PAGE_INTENT,injectReviewedSeo} from '../scripts/seo-reviewed-metadata.mjs';

const origin='https://eldenringcalculator.com';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const unescape=s=>s.replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>');

test('all eleven reviewed pages share one editorial description across production HTML, OG and schema',()=>{
 assert.equal(Object.keys(SEO_PAGE_INTENT).length,11,'Eleven reviewed page intents approved');
 let differences=0;
 for(const [slug,meta] of Object.entries(SEO_PAGE_INTENT)){
  const path='public/'+(slug?slug+'/':'')+'index.html';
  const raw=read(path);
  const rawDescription=raw.match(/<meta name="description" content="([^"]+)"/)?.[1];
  assert.ok(rawDescription,'Source has a descriptive meta tag: '+path);
  if(unescape(rawDescription)!==meta.description)differences++;
  const html=injectReviewedSeo(raw,slug,origin);
  const descriptions=[...html.matchAll(/<meta name="description" content="([^"]+)"/g)];
  assert.equal(descriptions.length,1,'Exactly one HTML meta description: '+slug);
  assert.equal(unescape(descriptions[0][1]),meta.description,'HTML description matches reviewed editorial source '+slug);
  const social=[...html.matchAll(/<meta property="og:description" content="([^"]+)"/g)];
  assert.equal(social.length,1,'One OG description '+slug);
  assert.equal(unescape(social[0][1]),meta.description);
  const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  assert.equal(graph.find(x=>x['@type']==='WebPage').description,meta.description);
  const tool=graph.find(x=>x['@type']==='WebApplication');
  if(meta.kind==='tool')assert.equal(tool?.description,meta.description);
  else assert.equal(tool,undefined,'No tool schema for non-tool page '+slug);
 }
 assert.ok(differences>=1,'Regression test covers actual pre-existing SEO description mismatch');
});

test('duplicate or missing source descriptions fail closed rather than silently publishing bad snippets',()=>{
 const raw=read('public/build-planner/index.html');
 const match=raw.match(/<meta name="description" content="[^"]+">/)[0];
 assert.throws(()=>injectReviewedSeo(raw+match,'build-planner',origin),/exactly one descriptive search snippet/);
 assert.throws(()=>injectReviewedSeo(raw.replace(match,''),'build-planner',origin),/exactly one descriptive search snippet/);
});

test('production indexing of all HTML routes is independent from source-data certification',()=>{
 const build=read('scripts/build.mjs');
 const seo=read('scripts/audit-search-seo.mjs');
 assert.match(build,/const indexable=releaseEnabled&&RELEASE_INDEX_ROUTES.includes\(uri\)/);
 assert.match(build,/injectPublicResearchSeo/);
 assert.match(seo,/HTML, Open Graph and page\/tool schema descriptions differ/);
 assert.match(seo,/ogDescription!==desc/);
 assert.match(seo,/webPage.description!==desc/);
 assert.ok(!Object.hasOwn(SEO_PAGE_INTENT,'weapon-ar-calculator'));
 assert.ok(!Object.hasOwn(SEO_PAGE_INTENT,'damage-calculator'));
});
