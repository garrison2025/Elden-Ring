import {getReviewedBuildExamples} from '../public/src/build-seo-examples.mjs';
import {commas} from '../public/src/core.mjs';
export const BUILD_SEO_EXAMPLE_MARKER='<!-- BUILD_SEO_QUICK_EXAMPLES -->';
const e=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
export function renderBuildSeoExamples(){
 const cards=getReviewedBuildExamples().map(row=>
  '<article class="build-seo-sample">'+
  '<div class="build-seo-sample-heading"><h4>'+e(row.label)+'</h4>'+
  '<span class="build-seo-alloc">+'+row.levelsGained+' points above origin</span></div>'+
  '<p>'+e(row.purpose)+'</p>'+
  '<p class="note">'+e(row.explanation)+'</p>'+
  '<dl class="build-seo-statline">'+
  ['VIG','MND','END','STR','DEX','INT','FAI','ARC']
   .map((label,i)=>'<div><dt>'+label+'</dt><dd>'+row.stats[i]+'</dd></div>').join('')+
  '</dl>'+
  '<p class="build-seo-runes">Runes from '+e(row.origin)+' starting level '+row.startingLevel+
   ' to level '+row.level+': <strong>'+commas(row.runesFromOrigin)+'</strong>.</p>'+
  '<button class="btn alt" type="button" data-build-example="'+row.id+
   '" aria-label="Load '+e(row.origin)+' level '+row.level+' example into the build calculator">'+
   'Try this level '+row.level+' allocation</button></article>'
 ).join('\n');
 return '<section class="build-seo-examples" id="build-quick-examples" aria-labelledby="build-examples-title">'+
  '<div class="eyebrow">Reproducible examples · no meta-build claims</div>'+
  '<h3 id="build-examples-title">Example Elden Ring character builds: level 11, 50 and 150</h3>'+
  '<p>Not sure how a character builder works? These are <strong>illustrative attribute budgets</strong>, '+
   'not promised best weapons or PvP/meta builds. Each example uses one real original starting '+
   'class, its eight starting attributes, the local level formula and the documented rune cost. '+
   'Click to load the exact values into the calculator above without creating a new search URL.</p>'+
  '<div class="build-seo-examples-grid">'+cards+'</div>'+
  '<p id="build-example-feedback" class="note" role="status" aria-live="polite">'+
   'Choosing a sample replaces the current class and stat inputs and clears the optional selected weapon, '+
   'but does not overwrite a locally saved build. Any pinned A/B comparison stays available.</p>'+
  '<p class="note">For the minimum-level class for a target spread, use the '+
   '<a href="../class-optimizer/">starting class optimizer</a>. To examine '+
   'additional rune costs between any two levels, use the '+
   '<a href="../level-rune-calculator/#rune-level-chart">level-up rune cost calculator and chart</a>. '+
   'These examples are calculations, not verified character damage or equipment recommendations.</p>'+
  '</section>';
}
export function injectBuildSeoExamples(html){
 if(typeof html!=='string'||html.split(BUILD_SEO_EXAMPLE_MARKER).length!==2)
  throw new Error('Expected exactly one Build SEO sample marker in reviewed source HTML.');
 return html.replace(BUILD_SEO_EXAMPLE_MARKER,renderBuildSeoExamples());
}
