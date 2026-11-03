import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {injectReviewedSeo,SEO_PAGE_INTENT} from '../scripts/seo-reviewed-metadata.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const brand='Elden Ring Calculator';
const rawPages=['public/404.html','public/index.html',...readdirSync(new URL('../public/',import.meta.url),{withFileTypes:true})
 .filter(x=>x.isDirectory()).map(x=>'public/'+x.name+'/index.html')
 .filter(p=>{try{read(p);return true}catch{return false}})];
const origin='https://eldenringcalculator.com';

test('all static HTML pages use one site name, with no old Build Lab wordmark',()=>{
 assert.equal(rawPages.length,26,'All established HTML routes stay present');
 for(const path of rawPages){
  const html=read(path);
  assert.ok(!html.includes('BUILD<span class="gold">LAB</span>'),path+' old header logo');
  assert.ok(!html.includes('✧ BUILD LAB'),path+' old footer logo');
  assert.ok(!html.includes('Build Lab'),path+' legacy site brand');
  assert.ok(!html.includes('BUILD LAB'),path+' legacy all-capital brand');
  if(html.includes('<a class="brand"')){
   assert.ok(html.includes('class="brand-name">ELDEN RING <span class="gold">CALCULATOR</span>'),path+' branded header');
  }
  if(html.includes('class="footer-brand"'))
   assert.ok(html.includes('ELDEN RING CALCULATOR'),path+' footer name');
 }
});

test('schema, social metadata, breadcrumb and deployment manifest use matching site name',()=>{
 const code=read('scripts/seo-reviewed-metadata.mjs');
 const build=read('scripts/build.mjs');
 const audit=read('scripts/audit-search-seo.mjs');
 assert.ok(build.includes("product:'"+brand+"'"));
 assert.ok(audit.includes("items[0].name!=='"+brand+"'"));
 assert.equal(Object.keys(SEO_PAGE_INTENT).length,11);
 for(const slug of Object.keys(SEO_PAGE_INTENT)){
  const source=read('public/'+(slug?slug+'/':'')+'index.html');
  const html=injectReviewedSeo(source,slug,origin);
  assert.ok(html.includes('<meta property="og:site_name" content="'+brand+'">'));
  const schema=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  assert.equal(schema.find(x=>x['@type']==='WebSite').name,brand);
  assert.equal(schema.find(x=>x['@type']==='WebPage').url,origin+(slug?'/'+slug+'/':'/'));
  if(slug){
   assert.equal(schema.find(x=>x['@type']==='BreadcrumbList').itemListElement[0].name,brand);
   assert.ok(html.includes('<li><a href="../">'+brand+'</a></li>'));
  }
 }
 assert.ok(!code.includes('Elden Ring Build Lab'));
});

test('responsive wordmark uses current brand colors and has no new animations',()=>{
 const css=read('public/assets/style.css');
 const block=css.slice(css.lastIndexOf('/* Elden Ring Calculator identity'));
 assert.match(block,/\.site-header \.brand \.brand-name/);
 assert.match(block,/\.site-header \.brand \.brand-name>\.gold/);
 assert.match(block,/@media\(max-width:480px\)/);
 assert.ok(!block.includes('@keyframes'));
 assert.ok(!block.includes('animation:'));
 assert.match(read('public/404.html'),/content="#0D1015"/);
 assert.match(read('public/about/index.html'),/not sponsored by, endorsed by or affiliated with those companies/);
});