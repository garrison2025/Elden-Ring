import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {installBuildInlineSummary} from '../public/src/build-inline-summary.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const html=read('public/build-planner/index.html');
const css=read('public/assets/style.css');
const app=read('public/src/app.mjs');
const code=read('public/src/build-inline-summary.mjs');

test('Build Planner summary exposes canonical results with accessible in-page navigation',()=>{
 assert.equal(html.split('id="build-inline-preview"').length-1,1);
 assert.equal(html.split('id="build-inline-level"').length-1,1);
 assert.equal(html.split('id="build-inline-runes"').length-1,1);
 assert.equal(html.split('id="build-result-panel"').length-1,1);
 assert.match(html,/<nav class="build-seo-jumps build-journey-nav" aria-label="Build Planner sections">/);
 for(const anchor of ['#build-character','#build-result-panel','#build-quick-examples',
  '#build-ab-title','#build-loadout','#build-planner-workflow']){
  assert.ok(html.includes('href="'+anchor+'"'),'Existing and result links must remain: '+anchor);
 }
 assert.match(html,/href="#stat-grid">↑ Back to eight-stat editor/);
 assert.match(html,/<section class="panel results" id="build-result-panel" tabindex="-1"/);
 assert.ok(html.includes('aria-label="Live character summary"'));
 assert.ok(html.includes('Read-only preview of the result panel below'));
 assert.equal((html.match(/id="build-level"/g)||[]).length,1,
  'Canonical displayed build level remains the single authoritative result node');
 assert.equal((html.match(/id="build-runecost"/g)||[]).length,1);
 assert.ok(html.includes('<!-- BUILD_SEO_QUICK_EXAMPLES -->'),
  'Build SEO example injection must remain crawlable and independent');
});

test('summary mirrors existing DOM only; no new formula, URL, storage, fetch or polling',()=>{
 assert.equal(installBuildInlineSummary(),0,'Server-side import must have no effects');
 assert.match(code,/MutationObserver/);
 assert.match(code,/source\.textContent\.trim\(\)/);
 assert.match(code,/text&&text!=='—'\?text:'—'/);
 for(const name of ['runeRange','buildLevel','targetFromRunes','fetch(',
  'history.','location.','localStorage','sessionStorage','setInterval',
  'setTimeout','requestAnimationFrame'])
  assert.equal(code.includes(name),false,'No alternate logic: '+name);
 assert.match(app,/if\(page==='build'\)installBuildInlineSummary\(\);\s*installResultMicrofeedback\(\);/);
 assert.match(css,/Final Build Planner UX polish/);
 assert.match(css,/\.build-journey-nav a:focus-visible/);
 assert.match(css,/@media\(max-width:650px\)/);
 assert.match(css,/\.build-inline-preview-values\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
});

test('all original tool page content and approved link destinations are preserved',()=>{
 assert.match(html,/Elden Ring Build Calculator &amp; Character Planner/);
 assert.match(html,/id="build-smithing-shortlist-panel"/);
 assert.match(html,/id="build-portable-json"/);
 assert.match(html,/id="build-combined-backup"/);
 assert.match(html,/id="build-target-level-budget"/);
 assert.match(html,/id="build-ab-title"/);
 assert.match(html,/id="build-loadout"/);
 assert.match(html,/id="build-planner-workflow"/);
 assert.match(html,/href="\.\.\/level-rune-calculator\//);
 assert.ok(!code.includes('innerHTML'),'Never replace verified result markup');
});
