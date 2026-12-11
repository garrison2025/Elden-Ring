import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {installResultMicrofeedback} from '../public/src/ui-motion.mjs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const css=read('public/assets/style.css');
const home=read('public/index.html');
const core=read('public/src/core.mjs');
const app=read('public/src/app.mjs');
const rune=read('public/src/rune-app.mjs');
const respec=read('public/src/respec-app.mjs');
const upgrade=read('public/src/upgrade-materials-app.mjs');
const ui=read('public/src/ui-motion.mjs');
const build=read('scripts/build.mjs');

test('presentation is progressive: same routes, original homepage H1, CSS only decorative ring',()=>{
 assert.match(home,/<h1>Elden Ring calculators\. <em>Make every level count\.<\/em><\/h1>/);
 assert.match(css,/@keyframes ui-orbit-outer/);
 assert.match(css,/@keyframes ui-orbit-inner/);
 assert.match(css,/body\[data-page="home"\] \.hero-ring\.ring-outer/);
 assert.match(css,/\.tool-card:focus-visible/);
 assert.match(css,/\.tool-layout>\.panel\.results/);
 assert.match(css,/@media\(max-width:570px\)/);
 assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
 assert.match(css,/\.hero-ring\.ring-outer\{animation:none/);
 assert.match(css,/\.ratio #load-bar\{transition:none!important/);
 assert.match(css,/body\[data-page="home"\] \.hero-actions\{display:grid/);
 assert.match(build,/RELEASE_INDEX_ROUTES=Object\.freeze/);
 assert.equal(home.includes('src/ui-motion.mjs'),false,'No extra browser request on homepage');
});

test('visual module does not participate in math, stored state, URLs or network requests',()=>{
 assert.equal(installResultMicrofeedback(),0,'import is inert outside a browser');
 assert.match(ui,/MutationObserver/);
 assert.match(ui,/prefers-reduced-motion/);
 assert.match(ui,/visibilityState/);
 assert.match(ui,/\.animate\(/);
 for(const token of ['fetch(', 'localStorage', 'sessionStorage', 'history.', 'location.', 'runeCostForLevel', 'planUpgradeMaterials', 'setInterval', 'setTimeout'])
  assert.equal(ui.includes(token),false,'Visual module must not use '+token);
 for(const [source,anchor] of [
  [app,"installResultMicrofeedback();"],
  [rune,"installResultMicrofeedback();"],
  [respec,"installResultMicrofeedback();"],
  [upgrade,"installResultMicrofeedback();"]
 ])assert.equal(source.split(anchor).length-1,1);
 assert.match(app,/if\(page==='build'\)initBuild\(\)/);
 assert.match(rune,/if\(document\.body\.dataset\.page==='rune'\)/);
 assert.match(respec,/render\(\);\s*installResultMicrofeedback\(\);\s*$/);
 assert.match(upgrade,/installResultMicrofeedback\(\);\s*$/);
 assert.match(core,/export function runeRange\(start,target\)/);
 assert.match(core,/export function loadTier\(weight,maxWeight\)/);
});

test('decorative hero rings settle within four seconds instead of looping',()=>{
 for(const name of ['outer','inner']){
  const declarations=[...css.matchAll(new RegExp('animation:\\s*ui-orbit-'+name+'\\s+([^;}]*)','g'))].map(x=>x[1].trim());
  assert.deepEqual(declarations,['4s ease-out 1 both']);
 }
 assert.match(css,/@keyframes ui-orbit-outer\{[^]*?to\{transform:rotate\(-16deg\)\}\}/);
 assert.match(css,/@keyframes ui-orbit-inner\{[^]*?to\{transform:rotate\(-16deg\)\}\}/);
});
