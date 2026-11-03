/**
 * Original search-readable worked examples from exactly the existing
 * Endurance-target computation; only inject into the reviewed Equip page.
 */
import {findReferenceEnduranceForRoll}
 from '../public/src/equip-endurance-target.mjs';
export const ENDURANCE_SEO_MARKER='<!-- REVIEWED_ENDURANCE_PLANNING_EXAMPLES -->';
export const ENDURANCE_EXAMPLE_INPUTS=Object.freeze([
 Object.freeze({weight:14,tier:'light'}),
 Object.freeze({weight:21,tier:'light'}),
 Object.freeze({weight:60,tier:'medium'}),
 Object.freeze({weight:50,tier:'light'})
]);
export function getEnduranceSeoExamples(){
 return ENDURANCE_EXAMPLE_INPUTS.map(x=>({
  ...x,result:findReferenceEnduranceForRoll(String(x.weight),x.tier)
 }));
}
const number=n=>Number(n).toFixed(1);
export function renderEnduranceSeoExamples(){
 const examples=getEnduranceSeoExamples();
 const rows=examples.map(({weight,tier,result})=>{
  const sample=result.candidate??result.lastSample;
  const previous=result.previous;
  const needed=result.requiredEndurance===null?
   'Not found in sampled Endurance 10–99':'END '+result.requiredEndurance;
  const cap=(result.thresholdPercent===30?'30%':'70%')+
   ' of (displayed max '+number(sample.displayedBaseMaxLoad)+' minus 0.1)';
  const previousText=previous?'END '+previous.endurance+' shows max '+
   number(previous.displayedBaseMaxLoad)+'; it does not pass the buffered threshold.':
   'No earlier sample in the recorded 10–99 interval.';
  return '<tr><th scope="row">'+number(weight)+'</th>'+
   '<td>'+(tier==='light'?'Light (&lt;30%)':'Medium (&lt;70%)')+'</td>'+
   '<td>'+needed+'</td><td>'+cap+'</td>'+
   '<td>'+previousText+'</td></tr>';
 }).join('');
 return '<section id="endurance-worked-examples" class="endurance-examples" aria-labelledby="endurance-examples-heading">'+
 '<h3 id="endurance-examples-heading">Endurance roll planning: four worked weight examples</h3>'+
 '<p>These rows are generated from the <strong>same 90 previously observed one-decimal Wretch base-load values</strong> used in the interactive finder. Every threshold is checked strictly below 30% or 70% of the displayed max minus a separate 0.1 load-unit planning buffer. A source-site estimate is not guaranteed gameplay accuracy.</p>'+
 '<div class="table-wrap endurance-example-scroll" role="region" tabindex="0" aria-label="Four reference Endurance planning examples">'+
 '<table class="datatable endurance-example-table">'+
 '<caption>Reference-only Endurance search for selected equipped weights</caption>'+
 '<thead><tr><th scope="col">Equipped weight</th><th scope="col">Goal</th>'+
 '<th scope="col">First estimated Endurance</th><th scope="col">Reference margin rule</th>'+
 '<th scope="col">Earlier level or range limit</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
 '<h3>How does Endurance change equip load?</h3>'+
 '<p>Endurance raises the base maximum equipment load, which in turn affects your load percentage at a fixed weight. It is different from adding actual carried equipment to your equipped slots: only what is equipped counts. Talismans and other active effects can also alter the real maximum. This estimate uses neither weapon Attack Rating nor any unknown equipment bonuses.</p>'+
 '<h3>Why is my actual roll tier different?</h3>'+
 '<p>The source stores one-decimal displayed base load, not hidden internal precision. The deliberately added 0.1 margin reduces boundary optimism but is <strong>not an exact in-game guarantee</strong>. Your real maximum can include passive modifiers; enter the actual displayed numbers into <a href="#load-tier">the original roll calculator</a> for a separate current-state check.</p>'+
 '<h3>Can I calculate Endurance below 10?</h3>'+
 '<p>No. The existing observation series only covers an unbuffed Wretch at 10–99 Endurance. Lower Endurance values and arbitrary multi-attribute builds are not supplied or guessed. If this search returns no candidate, it only means <em>no value in the sampled range meets the buffered planning goal</em>, not that a player with special equipment can never achieve it.</p>'+
 '<p class="note">Numeric source: <a href="https://github.com/garrison2025/Elden-Ring/actions/runs/41281685407" rel="noopener noreferrer" target="_blank">earlier two-browser public v1.17 Wretch baseline sweep</a>. The present feature reuses that prior source record and does not create new measurements, claim the current game client was verified, or add a separate search page.</p>'+
 '</section>';
}
export function injectEnduranceSeoExamples(html){
 if(typeof html!=='string'||html.split(ENDURANCE_SEO_MARKER).length!==2)
  throw Error('Reviewed equip page requires exactly one Endurance example marker.');
 return html.replace(ENDURANCE_SEO_MARKER,renderEnduranceSeoExamples());
}
