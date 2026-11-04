/**
 * Server/build-owned, static evidence panes for AR and damage.
 * Public WEBSITE reference measurements are not actual game-client goldens.
 */
import {CURRENT_REFERENCE_SAMPLES,CURRENT_REFERENCE_BUILD,CURRENT_REFERENCE_VERSION,CURRENT_REFERENCE_URL}
 from '../public/src/current-reference-ar.mjs';
import {compareV117FourUchiActionHits} from '../public/src/v117-four-uchi-real-moves.mjs';
import {auditV117FourActionRounding} from '../public/src/damage-v117-four-action-rounding-audit.mjs';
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
 '<p>Two different formula policies are compared after you explicitly load the pinned v1.17 source. The historical public-site engine floors the <strong>sum of unrounded damage elements</strong>. A separately published Regulation 1.17.3 site describes flooring <strong>each damage type before adding</strong>. Showing both is a diagnostic: it does not license a global formula change or certify current-game AR.</p>'+
 '<div class="combat-evidence-actions"><button class="btn" id="qar-benchmark-run" type="button" disabled>Compare 14 cases to my loaded v1.17 source</button>'+
 '<p id="qar-benchmark-status" class="hub-status" role="status" aria-live="polite">Load the pinned v1.17 reference source above to enable the cross-version benchmark. No game-client observations are available.</p></div>'+
 '<div id="qar-benchmark-results" class="combat-evidence-scroll" hidden><table class="combat-evidence-table"><caption>Two explicit rounding policies and a public reference. Not game-client certification.</caption><thead><tr><th scope="col">Weapon</th><th scope="col">Public 1.17.3 website AR</th><th scope="col">Original pinned 1.17 AR</th><th scope="col">Original minus reference</th><th scope="col">Original status</th><th scope="col">Sum of floored damage types</th><th scope="col">Alternative status</th></tr></thead><tbody id="qar-benchmark-rows"></tbody></table></div>'+
 warning+'</section>';
}
export function renderDamageEvidence(){
 const d=compareV117FourUchiActionHits();
 const baseline=auditV117FourActionRounding({displayedPhysicalDefense:100,modelSlashDefense:100});
 const changed=auditV117FourActionRounding({displayedPhysicalDefense:100,modelSlashDefense:150});
 if(d.cases.length!==4||!d.targetDefenseInputBehaviorUnresolved||d.sourceDpsMatch!==false||
  baseline.stagedRoundedMatches!==4||baseline.continuousRoundedMatches!==3||
  !changed.hasFreshSlash150SiteObservation||changed.stagedRoundedMatches!==0||
  changed.sameInputGameClientVerified!==false)
  throw Error('Published website behavior changed; re-review before claiming model parity');
 return '<section class="panel combat-evidence" id="combat-reference-coverage">'+
 '<h2>Damage model: reproduced website hits and a conflicting defense control</h2>'+header+
 '<p><strong>Scenario A — archived v1.17 site, Slash Defense 100:</strong> Uchigatana +25 Standard, one-handed, STR 15 / DEX 20, displayed AR 376, four moves. The local model with motion-stage integer rounding agrees on all four displayed website hits; continuous rounding agrees on only three. Neither is independently verified current-game damage.</p>'+
 table(['Attack','MV (%)','Archived site hit','Continuous local rounded','Integer-motion-stage local'],
 baseline.rows.map(x=>[x.action,x.motionValue,x.publishedSiteHit,
  x.manualModelDisplayedInteger,x.stagedModelDisplayedInteger]))+
 '<p><strong>Scenario B — independently repeated v1.17 site, Slash Defense 150:</strong> a fresh two-browser source observation still displayed the <em>same</em> four hits as Scenario A. Our local defense model predicts lower hits. This is a reproducible <strong>source-website behavior / local-model disagreement</strong>, not proof of any actual-game damage value. We must not silently claim that changing the source website’s Slash field changed the displayed results.</p>'+
 table(['Attack','Observed website hit (Slash 150)','Local staged model','Model minus website'],
 changed.rows.map(x=>[x.action,x.publishedSiteHit,x.stagedModelDisplayedInteger,
   (x.stagedDeltaVsSite>0?'+':'')+x.stagedDeltaVsSite]))+
 '<p>Scenario A: '+baseline.stagedRoundedMatches+'/4 staged matches, '+
 baseline.continuousRoundedMatches+'/4 continuous matches. Scenario B: '+
 changed.stagedRoundedMatches+'/4 staged matches, deltas -31 / -31 / -40 / -47. '+
 'The source website’s actual defense-control wiring, current Regulation 1.17.3 in-game damage, move timing and DPS remain unresolved. Do not “fix” the calculator from this ambiguous external-site display alone. '+
 link(baseline.evidenceLink,'Scenario A reproducible source record')+' · '+
 link(changed.evidenceLink,'Scenario B fresh two-browser source record')+
 '. See the interactive per-defense research section above for input details and source limitations.</p>'+
 warning+'</section>';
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
