/**
 * Server/build-owned, static evidence panes for AR and damage.
 * Public WEBSITE reference measurements are not actual game-client goldens.
 */
import {CURRENT_REFERENCE_SAMPLES,CURRENT_REFERENCE_BUILD,CURRENT_REFERENCE_VERSION,CURRENT_REFERENCE_URL}
 from '../public/src/current-reference-ar.mjs';
import {compareV117FourUchiActionHits} from '../public/src/v117-four-uchi-real-moves.mjs';
const e=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const link=(u,label)=>'<a href="'+e(u)+'" target="_blank" rel="noopener noreferrer">'+e(label)+'</a>';
const official='https://www.bandainamcoent.com/news/elden-ring-tarnished-edition-patch-1-17-2';
const balance='https://en.bandainamcoent.eu/elden-ring/news/elden-ring-patch-notes-version-117';
const header='<p><strong>Latest official game version (20 October 2026):</strong> App 1.17.2 / Regulation 1.17.3 ('+
 link(official,'publisher patch note')+'). Patch 1.17 changed weapon balance, including Carian Sorcery Sword scaling and Perfume Bottle power ('+
 link(balance,'publisher balance note')+'). Do not assume older v1.17 parameters or motion values match every current weapon or attack.</p>';
const warning='<p class="combat-evidence-warning"><strong>Important:</strong> currently verified in-game Regulation 1.17.3 screenshot goldens: <strong>0</strong>. Public website data and community models are not equivalent to independent game-client validation. Source data rights and missing fields are not presumed resolved.</p>';
const table=(cols,rows)=>'<div class="combat-evidence-scroll" tabindex="0"><table class="combat-evidence-table"><thead><tr>'+
 cols.map(x=>'<th scope="col">'+e(x)+'</th>').join('')+'</tr></thead><tbody>'+
 rows.map(r=>'<tr>'+r.map((x,i)=>'<'+(i?'td':'th scope="row"')+'>'+e(x)+'</'+(i?'td':'th')+'>').join('')+'</tr>').join('')+'</tbody></table></div>';
export function renderWeaponArEvidence(){
 if(CURRENT_REFERENCE_SAMPLES.length!==14||CURRENT_REFERENCE_BUILD!=='25827938'||CURRENT_REFERENCE_VERSION!=='1.17.3')
  throw Error('Current reference corpus changed: review before publication');
 const rows=CURRENT_REFERENCE_SAMPLES.map(x=>[x.name,
  x.requirements.map(v=>Math.max(10,v)).join(' / '),
  String(x.expectedTotal)]);
 return '<section class="panel combat-evidence" id="combat-reference-coverage">'+
 '<h2>Current-Regulation 1.17.3 AR benchmark references</h2>'+header+
 '<p>The following <strong>14 named full-upgrade neutral-affinity, one-handed AR values</strong> come from a separately published Regulation 1.17.3 table, build '+e(CURRENT_REFERENCE_BUILD)+
 '. They are external website readings, not in-game screenshots or a universal pass rate. Five-stat input order is STR / DEX / INT / FAI / ARC; every attribute is at least 10, including non-required attributes. '+
 link(CURRENT_REFERENCE_URL,'Source: 1.17.3 public weapon table')+'.</p>'+
 table(['Weapon','Five-stat minimum/baseline','Published full-upgrade AR'],rows)+
 '<p>Compare these exact conditions with the opt-in v1.17 source calculator above before using the result. A benchmark mismatch is a signal for a source-version or formula investigation; matches alone cannot certify current game coverage.</p>'+
 '<div class="combat-evidence-actions"><button class="btn" id="qar-benchmark-run" type="button" disabled>Compare 14 cases to my loaded v1.17 source</button>'+
 '<p id="qar-benchmark-status" class="hub-status" role="status" aria-live="polite">Load the pinned v1.17 reference source above to enable the cross-version benchmark. No game-client observations are available.</p></div>'+
 '<div id="qar-benchmark-results" class="combat-evidence-scroll" hidden><table class="combat-evidence-table"><caption>Source-vs-source comparison — never current-game certification</caption><thead><tr><th>Weapon</th><th>Published 1.17.3 AR</th><th>Pinned 1.17 source AR</th><th>Delta</th><th>Comparison status</th></tr></thead><tbody id="qar-benchmark-rows"></tbody></table></div>'+
 warning+'</section>';
}
export function renderDamageEvidence(){
 const d=compareV117FourUchiActionHits();
 if(d.cases.length!==4||!d.targetDefenseInputBehaviorUnresolved||d.sourceDpsMatch!==false)
  throw Error('Historical damage evidence changed; re-review required');
 return '<section class="panel combat-evidence" id="combat-reference-coverage">'+
 '<h2>Damage formula evidence: four bounded website observations</h2>'+header+
 '<p>Four archived <strong>Tarnished.dev v1.17 WEBSITE</strong> Uchigatana +25 Standard one-handed hit results were reproduced numerically with a local integer motion-stage calculation. STR 15, DEX 20; do not generalize to all hit types, targets, timings, DPS or Regulation 1.17.3.</p>'+
 table(['Historical one-handed action','MV (%)','v1.17 reference website hit','Local stage-rounded hit'],
 d.cases.map(x=>[x.name,x.mv,x.site,x.local]))+
 '<p>The local comparison rounds AR × MV/100 before the source-derived defense function. These four matches do <strong>not</strong> establish the website internal rounding sequence or current game accuracy. Generic Physical Defense changes on the source website did not affect those four displayed hits; selected Slash channel semantics, independent frame timing and DPS remain unresolved. '+
 link('https://github.com/garrison2025/Elden-Ring/actions/runs/41379244818','Two-browser historical source evidence')+'.</p>'+warning+'</section>';
}
export function injectCombatEvidence(html,slug){
 if(!['weapon-ar-calculator','damage-calculator'].includes(slug))
  throw Error('Unapproved combat evidence page');
 if(typeof html!=='string'||html.split('</main>').length!==2||
  html.includes('id="combat-reference-coverage"'))
  throw Error('Combat evidence requires one main and no previous injection');
 const out=slug==='weapon-ar-calculator'?renderWeaponArEvidence():renderDamageEvidence();
 return html.replace('</main>',out+'</main>').replace('</head>',
  '<link rel="stylesheet" href="../assets/combat-evidence.css"></head>');
}
