/**
 * One crawlable, original Smithing Stone guide generated from exactly the
 * SAME local material schedule as the interactive calculator. No copied
 * weapon table, fake keyword variants, license-restricted data or extra URLs.
 */
import {planUpgradeMaterials} from '../public/src/upgrade-materials.mjs';
import {planWeaponUpgradeBasket} from '../public/src/upgrade-multi-weapon.mjs';
export const SMITHING_SEO_MARKER='<!-- REVIEWED_SMITHING_WORKED_EXAMPLES -->';
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;')
 .replaceAll('>','&gt;').replaceAll('"','&quot;');
const row=(name,need,owned,missing)=>'<tr><th scope="row">'+esc(name)+'</th>'+
 '<td>'+need+'</td><td>'+owned+'</td><td>'+missing+'</td></tr>';
export function getSmithingWorkedExamples(){
 const regular=planUpgradeMaterials('regular',0,6,{'regular-1':4,'regular-2':10});
 const ancient=planUpgradeMaterials('regular',24,25);
 const somber=planUpgradeMaterials('somber',8,10);
 const basket=planWeaponUpgradeBasket([
  {name:'Regular weapon A',track:'regular',from:0,to:3},
  {name:'Somber weapon B',track:'somber',from:8,to:10}
 ],{'regular-1':4,'somber-9':1});
 return{regular,ancient,somber,basket};
}
const table=(title,rows)=>'<div class="table-wrap smithing-example-scroll" tabindex="0" role="region" aria-label="'+esc(title)+'">'+
 '<table class="datatable smithing-example-table"><caption>'+esc(title)+'</caption>'+
 '<thead><tr><th scope="col">Stone</th><th scope="col">Needed</th>'+
 '<th scope="col">Owned</th><th scope="col">Missing</th></tr></thead>'+
 '<tbody>'+rows.map(x=>row(x.label,x.required,x.owned,x.missing)).join('')+'</tbody></table></div>';
export function renderSmithingSeoContent(){
 const {regular,ancient,somber,basket}=getSmithingWorkedExamples();
 const single=regular.materials;
 const somberDetails=somber.materials;
 const paired=basket.materials.filter(x=>x.required>0);
 return[
  '<section class="panel info smithing-seo" id="smithing-worked-examples" aria-labelledby="smithing-examples-heading">',
  '<div class="eyebrow">Original, reproducible examples · calculated from this page’s own material rules</div>',
  '<h2 id="smithing-examples-heading">Smithing Stone requirements: four practical examples</h2>',
  '<p>The quantities here are produced by the <strong>same local formulas</strong> as the interactive calculator, not manually copied results. They show stone requirements, not a weapon’s attack rating, real smithing rune costs, farming routes or whether a particular weapon can use a track. Choose your weapon’s actual regular or somber track in its in-game smithing menu.</p>',
  '<div class="smithing-example-grid">',
  '<article><h3>Regular +0 → +6, with stones already owned</h3>',
  '<p>Six reinforcement steps need <strong>'+regular.totalStones+' stones</strong>: Smithing Stone [1] ×12 and [2] ×12. If you already own four [1] and ten [2], you still need <strong>'+regular.totalMissing+' stones</strong>. Owned stones are subtracted grade by grade, not from an unrelated grade.</p>',
  table('Regular +0 to +6, inventory-adjusted',single),
  '</article>',
  '<article><h3>Regular +24 → +25, the final upgrade</h3>',
  '<p>This final step requires <strong>'+ancient.totalStones+' Ancient Dragon Smithing Stone</strong>. It does not consume another [8] stone, and the final material is separate from the eight numbered stone grades.</p>',
  table('Regular +24 to +25 material',ancient.materials),
  '</article>',
  '<article><h3>Somber +8 → +10</h3>',
  '<p>The last two somber steps need exactly <strong>'+somber.totalStones+' stones</strong>: one Somber Smithing Stone [9] for +9 and one Somber Ancient Dragon Smithing Stone for +10. Regular Smithing Stones cannot be substituted.</p>',
  table('Somber +8 to +10 materials',somberDetails),
  '</article>',
  '<article><h3>Two weapons, one shared inventory</h3>',
  '<p>Suppose regular weapon A goes +0 → +3 while somber weapon B goes +8 → +10. Together, the schedule requires <strong>'+basket.totalStones+' materials</strong>. If your common inventory has four Smithing Stone [1] and one Somber [9], the combined missing amount is <strong>'+basket.totalMissing+' stones</strong>. The owned stock is deducted only once, after all weapon requirements are combined.</p>',
  table('Two-weapon upgrade basket with shared inventory',paired),
  '</article>',
  '</div>',
  '<p class="note">These calculations use the independently implemented upgrade-material schedule, cross-checked against the linked Smithing Stone and Somber Smithing Stone reference guides. Example weapon labels are generic and are not automatically matched to a game item or current-game weapon AR.</p>',
  '</section>',
  '<section class="panel info smithing-seo-faq" id="smithing-stone-questions" aria-labelledby="smithing-faq-heading">',
  '<h2 id="smithing-faq-heading">Smithing Stone calculator: common questions</h2>',
  '<h3>How many Smithing Stones do you need from +0 to +25?</h3>',
  '<p>A regular track uses <strong>12 of each grade [1] through [8]</strong> (96 numbered stones) and <strong>one Ancient Dragon Smithing Stone</strong> for +25: 97 total materials. Each grade covers three upgrades costing 2, then 4, then 6 stones.</p>',
  '<h3>How many Somber Smithing Stones do you need for +10?</h3>',
  '<p>One Somber Smithing Stone for each upgrade level [1] through [9], then one Somber Ancient Dragon Smithing Stone for +10: 10 materials total. This applies to the somber track only.</p>',
  '<h3>Can every weapon be upgraded to +25?</h3>',
  '<p>No. Regular weapons can use the +25 schedule; certain special weapons use the separate somber +10 schedule. The selected upgrade track must be confirmed in your own game because weapon identity, source weapon data and current enhancement level are not certified by this material-only calculator.</p>',
  '<h3>Does this include rune costs or stone farming locations?</h3>',
  '<p>No. The result is a material checklist, including the quantities you still need after your entered inventory. Smithing rune costs vary by weapon and other game conditions and are deliberately excluded. To budget <em>character level-up</em> runes instead, use the <a href="../level-rune-calculator/">Rune &amp; Level Calculator</a>; it is not a smithing-cost estimator.</p>',
  '<h3>Can I calculate stones for multiple weapons at once?</h3>',
  '<p>Yes. The combined planner accepts up to eight explicitly entered weapons, including duplicate names. It sums every required stone by material grade and subtracts your shared inventory only once. You can export the checklist as CSV or optionally save it on your own device.</p>',
  '<h3>What if my current level already equals the target level?</h3>',
  '<p>The calculator returns zero required upgrade steps and zero new materials. It does not assume you need additional stones just because you entered a weapon or own stock.</p>',
  '</section>'
 ].join('\n');
}
export function injectSmithingSeoContent(html){
 if(typeof html!=='string'||html.split(SMITHING_SEO_MARKER).length!==2)
  throw Error('Expected exactly one independently reviewed Smithing worked-example marker.');
 return html.replace(SMITHING_SEO_MARKER,renderSmithingSeoContent());
}
