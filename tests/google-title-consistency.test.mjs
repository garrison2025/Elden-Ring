import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SEO_PAGE_INTENT,injectReviewedSeo} from '../scripts/seo-reviewed-metadata.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const origin='https://eldenringcalculator.com';
const decode=s=>s.replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'");
const expected=Object.freeze({
 '':'Elden Ring Calculators – Build, Rune & Equip Load Tools',
 'build-planner':'Elden Ring Build Calculator & Character Planner',
 'class-optimizer':'Elden Ring Starting Class Calculator & Optimizer',
 'level-rune-calculator':'Elden Ring Level & Rune Calculator – Costs by Level',
 'equip-load-calculator':'Elden Ring Equip Load Calculator – Roll Thresholds',
 'respec-planner':'Elden Ring Respec Calculator – Reallocate Stats',
 'soft-caps':'Elden Ring Soft Caps – All Stat Breakpoints',
 'weapon-upgrade-calculator':'Elden Ring Smithing Stone Calculator – Regular & Somber',
 'weapon-requirements':'Elden Ring Weapon Requirements Calculator – 1H & 2H STR',
 'about':'About Elden Ring Calculator',
 'privacy':'Privacy Policy | Elden Ring Calculator'
});

test('all eleven indexable pages have a concise non-competing search title and real source content',()=>{
 assert.deepEqual(Object.keys(SEO_PAGE_INTENT).sort(),Object.keys(expected).sort());
 const seen=new Set();
 for(const [slug,chosen] of Object.entries(expected)){
  const source=read('public/'+(slug?slug+'/':'')+'index.html');
  const rawTitle=source.match(/<title>([^<]+)<\/title>/gi);
  assert.equal(rawTitle?.length,1,'Exactly one raw HTML title '+slug);
  const title=decode(rawTitle[0].replace(/<\/?title>/g,''));
  assert.equal(title,chosen,'Source title must remain answer-first '+slug);
  assert.equal(SEO_PAGE_INTENT[slug].name,title,'Schema content and title cannot diverge '+slug);
  assert.ok(title.length<68,'Search title should be concise; '+slug+' length '+title.length);
  assert.ok(!seen.has(title),'Duplicate approved title '+slug);
  seen.add(title);
  assert.ok(/<h1(?:\s[^>]*)?>[^]*?<\/h1>/.test(source),'Readable H1 '+slug);
  if(SEO_PAGE_INTENT[slug].kind==='tool'){
   assert.ok(!title.endsWith(' | Elden Ring Calculator'),
    'Tool titles should not repeat the site name boilerplate '+slug);
   assert.ok(title.startsWith('Elden Ring '),'Clear game/tool context '+slug);
  }
 }
});

test('rendered page title, Open Graph title, WebPage and breadcrumb are a single identity',()=>{
 for(const [slug,chosen] of Object.entries(expected)){
  const page=injectReviewedSeo(read('public/'+(slug?slug+'/':'')+'index.html'),slug,origin);
  const og=page.match(/<meta property="og:title" content="([^"]+)">/g);
  assert.equal(og?.length,1,'One OG title '+slug);
  assert.equal(decode(og[0].match(/content="([^"]+)"/)[1]),chosen);
  const schema=JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  assert.equal(schema.find(x=>x['@type']==='WebPage')?.name,chosen);
  assert.equal(schema.find(x=>x['@type']==='WebSite')?.name,'Elden Ring Calculator');
  assert.equal(decode(page.match(/<meta property="og:site_name" content="([^"]+)">/)[1]),'Elden Ring Calculator');
  const bread=schema.find(x=>x['@type']==='BreadcrumbList');
  if(slug){
   assert.equal(bread.itemListElement[1].name,chosen);
   assert.ok(page.includes('<li aria-current="page">'+chosen.replaceAll('&','&amp;')+'</li>')||
    page.includes('<li aria-current="page">'+chosen+'</li>'),
    'User-visible breadcrumb matches page title '+slug);
  }else assert.equal(bread,undefined);
 }
});

test('release audit rejects title graph drift and invented ratings',()=>{
 const audit=read('scripts/audit-search-seo.mjs');
 assert.match(audit,/HTML title, Open Graph and WebPage\/WebSite names differ/);
 assert.match(audit,/ogTitle!==title/);
 assert.match(audit,/webPage.name!==title/);
 const metadata=read('scripts/seo-reviewed-metadata.mjs');
 assert.ok(!metadata.includes('aggregateRating'));
 assert.ok(!metadata.includes('ratingValue'));
});
