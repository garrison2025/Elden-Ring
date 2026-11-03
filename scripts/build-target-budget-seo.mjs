/**
 * Build-time, crawlable target level stat budgets generated entirely from
 * the existing original ten class vectors and its current level formula.
 * Single reviewed /build-planner/ URL; no extra indexed level doorways.
 */
import {getOriginalClassLevelBudgets,BUILD_TARGET_MILESTONES}
 from '../public/src/build-target-level-budget.mjs';
export const BUILD_TARGET_BUDGET_MARKER='<!-- BUILD_TARGET_LEVEL_BUDGET_REFERENCE -->';
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;')
 .replaceAll('>','&gt;').replaceAll('"','&quot;');
export function renderBuildTargetBudgetReference(){
 const rows=getOriginalClassLevelBudgets();
 const targets=BUILD_TARGET_MILESTONES;
 const body=rows.map(item=>'<tr><th scope="row">'+esc(item.className)+'</th>'+
 '<td>'+item.startingLevel+'</td>'+
 item.points.map(n=>'<td>'+(n===null?'Not reachable':n)+'</td>').join('')+
 '</tr>').join('\n');
 return [
 '<section class="panel info build-target-budget-reference" id="build-target-level-reference" aria-labelledby="build-target-reference-heading">',
 '<div class="eyebrow">Original ten starting classes · level budget reference</div>',
 '<h2 id="build-target-reference-heading">Stat points available at Elden Ring levels 125, 150 and 200</h2>',
 '<p>How many stat points can you allocate when you build toward level 125 or 150? '+
 'Each original class starts with a different base level and eight fixed starting attributes. '+
 'The extra points available <em>above that starting set</em> at a future target equal <strong>target character level minus the starting class level</strong>. '+
 'That is a level-point budget, not a recommended allocation or a refund of already spent points.</p>',
 '<div class="table-wrap build-target-budget-scroll" tabindex="0" role="region" aria-label="Original Elden Ring class stat point budgets at level 125, 150 and 200">',
 '<table class="datatable build-target-budget-table">',
 '<caption>Ten original starting classes. Available extra attribute points above class starting stats.</caption>',
 '<thead><tr><th scope="col">Starting class</th><th scope="col">Starting level</th>'+
 targets.map(n=>'<th scope="col">At RL '+n+'</th>').join('')+'</tr></thead>',
 '<tbody>'+body+'</tbody></table></div>',
 '<h3>Example: Samurai level 150 versus Wretch level 150</h3>',
 '<p>Samurai begins at level 9 and therefore has <strong>141 additional attribute points</strong> to allocate by level 150. '+
 'Wretch begins at level 1 with ten in every stat and has <strong>149 additional points</strong> by level 150. '+
 'The eight-point difference does not make either class automatically superior: those classes start with different base stats, and you must compare their entire target builds.</p>',
 '<h3>How do I check if my current stat allocation fits level 150?</h3>',
 '<p>Use the interactive eight-stat editor above with the correct origin. The resulting level is the starting level plus each attribute increase above its class minimum. '+
 'Set the budget target to 150; the calculator shows remaining or excess points without moving any attribute for you. '+
 'If the build is over 150, use the <a href="../respec-planner/">Respec Planner</a> to explore a same-level reallocation instead of treating it as a free level downgrade.</p>',
 '<h3>How many runes do I need to reach the remaining levels?</h3>',
 '<p>The difference in stat points equals the number of character levels still required only when the build is below target. '+
 'Rune prices rise with level; do not multiply the next level\'s price by the number of missing points. '+
 'The planner computes the full exact local rune range and links to the <a href="../level-rune-calculator/">Rune Calculator</a> with your current planned level and target. '+
 'This table does not include Larval Tears, smithing expenses, rune loss or optional bonuses.</p>',
 '<p class="note">Scope: original ten classes only. Idus Knight and Heavy Knight are separate edition-dependent origins; the interactive planner allows them only after the extra-content switch is enabled. '+
 'All rows use existing original starting class vectors and the deterministic character level arithmetic. No new public reference-site data, weapon AR or current-patch combat certification is claimed.</p>',
 '</section>'
 ].join('\n');
}
export function injectBuildTargetBudgetReference(html){
 if(typeof html!=='string'||html.split(BUILD_TARGET_BUDGET_MARKER).length!==2)
  throw Error('Expected exactly one Build target level budget placeholder.');
 return html.replace(BUILD_TARGET_BUDGET_MARKER,renderBuildTargetBudgetReference());
}
