/**
 * Static, original worked examples for the SAME indexed Class Optimizer URL.
 * Presets and numbers come from its shipped pure client calculations.
 */
import {getClassRunePresetSummaries} from '../public/src/class-rune-compare.mjs';
export const CLASS_RUNE_SCENARIOS_MARKER='<!-- CLASS_RUNE_SCENARIOS -->';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const number=n=>new Intl.NumberFormat('en-US').format(n);
export function renderClassRuneScenarios(){
 const rows=getClassRunePresetSummaries().map(p=>
  '<tr><th scope="row">'+esc(p.label)+'</th>'+
  '<td>'+esc(p.minimumLevelClass)+' · RL '+p.minimumLevel+'</td>'+
  '<td>'+esc(p.minimumRuneClass)+' · '+number(p.minimumRunes)+' runes to RL '+p.runeWinnerLevel+'</td>'+
  '<td><button class="btn alt class-preset-action" type="button" data-class-preset="'+
   p.id+'" aria-label="Try '+esc(p.label)+' target stats in the class optimizer">Try target</button></td></tr>'
 ).join('');
 return [
  '<section class="panel info class-rune-examples" id="class-rune-examples" aria-labelledby="class-rune-examples-title">',
  '<div class="eyebrow">Calculated examples · ten base-game origins</div>',
  '<h2 id="class-rune-examples-title">Best starting class by level versus runes</h2>',
  '<p>A lowest-final-level class and a fewest-runes-from-a-fresh-start class can be different.'+
  ' The former saves character levels; the latter minimizes only the incremental level-up runes paid'+
  ' from each origin’s actual starting level. Neither judges starting equipment or combat effectiveness.'+
  ' Select an example to use its eight minimum attributes in the interactive comparison above.</p>',
  '<div class="table-wrap seo-table-scroll" role="region" tabindex="0" aria-label="Four class optimization target examples">',
  '<table class="datatable class-rune-example-table"><caption>Hypothetical minimum-stat targets compared by distinct objectives</caption>',
  '<thead><tr><th scope="col">Target</th><th scope="col">Fewest final levels</th>'+
  '<th scope="col">Fewest upgrade runes</th><th scope="col">Try</th></tr></thead><tbody>',
  rows,'</tbody></table></div>',
  '<p class="note">Example inputs, not recommended builds: strength VIG 40/MND 12/END 25/STR 35/DEX 15/INT 9/FAI 9/ARC 7;'+
  ' dexterity 40/15/25/12/35/9/9/7; sorcery 35/25/20/8/12/40/8/7;'+
  ' Faith/Arcane starter 10/11/8/10/5/5/13/15 (the two objectives select different origins).'+
  ' Costs use the existing <a href="../level-rune-calculator/">rune-per-level calculator</a>'+
  ' and origin vectors, not a new game-client measurement. Farming, lost runes, gear,'+
  ' respec and extra-content classes are not included in these static examples.</p>',
  '<p id="class-rune-example-feedback" class="note" role="status" aria-live="polite">'+
  'Table is available without JavaScript; example shortcuts are optional.</p>',
  '</section>'
 ].join('');
}
export function injectClassRuneScenarios(html){
 if(typeof html!=='string'||html.split(CLASS_RUNE_SCENARIOS_MARKER).length!==2)
  throw new Error('Class example marker must appear exactly once.');
 return html.replace(CLASS_RUNE_SCENARIOS_MARKER,renderClassRuneScenarios());
}
