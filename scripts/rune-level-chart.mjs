/**
 * Static, crawlable rune-cost reference generated from the same reviewed
 * browser-only formula as the interactive Rune Calculator.
 *
 * No hand-copied external tables, parameterized index URLs, mass-generated
 * keyword routes, or client-side JS are required to read the chart.
 */
import {runeCostForLevel,runeRange,commas} from '../public/src/core.mjs';
export const RUNE_MILESTONES=Object.freeze([
 1,10,11,12,20,25,50,60,75,80,90,100,120,125,150,175,
 200,250,300,400,500,600,700,712,713
]);
export const RUNE_CHART_ANCHOR='<!-- BUILD_VERIFIED_RUNE_COST_CHART -->';
export function getRuneMilestoneRows(){
 return RUNE_MILESTONES.map(level=>Object.freeze({
  level,
  nextCost:level===713?null:runeCostForLevel(level),
  fromOne:runeRange(1,level)
 }));
}
export function renderRuneMilestoneChart(){
 const rows=getRuneMilestoneRows().map(({level,nextCost,fromOne})=>{
  const selection=level===1?
   '<span class="note">Starting level</span>':
   '<button type="button" class="btn alt rune-chart-use" data-rune-target="'+level+
   '" aria-label="Calculate total runes from level 1 to level '+level+'">'+
   'Use level '+level+'</button>';
  return '<tr><th scope="row">Level '+level+'</th>'+
   '<td data-next-rune-level="'+level+'">'+(nextCost===null?'MAX':commas(nextCost))+'</td>'+
   '<td data-cumulative-rune-level="'+level+'">'+commas(fromOne)+'</td>'+
   '<td>'+selection+'</td></tr>';
 }).join('\n');
 return [
  '<section class="panel info rune-level-reference" id="rune-level-chart" aria-labelledby="rune-chart-title">',
  '<div class="eyebrow">Reference · computed from this calculator\'s formula</div>',
  '<h2 id="rune-chart-title">Elden Ring runes per level: cost chart</h2>',
  '<p>Need to know how many runes it takes to reach level 125, 150, 200, or 713?'+
   ' The table shows the cost to buy the <strong>next level</strong> and the'+
   ' cumulative runes spent starting at <strong>level 1</strong>. The next-level'+
   ' cost at level 150 buys level 151; the cumulative cost at level 150 is'+
   ' the total spent to reach 150 from level 1. These are not interchangeable.</p>',
  '<div class="table-wrap rune-chart-scroller" tabindex="0" role="region" aria-label="Elden Ring rune level-up costs">',
  '<table class="datatable rune-chart-table">',
  '<caption>Selected level milestones, rune cost to advance and total runes from level 1</caption>',
  '<thead><tr><th scope="col">Current level</th><th scope="col">Runes for next level</th>'+
   '<th scope="col">Total runes from level 1</th><th scope="col">Calculate your range</th></tr></thead>',
  '<tbody>'+rows+'</tbody>',
  '</table></div>',
  '<p class="note">At level 713 all eight attributes can reach 99; there is no level 714.'+
   ' Select a milestone above to load a level 1 → target range into the calculator'+
   ' without creating separate indexable URLs. The formula is community-documented,'+
   ' not a claimed independent screenshot of the current game client.'+
   ' For a character that starts above level 1, enter <strong>your actual starting/current level</strong>'+
   ' in the calculator so you do not overcount runes.</p>',
  '</section>'
 ].join('\n');
}
export function injectRuneMilestoneChart(html){
 if(typeof html!=='string'||html.split(RUNE_CHART_ANCHOR).length!==2)
  throw new Error('Expected exactly one verified rune chart placeholder.');
 return html.replace(RUNE_CHART_ANCHOR,renderRuneMilestoneChart());
}
