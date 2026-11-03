import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('Google-facing homepage content and seven core tool links work without JavaScript',()=>{
 const html=source('public/index.html');
 assert.match(html,/<h1>Elden Ring calculators\./);
 assert.ok(html.includes('<main class="container">'));
 assert.ok(html.includes('id="tools-title"'));
 assert.ok(html.includes('id="research-title"'));
 assert.ok(html.includes('id="which-calculator"'));
 assert.ok(!/<script\b[^>]*\bsrc\s*=/i.test(html),'Homepage should not import a JS module graph');
 assert.ok(!/<script\b[^>]*type=["']module["']/i.test(html));
 assert.ok(!/<link\b[^>]*rel=["']modulepreload["']/i.test(html));
 assert.ok(!/\bon(?:click|load|input|submit)=/i.test(html),'Do not require inline JS for home links');
 const reviewed=html.match(/<div class="tool-cards">([\s\S]*?)<\/div>/)?.[1];
 assert.ok(reviewed,'Static reviewed tool directory present');
 const paths=['build-planner/','class-optimizer/','level-rune-calculator/',
  'equip-load-calculator/','respec-planner/','soft-caps/',
  'weapon-upgrade-calculator/'];
 for(const href of paths)
  assert.ok(reviewed.includes('href="'+href+'"'),'Important tool remains crawlable '+href);
 assert.equal((reviewed.match(/class="panel tool-card"/g)||[]).length,7);
});

test('three complex calculators retain shared entrypoint; Rune uses a smaller dedicated module',()=>{
 for(const slug of ['build-planner','class-optimizer','equip-load-calculator']){
  const html=source('public/'+slug+'/index.html');
  assert.match(html,/<script type="module" src="\.\.\/src\/app\.mjs"><\/script>/,
   'Interactive calculator must still initialize '+slug);
 }
 const runePage=source('public/level-rune-calculator/index.html');
 assert.match(runePage,/<script type="module" src="\.\.\/src\/rune-app\.mjs"><\/script>/);
 const runeEntry=source('public/src/rune-app.mjs');
 assert.match(runeEntry,/if\(document\.body\.dataset\.page==='rune'\)/);
 const app=source('public/src/app.mjs');
 assert.match(app,/if\(page==='build'\)initBuild\(\)/);
 assert.match(app,/else if\(page==='class'\)initClass\(\)/);
 assert.match(app,/else if\(page==='equip'\)initEquip\(\)/);
 const motion=source('public/src/ui-motion.mjs');
 assert.match(motion,/const outputIds=OUTPUTS\[document\.body\?\.dataset\?\.page\]\?\?\[\]/,
  'Home has no result animation target to lose');
});

test('production SEO retains non-executable JSON-LD on home without loading app.mjs',()=>{
 const audit=source('scripts/audit-search-seo.mjs');
 const build=source('scripts/build.mjs');
 const metadata=source('scripts/seo-reviewed-metadata.mjs');
 assert.match(audit,/Homepage loads unused executable JS\/module preloads/);
 assert.match(build,/html=injectReviewedSeo\(html,uri,url\)/);
 assert.match(metadata,/application\/ld\+json/);
 assert.ok(!source('public/index.html').includes('src/app.mjs'));
});
