import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {injectContactFooter,SITE_CONTACT_EMAIL} from '../scripts/site-contact.mjs';
import {SEO_PAGE_INTENT,injectReviewedSeo} from '../scripts/seo-reviewed-metadata.mjs';

const origin='https://eldenringcalculator.com';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const build=read('scripts/build.mjs');
const audit=read('scripts/audit-search-seo.mjs');
const verifier=read('scripts/verify-deployment-artifact.mjs');
const releaseRoutes=Object.keys(SEO_PAGE_INTENT);

test('custom domain is single canonical production origin across active release tooling',()=>{
 assert.equal(origin,'https://eldenringcalculator.com');
 assert.ok(build.includes("const PRODUCTION_ORIGIN='"+origin+"'"));
 assert.ok(audit.includes("const origin='"+origin+"'"));
 assert.ok(verifier.includes("const domain=prod?'"+origin+"'"));
 for(const [name,source] of [['build',build],['seo audit',audit],['deployment verifier',verifier]]){
  assert.equal(source.includes('https://elden-ring-5i9.pages.dev'),false,
   name+' must not use the old site for SEO origin');
 }
 assert.equal((build.match(/'build-planner'/g)||[]).length>=1,true);
 assert.match(build,/releaseEnabled&&RELEASE_INDEX_ROUTES\.includes\(uri\)/,
  'Reviewed pages retain exact indexing gate');
 assert.match(build,/injectContactFooter\(html,\{required:RELEASE_INDEX_ROUTES\.includes\(uri\)\}\)/);
 assert.equal(releaseRoutes.length,10,'No unreviewed routes should become indexable');
});

test('contact link is present exactly once per footer, even when called again',()=>{
 assert.equal(SITE_CONTACT_EMAIL,'contact@eldenringcalculator.com');
 for(const slug of releaseRoutes){
  const html=read('public/'+(slug?slug+'/':'')+'index.html');
  const enhanced=injectContactFooter(html,{required:true});
  const repeated=injectContactFooter(enhanced,{required:true});
  assert.equal(enhanced,repeated,'Build contact addition must be idempotent: '+slug);
  const footer=enhanced.match(/<div class="footer-links">([\s\S]*?)<\/div>/)?.[1];
  assert.ok(footer,'Footer remains visible on '+slug);
  assert.equal((footer.match(/mailto:contact@eldenringcalculator\.com/g)||[]).length,1,
   'Exactly one verified public support destination '+slug);
  assert.ok(footer.includes('>Contact</a>'));
 }
 assert.throws(()=>injectContactFooter('<main></main>',{required:true}),/no standard footer/);
 assert.equal(injectContactFooter('<main></main>'),'<main></main>');
});

test('contact details and verified source rules are not invented',()=>{
 const about=read('public/about/index.html');
 const privacy=read('public/privacy/index.html');
 assert.ok(about.includes('mailto:'+SITE_CONTACT_EMAIL));
 assert.ok(privacy.includes('mailto:'+SITE_CONTACT_EMAIL));
 assert.ok(privacy.includes('Sending an email shares the address and message'));
 assert.ok(about.includes('independent fan-made tool'));
 assert.ok(build.includes("const productionDeployment=process.env.CF_PAGES==='1'&&process.env.CF_PAGES_BRANCH==='main'"));
 assert.ok(!build.includes("public/_redirects"));
 const doc=read('docs/SEO-GEO-DOMAIN-LAUNCH-CHECKLIST.md');
 assert.ok(doc.includes('Bulk Redirects'));
 assert.ok(doc.includes('Subpath matching'));
 assert.ok(doc.includes('Preserve query string'));
 assert.ok(doc.includes('does not, by itself, verify'));
});

test('approved JSON-LD URL and breadcrumb paths can switch hosts without data changes',()=>{
 for(const slug of releaseRoutes){
  const original=read('public/'+(slug?slug+'/':'')+'index.html');
  const html=injectReviewedSeo(original,slug,origin);
  const schema=html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(schema);
  const graph=JSON.parse(schema)['@graph'];
  assert.equal(graph.find(x=>x['@type']==='WebPage').url,
   origin+(slug?'/'+slug+'/':'/'));
  assert.ok(!schema.includes('elden-ring-5i9.pages.dev'));
 }
});
