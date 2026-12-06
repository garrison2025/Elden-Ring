import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {refineWorkspace} from '../scripts/workspace-refinement.mjs';
test('only links to actual existing sections, keeps headings unchanged and adds no script',()=>{
 const html='<html><head></head><body><main><section class="hero"><h1>Damage</h1></section><div id="enemy-profile-library"></div><section id="scadutree-workspace"></section></main></body></html>';
 const result=refineWorkspace(html,'damage-calculator');
 assert.match(result,/href="#enemy-profile-library"/);assert.match(result,/href="#scadutree-workspace"/);assert.doesNotMatch(result,/href="#damage-enemy-fields"/);
 assert.equal(result.match(/<h1>Damage<\/h1>/g).length,1);assert.doesNotMatch(result,/<script/);assert.equal(refineWorkspace(result,'damage-calculator'),result);
});
test('all-page styling is bounded, static and supports reduced motion; home no extra scripts',()=>{
 const css=readFileSync(new URL('../public/assets/workspace-refinement.css',import.meta.url),'utf8');
 assert.ok(css.length<7000);assert.match(css,/prefers-reduced-motion/);assert.doesNotMatch(css,/@import|url\(/);
 const h=refineWorkspace('<html><head></head><body></body></html>','');
 assert.match(h,/href="assets\/workspace-refinement.css"/);assert.doesNotMatch(h,/<script|erc-section-index/);
});

test('legacy navigation adds a mobile disclosure from the same existing links',async()=>{
 const {injectToolNavigation}=await import('../scripts/navigation.mjs');
 const html='<header class="site-header"><div><nav class="nav"><a href="../weapon-database/">Weapons</a></nav></div></header>';
 const out=injectToolNavigation(html,'spell-calculator');assert.match(out,/<details class="mobile-menu">/);assert.match(out,/<nav aria-label="Mobile navigation"><a href="\.\.\/weapon-database\/">Weapons<\/a>/);assert.equal(injectToolNavigation(out,'spell-calculator'),out);
});

test('static skip link targets a programmatically focusable main without extra scripts',()=>{
 const out=refineWorkspace('<html><head></head><body><header></header><main class="container"><h1>Tool</h1></main></body></html>','stat-calculator');
 assert.match(out,/<body><a class="erc-skip-link" href="#erc-main-content">Skip to main content<\/a>/);
 assert.match(out,/<main class="container" id="erc-main-content" tabindex="-1">/);
 assert.doesNotMatch(out,/<script/);assert.equal(refineWorkspace(out,'stat-calculator'),out);
});
