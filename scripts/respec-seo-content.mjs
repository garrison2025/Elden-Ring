import {getRespecExamples} from '../public/src/respec-seo-examples.mjs';
export const RESPEC_CONTENT_MARKER='<!-- VERIFIED_RESPEC_EXAMPLES -->';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function renderRespecSeoContent(){
 const labels=['VIG','MND','END','STR','DEX','INT','FAI','ARC'];
 const cards=getRespecExamples().map(x=>{
  const rows=labels.map((label,i)=>'<tr><th scope="row">'+label+'</th><td>'+x.before[i]+'</td>'+
    '<td>'+x.after[i]+'</td><td>'+((x.after[i]-x.before[i])>0?'+':'')+(x.after[i]-x.before[i])+'</td></tr>').join('');
  return '<article class="respec-seo-example"><h3>'+esc(x.name)+'</h3>'+
   '<p>'+esc(x.purpose)+'</p>'+
   '<p class="note">Current level '+x.currentLevel+' · planned level '+x.plannedLevel+
   ' · '+(x.valid?'same level: complete':'over by '+(-x.remainingPoints)+' point')+'.</p>'+
   '<div class="table-wrap"><table class="datatable"><caption>Eight-attribute respec comparison for '+esc(x.origin)+'</caption>'+
   '<thead><tr><th scope="col">Stat</th><th scope="col">Before</th><th scope="col">After</th><th scope="col">Delta</th></tr></thead>'+
   '<tbody>'+rows+'</tbody></table></div>'+
   '<button type="button" class="btn alt" data-respec-example="'+x.id+'" aria-label="Load example '+esc(x.name)+' into the respec calculator">'+
   'Try this comparison</button></article>';
 }).join('\n');
 return '<section class="panel info" id="respec-examples" aria-labelledby="respec-examples-title">'+
 '<div class="eyebrow">Original worked examples · all eight attributes</div>'+
 '<h2 id="respec-examples-title">Elden Ring respec examples: same level or over budget?</h2>'+
 '<p>A respec changes where you spend existing stat points. It does <strong>not</strong> grant extra levels, change your starting class, or buy a level with runes.'+
 ' These three transparent examples use the same class data and calculation rules as the interactive respec calculator above.'+
 ' You can inspect every attribute in the static HTML or choose a sample to fill the calculator. The values are illustrative, not recommended PvP or PvE builds.</p>'+
 '<div class="respec-seo-grid">'+cards+'</div>'+
 '<p class="note" id="respec-example-feedback" role="status" aria-live="polite">'+
 'Try this comparison fills the two stat panels; it does not save builds or create another indexable URL.</p>'+
 '</section>'+
 '<section class="panel info" id="respec-guide" aria-labelledby="respec-guide-title">'+
 '<h2 id="respec-guide-title">How to plan your rebirth without wasting levels</h2>'+
 '<ol><li><strong>Choose the original starting class.</strong> Your origin remains fixed. Enable extra-content classes only if that content exists in your edition.</li>'+
 '<li><strong>Enter your current eight stats.</strong> Base-game initial values are the minimum allowable for that class; gear, talismans and temporary effects are not counted here.</li>'+
 '<li><strong>Adjust the proposed allocation.</strong> A valid plan has exactly the same calculated level as the current attributes. Positive remaining points mean you have not redistributed everything. Negative points mean the proposed stats would need more character levels.</li>'+
 '<li><strong>Compare the stat deltas.</strong> The table helps you see what is gained and what you are giving up. Only complete allocations offer a handoff to the Build Planner.</li></ol>'+
 '<h3>Can you change starting class during a respec?</h3>'+
 '<p>No. This calculator keeps the selected origin unchanged; switching the class in its selector restarts the comparison from that class’s base stats.</p>'+
 '<h3>Where do you respec in Elden Ring?</h3>'+
 '<p>In the base-game rebirth mechanic, you unlock the option after defeating Rennala at the Raya Lucaria Grand Library and use a Larval Tear to confirm a rebirth. This browser tool does not check your inventory, progression, item count or in-game access. Source: <a href="https://eldenring.wiki.gg/wiki/Rebirth" target="_blank" rel="noopener noreferrer">Eldenpedia Rebirth reference</a>.</p>'+
 '<h3>Do you need more runes to move points between attributes?</h3>'+
 '<p>No character level is gained by reassigning an existing point budget. This site does not check whether your character has the necessary in-game rebirth item or whether you have unlocked the mechanic. For actual level-ups, use the <a href="../level-rune-calculator/">Elden Ring Rune &amp; Level Calculator</a>.</p>'+
 '<h3>Is this the same as a character builder?</h3>'+
 '<p>No. A character builder plans new levels and equipment; this respec checker holds your existing level constant. To build a new level target from scratch, open the <a href="../build-planner/">Build Calculator</a>, or use the <a href="../class-optimizer/">Starting Class Optimizer</a> to compare the theoretical minimum level for a target.</p>'+
 '</section>';
}
export function injectRespecSeoContent(html){
 if(typeof html!=='string'||html.split(RESPEC_CONTENT_MARKER).length!==2)
  throw Error('Respec source requires exactly one reviewed SEO content marker');
 return html.replace(RESPEC_CONTENT_MARKER,renderRespecSeoContent());
}
