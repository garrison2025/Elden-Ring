import {renderDecision} from '../public/src/gear-decisions.mjs';
/**
 * Original keyword-intent hubs built from EXISTING trusted site data only.
 * No copied editorial descriptions, unlicensed game assets or made-up values.
 * A public landing page is not a current-game parity claim.
 */
import {renderWeaponStatIntents,renderIncantationGuide,renderBuildIntentPaths} from './seo-user-intent-sections.mjs';
import {V117_TALISMAN_SINGLE_SELECTION} from '../public/src/v117-talisman-isolated-matrix.mjs';
import {V117_SIMPLE_SORCERIES} from '../public/src/v117-spell-scaling-engine.mjs';
import {V117_POISE_SITE_TOP10} from '../public/src/v117-armor-poise-top-ten-real.mjs';
import {getReviewedBuildExamples} from '../public/src/build-seo-examples.mjs';
import {getClassRunePresetSummaries} from '../public/src/class-rune-compare.mjs';
import {CLASSES,validateStats,buildLevel} from '../public/src/core.mjs';
export const HUB_ROUTES=Object.freeze(['weapons','armor','talismans','spells','great-runes','builds','spell-scaling-calculator']);
const e=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const fmt=n=>Number.isFinite(n)?String(n):'Unknown';
const link=(href,label)=>'<a href="'+e(href)+'">'+e(label)+'</a>';
const baseSource='https://www.bandainamcoent.com/news/elden-ring-introduction-part-1-stats';
const caveat='<p class="hub-caveat"><strong>Scope:</strong> Community and archived v1.17 reference information is not current-Regulation 1.17.3 game-client certification. Unknown, conflicting or unsupported values are never estimated. The site is an unofficial fan project.</p>';
const panel=(title,body,id='')=>'<section class="panel hub-panel"'+(id?' id="'+e(id)+'"':'')+'><h2>'+e(title)+'</h2>'+body+'</section>';
const row=(parts)=>'<tr>'+parts.map((v,i)=>'<'+(i?'td':'th scope="row"')+'>'+v+'</'+(i?'td':'th')+'>').join('')+'</tr>';
const tables=(head,body,caption='')=>'<div class="hub-table-scroll" tabindex="0" aria-label="Scroll the reference table horizontally"><table class="hub-table">'+(caption?'<caption>'+e(caption)+'</caption>':'')+'<thead><tr>'+head.map(x=>'<th scope="col">'+e(x)+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>';
const target={
 'weapons':{title:'Elden Ring Weapons – Browse Categories & Requirements',h1:'Elden Ring weapons: browse by type and requirements',lead:'Find weapon and shield candidates by family, weight and one-handed stat requirements. Open the source record for a specific weapon once you have a shortlist.',badge:'487 local community references · Source-limited'},
 'armor':{title:'Elden Ring Armor Sets – Search Weight & Poise',h1:'Elden Ring armor sets, weight and Poise',lead:'Search the 568-entry pinned armor reference only when you choose to load it; filter helmets, chests, arms and legs by source-reported weight and Poise. No images or item descriptions are copied.',badge:'568 optional source pieces + 2 DLC references · No account'},
 'talismans':{title:'Elden Ring Talismans – Stat Bonus & Load Guide',h1:'Elden Ring talismans: observed effects and loadout rules',lead:'Filter 14 independently observed talisman effects and optionally browse 87 historical community name/effect records. No complete current-patch talisman database or stacking certification is claimed.',badge:'14 exact isolated reference rows · No speculative stacking'},
 'spells':{title:'Elden Ring Spells & Incantations – FP Reference',h1:'Elden Ring spells and incantations: reference and FP budget',lead:'Compare seven source-backed sorcery coefficients and a manual FP budget, then optionally filter 169 historical sorcery and incantation references. A full incantation catalog is not claimed.',badge:'7 sourced sorcery examples · Manual FP budget'},
 'great-runes':{title:'Elden Ring Great Runes – Effects & Godrick Calculator',h1:'Elden Ring Great Runes: effects and active-stat preview',lead:'Read a source-linked Great Rune overview and compare your eight attributes before and after activating Godrick’s Great Rune. No Rune Arc means no bonus.',badge:'Godrick +5 each · Explicit Rune Arc activation'},
 'builds':{title:'Elden Ring Builds – Strength, Faith & Level Plans',h1:'Elden Ring builds: reproducible character stat plans',lead:'Explore seven reproducible starting-class and target-stat examples, including Strength, Dexterity, Sorcery and Faith/Arcane. Use formulas and source vectors instead of fabricated meta-build rankings.',badge:'7 original example stat spreads · No invented tier list'},
 'spell-scaling-calculator':{title:'Elden Ring Seal Calculator – Compare Incant Scaling',h1:'Elden Ring seal calculator: compare Incant Scaling',lead:'Compare your in-game Incant Scaling readings manually, or explicitly load pinned public v1.17 source parameters to calculate version-scoped Sacred Seal and Glintstone Staff scaling. Neither mode certifies current-patch spell damage.',badge:'Manual readings + opt-in v1.17 source model'}
};
function weaponBody(catalog){
 if(!Array.isArray(catalog?.weapons)||catalog.weapons.length!==487)throw Error('Expected existing, source-audited 487 weapon entries');
 const categories=[...new Set(catalog.weapons.map(x=>x.category))].sort((a,b)=>a.localeCompare(b));
 const categoryRows=categories.map(category=>{
  const n=catalog.weapons.filter(w=>w.category===category).length;
  return row([e(category),e(n),link('../weapon-database/','Inspect items')]);
 }).join('');
 const examples=categories.flatMap(category=>catalog.weapons.filter(w=>w.category===category).slice(0,2)).slice(0,32);
 const sample=examples.map(w=>row([
   '<a href="../weapon-database/?weapon='+encodeURIComponent(w.id)+'">'+e(w.name)+'</a>',
   e(w.category),e(Number.isFinite(w.weight)?w.weight:'Unknown'),
   e(Array.isArray(w.requirements)?w.requirements.map((v,i)=>['STR','DEX','INT','FAI','ARC'][i]+':'+(Number.isFinite(v)?v:'?')).join(' · '):'Unknown')
 ])).join('');
 return panel('Browse all weapon and shield families',
  '<p>Category counts below are generated from the <strong>actual 487 bundled records</strong>, rather than a hand-written estimate. For a specific weapon’s base stats, weight and evidence notes, '+link('../weapon-database/','look up its record in the Weapon Database')+'. Category totals include shields; no current game edition is claimed complete.</p>'+
  tables(['Source category','Recorded entries','Open details'],categoryRows))+
 panel('Find weapons that fit your character',
  '<div class="hub-controls"><label>Weapon or category search<input id="hub-weapon-query" type="search" maxlength="100" placeholder="Uchigatana, colossal, sacred..."></label><label>Category<select id="hub-weapon-family"><option value="">All families</option>'+categories.map(c=>'<option>'+e(c)+'</option>').join('')+'</select></label>'+
  '<label>Maximum weapon weight<input id="hub-weapon-max-weight" type="number" min="0" max="100" step=".1" placeholder="Any"></label>'+
  '<label>Sort results<select id="hub-weapon-sort"><option value="source">Source order</option><option value="name">Name A–Z</option><option value="weight">Weight: lightest</option><option value="heavy">Weight: heaviest</option></select></label>'+
  '<label class="hub-weapon-usable-label">Only source-confirmed usable (one-handed)<input id="hub-weapon-usable" type="checkbox"></label>'+
  ['STR','DEX','INT','FAI','ARC'].map(name=>'<label>My '+name+'<input id="hub-weapon-'+name.toLowerCase()+'" type="number" min="1" max="99" step="1" value="10"></label>').join('')+'</div>'+
  '<p>One-handed minimum-stat filter: a weapon with any missing or disputed requirement is <strong>excluded</strong> from usable-only results, never treated as having a zero requirement. Two-hand Strength and special-gameplay rules should be checked in '+link('../weapon-requirements/','Weapon Requirements')+'. Weight filtering excludes unknown weight rather than assuming zero.</p>'+
  '<p><strong>AR next step:</strong> click Calculate source AR beside any loaded result. It forwards the exact catalog weapon name and, <em>only after you filter with or edit your own stats</em>, your five explicitly entered attributes. Upgrades and affinities are never assumed, and the next page requires an explicit pinned v1.17 source download. A catalog entry may not exist in that older source, in which case the AR calculator must show the missing-source result.</p>'+
  '<button type="button" class="btn" id="hub-weapon-load">Browse the complete local catalog</button><p id="hub-weapon-status" class="hub-status" role="status">Select the browse button to load locally bundled community references. Nothing is transmitted from your build.</p>'+
  '<div class="hub-compare-bar"><p id="hub-weapon-compare-status" class="hub-status" role="status" aria-live="polite">0 of 4 source weapons selected. Select two to four after browsing.</p><button type="button" class="btn" id="hub-weapon-compare-open" disabled>Compare selected weapons (2–4)</button><button type="button" class="btn alt" id="hub-weapon-compare-clear" disabled>Clear selection</button></div>'+
  '<p class="hub-subtext">Select 2–4 weapon names from the local catalog table, then open '+link('../weapon-compare/','Weapon Compare')+'. Only names and any explicitly entered stats transfer. The older v1.17 source, variants, upgrades and nominal AR are <strong>not</strong> assumed. Selection survives filters and sorting until you clear it.</p>'+
  '<div class="hub-list" id="hub-weapon-list" aria-live="polite"></div><button id="hub-weapon-more" type="button" class="btn alt" hidden>Show next 50</button>'+
  '<h3>Representative recorded weapon entries (static HTML)</h3>'+tables(['Weapon','Family','Reported weight','Source requirements'],sample,'Community reference; disputed or missing values require review before using exact calculations.'),'weapons-browse')+
 renderWeaponStatIntents(catalog)+
 panel('What can you compare here?',
  '<p>Browse weapon names and minimum attributes first, then verify one-handed or two-handed Strength with '+link('../weapon-requirements/','Weapon Requirements')+'. Nominal v1.17 attack rating is handled separately by '+link('../weapon-ar-calculator/','Weapon AR Calculator')+', while '+link('../weapon-compare/','Weapon Compare')+' compares source-defined candidates. A listed +0 base attack is not actual player damage.</p>'+
  '<p>Data provenance: '+link('https://github.com/deliton/eldenring-api/blob/1d2626ceda5eb8c08997e345e303344a64edc106/api/public/data/weapons.json','pinned community catalog reference')+'; '+link('../validation-status/','open source conflicts')+'. This static page does not fetch outside datasets.</p>');
}
function armorBody(){
 const rows=V117_POISE_SITE_TOP10.map(x=>row([
  e('#'+x.rank),e(x.head+' / '+x.chest+' / '+x.arms+' / '+x.legs),e(x.poise),e(x.weight)
 ])).join('');
 return panel('Browse optional sourced armor data',
  '<p>Armor is not merely its total set name: weight, Poise, negation and individual slots matter. To prevent unlicensed data redistribution, no third-party armor JSON or images are shipped with this page. Click once to fetch a <strong>pinned, user-initiated</strong> 568-piece community numeric reference into your browser; two separately verified DLC records may be included by the existing source adapter.</p>'+
  '<div class="hub-controls"><label>Search name<input id="hub-armor-query" type="search" maxlength="100" placeholder="Tree Sentinel, Knight..." disabled></label>'+
  '<label>Slot<select id="hub-armor-slot" disabled><option value="">All slots</option><option>Head</option><option>Chest</option><option>Arms</option><option>Legs</option></select></label>'+
  '<label>Maximum source weight<input id="hub-armor-max" type="number" min="0" max="100" step=".1" placeholder="Any" disabled></label>'+
  '<label>Minimum sourced Poise<input id="hub-armor-poise" type="number" min="0" max="800" step="1" placeholder="Any" disabled></label></div>'+
  '<button id="hub-armor-load" class="btn" type="button">Load pinned community armor reference</button><p id="hub-armor-status" class="hub-status" role="status">Not loaded. Search controls will activate after you click. No third-party scripts or image files run.</p>'+
  '<div id="hub-armor-list" class="hub-list" aria-live="polite"></div><button id="hub-armor-more" type="button" class="btn alt" hidden>Show next 50</button>','armor-browse')+
 panel('Ten published reference-site Poise combinations',
  '<p>These are <strong>historical source-site UI observations</strong> in a specified v1.17 scenario, not independently recomputed game-client best sets. A 70-Poise setup may be unsuitable for your real equip load.</p>'+
  tables(['Reference rank','Pieces (head / chest / arms / legs)','Source-site Poise','Weight'],rows)+
  '<p>Want an actual weight-constrained optimization? Use '+link('../armor-optimizer/','Armor Optimizer')+' with your own allowed weight, objective and item data, or inspect '+link('../equip-load-calculator/','roll thresholds')+'.</p>'+
  '<p>Provenance: '+link('https://github.com/garrison2025/Elden-Ring/actions/runs/41376492510','two independent v1.17 website observations')+' and '+link('https://github.com/deliton/eldenring-api/blob/3d9cefcfcda7066796b9553825449039c2073926/api/public/data/armors.json','pinned armor reference')+'.</p>');
}
function talismanBody(){
 const data=Object.values(V117_TALISMAN_SINGLE_SELECTION);
 if(data.length!==14)throw Error('Isolated talisman source row count unexpectedly changed');
 const labels=['VIG','MND','END','STR','DEX','INT','FAI','ARC'];
 const rows=data.map(x=>{
  const effects=x.delta.map((n,i)=>n?'+'+n+' '+labels[i]:null).filter(Boolean).join(', ')||'No eight-stat addition (see observed vitals)';
  return '<tr data-hub-talisman="'+e(x.name.toLowerCase()+' '+effects.toLowerCase())+'">'+
   '<th scope="row">'+e(x.name)+'</th><td>'+e(effects)+'</td><td>'+e(x.weight)+'</td><td>'+e(x.vitals.HP)+'</td><td>'+e(x.vitals.Stamina)+'</td><td>'+e(x.maxEquipLoad)+'</td></tr>';
 }).join('');
 return panel('Search 14 independently observed talisman selections',
  '<label class="hub-search">Filter by talisman or attribute<input id="hub-talisman-query" type="search" maxlength="80" placeholder="Radagon, +5 STR, stamina..."></label>'+
  '<p id="hub-talisman-status" class="hub-status" role="status">14 source-site rows available. Each is a single equipped talisman on Wretch 10.</p>'+
  tables(['Name','Observed eight-stat change','Weight','Wretch HP','Wretch stamina','Max equip load'],rows,
  'Each Wretch-10 single-selection was captured twice on a public v1.17 reference site, not the game client.'),'talismans-browse')+
 panel('Compare 2 source-observed talismans (one at a time)',
  '<p>Choose two different talismans to compare the <strong>separately observed</strong> Wretch-level-10 reference snapshots. The difference column is B minus A; it does NOT represent the results of wearing both, damage scaling in your Build, or a current-patch tier list.</p>'+
  '<div class="hub-controls">'+
  '<label>Talisman A<select id="hub-talisman-compare-a">'+data.map((x,i)=>'<option value="'+e(x.name)+'"'+(i===0?' selected':'')+'>'+e(x.name)+'</option>').join('')+'</select></label>'+
  '<label>Talisman B<select id="hub-talisman-compare-b">'+data.map((x,i)=>'<option value="'+e(x.name)+'"'+(i===1?' selected':'')+'>'+e(x.name)+'</option>').join('')+'</select></label>'+
  '</div>'+
  '<p id="hub-talisman-compare-status" class="hub-status" role="status" aria-live="polite">Two different observed talismans required.</p>'+
  '<div id="hub-talisman-compare-output" class="hub-list" aria-live="polite"></div>'+
  '<p>To add one independently observed talisman to an existing loadout without replacing other equipment, open the '+link('../build-planner/#build-loadout','Build Planner talisman selector')+'. Existing occupied slots, tier restrictions and weight provenance are checked before application.</p>',
  'talismans-compare')+
 panel('Optional 87-entry historical talisman references',
 '<p>The pinned community source has 87 talisman name/effect records. It is <strong>not all current-game talismans</strong>, and the effects are text descriptions, not verified numerical bonuses or stacking rules. Only your click loads these unbundled third-party records; the 14 independent observations above remain the more tightly checked reference.</p>'+
 '<button id="hub-talisman-roster-load" class="btn" type="button">Load 87 historical talisman records</button>'+
 '<p class="hub-status" role="status" aria-live="polite" id="hub-talisman-roster-status">Not loaded. No third-party request has been made.</p>'+
 '<label class="hub-search">Search historical names/effects<input id="hub-talisman-roster-query" type="search" maxlength="90" placeholder="Arsenal, health, strength..." disabled></label>'+
 '<div class="hub-list" id="hub-talisman-roster-list" aria-live="polite"></div>'+
 '<button id="hub-talisman-roster-more" class="btn alt" type="button" hidden>Show next 40</button>'+
 '<p>Read the '+link('https://github.com/deliton/eldenring-api/blob/3d9cefcfcda7066796b9553825449039c2073926/api/public/data/talismans.json','exact historical community source')+'. No images, copied descriptions, automatic buffs, or current-version completeness claims.</p>','talismans-community-browser')+
 panel('Can talisman effects stack?',
  '<p>Do <strong>not</strong> add every percentage from the table: character attributes, HP and maximum equip load are different systems. Upgraded tiers in the same talisman family can be mutually exclusive. '+link('../build-planner/','Build Planner')+' has a separately guarded talisman selection and explicit effect activation state, while '+link('../equip-load-calculator/','Equip Load')+' applies your confirmed total weight.</p>'+
  '<p>Source: '+link('https://github.com/garrison2025/Elden-Ring/actions/runs/41290440069','14 isolated double-observed talismans')+' · '+link('https://eldenring.wiki.gg/wiki/Equip_Load','equip-load effect reference')+'. This page is a scoped reference, not an exhaustive talisman list or a verified damage/defense stacking calculator.</p>');
}
function spellBody(){
 const names=Object.entries(V117_SIMPLE_SORCERIES);
 if(names.length!==7)throw Error('Sourced seven spell profiles changed');
 const rows=names.map(([name,x])=>row([e(name),e(x.intRequirement),e(x.fp),e(x.magic),e(x.chargedMagic??'Not available')])).join('');
 return renderIncantationGuide()+
 panel('Sorcery FP costs and reference attack coefficients',
  '<p>These are seven <strong>source-attributed v1.17 sorcery examples</strong>; a base magic coefficient is not real damage and FP cost alone does not tell you a spell is best. Spell buffs, catalyst scaling, enemy defense, charge and patch can change outcomes.</p>'+
  '<label>Choose a sourced spell<select id="hub-spell-name">'+names.map(([n])=>'<option>'+e(n)+'</option>').join('')+'</select></label>'+
  '<label>Current FP<input id="hub-spell-fp" type="number" min="0" max="9999" value="100" step="1" inputmode="numeric"></label>'+
  '<p id="hub-spell-result" class="hub-result" aria-live="polite">Enter a total FP budget to see casts before recovering FP.</p>'+
  '<p><a class="btn alt" id="hub-spell-open-model" href="../spell-calculator/">Open selected sorcery in the v1.17 damage model</a></p>'+
  '<p class="hub-subtext">The link carries <strong>only the selected supported spell name</strong>. Choose your catalyst, reinforcement and INT on the next page, then explicitly load its pinned source. This model is for the seven sorceries above, <strong>not incantations</strong>, and never treats FP cost as actual damage.</p>'+
  tables(['Sourced sorcery','INT required','FP per cast','Reference magic attack coefficient','Charged coefficient'],rows,
  'Coefficients come from the project’s source-coded v1.17 reference; they are not actual damage numbers.'),'spells-browse')+
 panel('Optional 169-entry historical spell and incantation references',
 '<p>After your explicit click, browse 71 sorceries and 98 incantations from a pinned community snapshot. This is <strong>not a complete Regulation 1.17.3 spell directory</strong>. Unknown requirements remain unknown; FP values can differ from current published sources; damage, buffs and effectiveness are not calculated.</p>'+
 '<button id="hub-spell-roster-load" class="btn" type="button">Load 169 historical spell references</button>'+
 '<p class="hub-status" role="status" aria-live="polite" id="hub-spell-roster-status">Not loaded. No third-party request has been made.</p>'+
 '<p id="hub-spell-build-context" class="hub-status" role="status">Open this page from Build Planner to filter historical spell requirements against your exact character attributes. Data is never fetched until you click Load.</p>'+
 '<p><a id="hub-spell-build-return" class="btn alt" href="../build-planner/" hidden>Return to original Build (unchanged stats)</a></p>'+
 '<div class="hub-controls">'+
 '<label>Search spells<input id="hub-spell-roster-query" type="search" maxlength="90" placeholder="Flame, Comet, Dragon..." disabled></label>'+
 '<label>Spell family<select id="hub-spell-roster-type" disabled><option value="">Both families</option><option value="sorceries">Sorceries</option><option value="incantations">Incantations</option></select></label>'+
 '<label>Max historical FP cost<input id="hub-spell-roster-max-fp" type="number" min="0" max="999" step="1" placeholder="Any" disabled></label>'+
 '<label>Max memory slots<input id="hub-spell-roster-max-slots" type="number" min="1" max="12" step="1" placeholder="Any" disabled></label>'+
 '<label>Min reported Faith requirement<input id="hub-spell-roster-min-faith" type="number" min="0" max="99" step="1" placeholder="Any" disabled></label>'+
 '<label>Only historical FP present<input id="hub-spell-roster-known-fp" type="checkbox" disabled></label>'+
 '<label>Only documented FP disagreements<input id="hub-spell-roster-conflicts" type="checkbox" disabled></label>'+
 '<label>Only spells I can equip from my stats<input id="hub-spell-roster-castable" type="checkbox" disabled></label>'+
 '<label>My INT<input id="hub-spell-roster-int" type="number" min="1" max="99" value="10" disabled></label>'+
 '<label>My FAI<input id="hub-spell-roster-fai" type="number" min="1" max="99" value="10" disabled></label>'+
 '<label>My ARC<input id="hub-spell-roster-arc" type="number" min="1" max="99" value="10" disabled></label></div>'+
 '<div class="hub-list" id="hub-spell-roster-list" aria-live="polite"></div>'+
 '<button id="hub-spell-roster-more" class="btn alt" type="button" hidden>Show next 40</button>'+
 '<p><strong>Known version conflicts:</strong> historical Black Flame 15 FP vs published Regulation 1.17.3 reference 18 FP; historical Ranni’s Dark Moon 62 vs published 57. These records are flagged, not silently converted into certified current values. See '+link('https://almanauts.com/eldenring/spells/','the independently published 1.17.3 reference')+' and '+link('https://github.com/deliton/eldenring-api/tree/3d9cefcfcda7066796b9553825449039c2073926/api/public/data','pinned historical community source')+'.</p>','spells-community-browser')+
 panel('What about incantations, Sacred Seals and sorcery scaling?',
  '<p>Incantations are primarily associated with Faith, while sorceries primarily use Intelligence, according to the '+link(baseSource,'publisher’s eight-stat guide')+'. They are not interchangeable spell families and must not be lumped into one fabricated calculator.</p>'+
  '<p>Compare two <strong>manually entered Sacred Seal Incant Scaling</strong> readings with the '+link('../spell-scaling-calculator/','Seal Calculator')+'. For narrowly tested staff and Glintstone Pebble cases, visit '+link('../spell-calculator/','Spell Calculator')+'. No full incantation item database or invented spell-damage formula is represented here.</p>');
}
const runeList=[
 ["Godrick's Great Rune","Adds 5 to every attribute while properly active","https://eldenring.wiki.gg/wiki/Godrick%27s_Great_Rune"],
 ["Radahn's Great Rune","Raises maximum HP, FP and stamina by 15% (source description)","https://eldenring.wiki.gg/wiki/Radahn%27s_Great_Rune"],
 ["Morgott's Great Rune","Raises maximum HP by 25% (source description)","https://eldenring.wiki.gg/wiki/Morgott%27s_Great_Rune"],
 ["Rykard's Great Rune","Restores HP when an enemy is defeated (context-dependent)","https://eldenring.wiki.gg/wiki/Rykard%27s_Great_Rune"],
 ["Malenia's Great Rune","Limited post-damage HP recovery effect; reduced flask healing","https://eldenring.wiki.gg/wiki/Malenia%27s_Great_Rune"],
 ["Mohg's Great Rune","Blessing of Blood affects summoned allies and invasion context","https://eldenring.wiki.gg/wiki/Mohg%27s_Great_Rune"]
];
function runeBody(){
 const labels=['VIG','MND','END','STR','DEX','INT','FAI','ARC'];
 return panel('Godrick’s Great Rune: eight-attribute calculator',
  '<p>The <strong>Rune Arc activation</strong> switch defaults off. Merely selecting a Great Rune does not grant bonuses. Godrick’s documented effect adds +5 to all eight attributes once activated; it does not raise your actual character level. The values below are your chosen baseline, not verified HP/AR results.</p>'+
  '<div class="hub-eight-stats">'+labels.map((l,i)=>'<label>'+e(l)+'<input type="number" data-rune-stat="'+i+'" inputmode="numeric" min="1" max="99" step="1" value="'+(i<3?'20':'10')+'"></label>').join('')+'</div>'+
  '<label class="hub-check"><input id="hub-rune-active" type="checkbox"> Rune Arc used and Godrick’s Great Rune active</label>'+
  '<div id="hub-rune-output" class="hub-result" role="status" aria-live="polite">Not activated: base stats are unchanged.</div>'+
  '<p>If any adjusted stat would exceed 99, this bounded reference refuses to invent a beyond-99 result. Only attributes are shown; HP, FP, stamina and equipment-derived effects require separate source curves.</p>','rune-preview')+
 panel('What does each Great Rune do?',
  tables(['Great Rune','Source-described effect','Reference'],runeList.map(([name,effect,src])=>row([e(name),e(effect),link(src,'Read source')])).join(''))+
  '<p>The Great Rune of the Unborn relates to rebirth and respec rather than the above Rune Arc effect list; use '+link('../respec-planner/','Respec Planner')+' for allocation arithmetic. Great Runes are typically restored/equipped at a Site of Grace and activated with a Rune Arc, with effects ending on death. Review '+link('https://eldenring.wiki.gg/wiki/Great_Runes','the Great Runes mechanics reference')+' for exceptions and patch context.</p>');
}
const buildExampleUrl=(origin,rawTarget,expectedLevel)=>{
 const cls=CLASSES.find(c=>c.name===origin&&!c.dlc);
 if(!cls||!Array.isArray(rawTarget)||rawTarget.length!==8)
  throw new Error('Unknown original class or eight-stat target');
 // Class optimizer treats target stats as MINIMUM targets. Below-origin targets
 // are not valid exact Build Planner values and must be raised to class minima.
 const valid=validateStats(rawTarget.map((x,i)=>Math.max(x,cls.stats[i])),cls);
 if(buildLevel(cls,valid)!==expectedLevel)
  throw new Error('Lowest-level class example does not match Build Planner math');
 const p=new URLSearchParams();p.set('origin',cls.name);p.set('stats',valid.join(','));
 return '../build-planner/?'+p.toString();
};
function buildsBody(){
 const observed=getReviewedBuildExamples();
 const sample=getClassRunePresetSummaries();
 if(observed.length!==3||sample.length!==4)throw Error('Reviewed build vectors changed');
 const first=observed.map(x=>'<article class="hub-plan" data-hub-build="'+e((x.label+' '+x.purpose).toLowerCase())+'"><h3>'+e(x.label)+'</h3><p>'+e(x.purpose)+'</p><p>'+e(x.explanation)+'</p><p><strong>Attribute points:</strong> '+e(x.stats.join(' / '))+'</p><p>Original starting class: '+e(x.origin)+' · Character level: <strong>'+x.level+'</strong> · Runes from origin: '+x.runesFromOrigin.toLocaleString('en-US')+'.</p><p class="hub-subtext">Example only; not a verified gear recommendation.</p><p><a class="btn alt" href="'+e(buildExampleUrl(x.origin,x.stats,x.level))+'">Open eight stats in Build Planner</a></p></article>');
 const second=sample.map(x=>'<article class="hub-plan" data-hub-build="'+e((x.label+' '+x.minimumLevelClass).toLowerCase())+'"><h3>'+e(x.label)+'</h3><p>Requested eight-stat target: <strong>'+e(x.stats.join(' / '))+'</strong></p><p>Lowest-level starting origin: <strong>'+e(x.minimumLevelClass)+'</strong>, target level '+x.minimumLevel+'.</p><p>Cheapest new-character rune path: <strong>'+e(x.minimumRuneClass)+'</strong> with '+x.minimumRunes.toLocaleString('en-US')+' runes from origin.</p><p class="hub-subtext">Two different objectives; the lowest final level need not be the cheapest rune cost. <strong>Important:</strong> this target is a minimum, not always an exact playable spread; the planner link raises any attributes below that class&#39;s starting minimum before opening.</p><p><a class="btn alt" href="'+e(buildExampleUrl(x.minimumLevelClass,x.stats,x.minimumLevel))+'">Open lowest-level class target in Build Planner</a></p></article>');
 return renderBuildIntentPaths()+
 panel('Original build and class-target plans',
  '<p><strong>Attribute order:</strong> VIG / MND / END / STR / DEX / INT / FAI / ARC. The first three plans are computed from a real non-DLC starting class and checked level budget. The next four demonstrate optimizer targets, not published PvP win rates, special weapon synergies or the “best bleed build.”</p>'+
  '<label class="hub-search">Find a build style or origin<input id="hub-build-query" type="search" maxlength="70" placeholder="Strength, Faith, Samurai..."></label>'+
  '<p id="hub-build-status" class="hub-status" role="status">Seven original, reproducible source-derived examples.</p>'+
  '<div class="hub-card-grid">'+[...first,...second].join('')+'</div>','builds-browse')+
 panel('How to use the examples',
  '<p>Use '+link('../build-planner/','Build Calculator')+' to enter a full eight-attribute spread, change your starting class, inspect RL125/RL150 budgets and see runes. For source-vector starting-class comparisons, use '+link('../class-optimizer/','Class Optimizer')+'. Visit '+link('../soft-caps/','Soft Caps')+' to understand why raising one attribute need not yield the same improvement at every level.</p>'+
  '<p>No build here asserts a complete equipment list, verified weapon Attack Rating, boss damage, status buildup or “tier list 2026.” Those require explicit gear, encounter conditions and independent evidence. Official introduction to '+link(baseSource,'the eight attribute roles')+'.</p>');
}
function sealBody(){
 return panel('Compare two Incant Scaling values you measured yourself',
  '<p>Enter <strong>Incant Scaling exactly as shown in your game equipment interface</strong> after equipping each Sacred Seal under the same character conditions. This tool compares those two numeric values. It does <strong>not</strong> derive a seal’s scaling from Faith or Arcane, upgrade it, or calculate spell HP damage.</p>'+
  '<div class="hub-controls"><label>Seal A name<input id="hub-seal-name-a" type="text" maxlength="60" value="Seal A"></label>'+
  '<label>Seal A displayed Incant Scaling<input id="hub-seal-a" type="number" step="0.1" min="1" max="9999" value="200" inputmode="decimal"></label>'+
  '<label>Seal B name<input id="hub-seal-name-b" type="text" maxlength="60" value="Seal B"></label>'+
  '<label>Seal B displayed Incant Scaling<input id="hub-seal-b" type="number" step="0.1" min="1" max="9999" value="240" inputmode="decimal"></label></div>'+
  '<p id="hub-seal-result" class="hub-result" aria-live="polite">Compare the two entered scaling values.</p>'+
  '<p>Example: entered 200 vs 240 means Seal B displays <strong>40 more Incant Scaling</strong>, or <strong>20% higher</strong> than Seal A’s displayed number. This <strong>does not</strong> establish 20% more damage from all incantations: spell-family bonuses, hybrid catalysts, heals, buffs, defenses and different scaling paths are not modeled.</p>','seal-compare')+
 panel('Check 12 Sacred Seals and 20 Glintstone Staffs for your attributes',
  '<p>Use the exact eight-attribute Build link above, or enter <strong>your actual five weapon-requirement attributes</strong> here. Load the bundled 487-item historical reference only when you click. The 32 catalyst entries have <strong>source-reported equipment requirements</strong>, not current-patch-certified Incant Scaling, staff Sorcery Scaling, upgrades, or damage. Requirements met means only the listed source requirements are met.</p>'+
  '<p id="hub-catalyst-build-context" class="hub-status" role="status">No Build imported. The five fields below start at 10 as examples; enter your own values before relying on a requirement comparison.</p>'+
  '<a id="hub-catalyst-build-return" class="btn alt" href="../build-planner/" hidden>Return to original Build attributes ↗</a>'+
  '<div class="hub-controls">'+
   ['STR','DEX','INT','FAI','ARC'].map(k=>'<label>'+k+' (1–99)<input id="hub-catalyst-'+k.toLowerCase()+'" type="number" min="1" max="99" step="1" value="10" inputmode="numeric"></label>').join('')+
   '<label>Catalyst family<select id="hub-catalyst-family"><option value="all">All 32</option><option value="Sacred Seal">Sacred Seals</option><option value="Glintstone Staff">Glintstone Staffs</option></select></label>'+
  '</div>'+
  '<label><input type="checkbox" id="hub-catalyst-sote"> Include Shadow of the Erdtree items (requires owning DLC)</label>'+
  '<label><input type="checkbox" id="hub-catalyst-eligible"> Show source-requirements-met items only</label>'+
  '<p><button id="hub-catalyst-load" type="button" class="btn">Load local 32-catalyst requirements</button></p>'+
  '<p id="hub-catalyst-status" class="hub-status" role="status" aria-live="polite">Not loaded. Only a local bundled reference is requested after you click.</p>'+
  '<div id="hub-catalyst-results" class="hub-list" aria-live="polite"></div>'+
  '<div class="hub-controls">'+
   '<label>Select source-eligible Sacred Seal<select id="hub-catalyst-pick" disabled><option value="">Load source first</option></select></label>'+
   '<button id="hub-catalyst-apply-a" type="button" class="btn alt" disabled>Use as Seal A (clear old reading)</button>'+
   '<button id="hub-catalyst-apply-b" type="button" class="btn alt" disabled>Use as Seal B (clear old reading)</button>'+
  '</div>'+
  '<p id="hub-catalyst-apply-status" class="hub-status" role="status" aria-live="polite">Selecting a source seal does not calculate Incant Scaling. Enter its actual status-screen value above after equipping it in-game.</p>'+
  '<p><strong>Glintstone Staffs:</strong> listed for historical source equipment requirements only. For seven separately sourced sorcery calculations with explicit catalyst source loading, use '+link('../spell-calculator/','the Spell Calculator')+'. No staff result is copied into the Incant Scaling comparison.</p>',
  'catalyst-requirements')+
 panel('Pinned v1.17 catalyst scaling — source-derived, opt-in',
  '<p><strong>New independent numeric mode:</strong> first click <strong>Load local 32-catalyst requirements</strong> above. Then explicitly download the frozen public v1.17 game-derived regulation JSON (3296 weapon/affinity variants, up to 16 MB) from its pinned GitHub commit. No third-party script executes and no request occurs merely from visiting this page, opening a Build link, changing a filter or selecting a catalyst. The open-source calculator uses the <strong>Holy spell-scaling channel (4)</strong> for Sacred Seals and <strong>Magic channel (1)</strong> for staffs; source curves and reinforcement factors are applied per stat. Results are <strong>v1.17 source-model values, not current Regulation 1.17.3 game-client measurements</strong>.</p>'+
  '<div class="hub-controls">'+
   '<label>Catalyst A (eligible historical source)<select id="hub-v117-catalyst-a" disabled><option value="">Load local catalog first</option></select></label>'+
   '<label>Upgrade A (+0–25, capped by source)<input id="hub-v117-catalyst-upgrade-a" type="number" min="0" max="25" step="1" value="0" inputmode="numeric"></label>'+
   '<label>Catalyst B (optional, same family)<select id="hub-v117-catalyst-b" disabled><option value="">Optional B</option></select></label>'+
   '<label>Upgrade B (+0–25, capped by source)<input id="hub-v117-catalyst-upgrade-b" type="number" min="0" max="25" step="1" value="0" inputmode="numeric"></label>'+
  '</div>'+
  '<p><button id="hub-v117-catalyst-source" class="btn alt" type="button" disabled>Load pinned public v1.17 catalyst parameters (user opt-in)</button> '+
  '<button id="hub-v117-catalyst-calc" class="btn" type="button" disabled>Calculate source-derived scaling</button></p>'+
  '<p id="hub-v117-catalyst-status" class="hub-status" role="status" aria-live="polite">Neither the external parameters nor their outputs are loaded. First choose Load local 32-catalyst requirements above.</p>'+
  '<div id="hub-v117-catalyst-result" class="hub-list" role="status" aria-live="polite"></div>'+
  '<p>Numeric output is isolated from the <strong>manual in-game Incant Scaling A/B values</strong> at the top of this page. No automatic copy between them occurs. If either catalyst lacks source data, a required attribute, or a supported upgrade level, no source-derived comparison is reported. Even a higher value does not establish higher real spell damage/healing or best-catalyst rankings: attack coefficients, damage types, passive bonuses, enemy defenses and patch/version differences are outside this check. '+link('../validation-status/','Source verification notes')+'.</p>',
  'catalyst-pinned-source')+
 panel('What this seal calculator can and cannot answer',
  '<h3>Why is this not a fully automatic Faith-to-Scaling chart?</h3>'+
  '<p>Each catalyst has its own weapon upgrade and attribute scaling parameters. Published software source licenses do not automatically license game-derived regulation tables, and the present site does not have a complete current-patch independently validated Sacred Seal parameter dataset. Rather than produce false exact results, this page uses the two numbers you actually see in-game.</p>'+
  '<h3>Will higher displayed Incant Scaling always mean higher final damage?</h3>'+
  '<p>No. The above percentage describes <em>the two entered status-screen values only</em>. It is not a guaranteed percent damage advantage. Spell-specific multipliers, split scaling, healing exceptions, catalyst bonuses and enemy mitigation are outside this manual comparison.</p>'+
  '<p>The official '+link(baseSource,'attribute guide')+' separates Faith and Intelligence spell families. See '+link('../spells/','Spells & FP Reference')+' for sourced sorcery examples, '+link('../spell-calculator/','Spell Calculator')+' for limited staff-specific observations, and '+link('../validation-status/','the current source accuracy status')+'.</p>');
}

// Additional search-intent decisions reuse existing calculators and provenance.
// These are decision aids, not fabricated current-patch tier lists or data sets.
const intentGuides=Object.freeze({
 'weapons':()=>panel('How to choose a weapon without an unsupported best-weapons tier list',
  '<p><strong>1. Filter by weapon family.</strong> Start with the category totals and local search above; shields are counted separately from damage comparisons. <strong>2. Check requirements.</strong> Take the candidate to '+link('../weapon-requirements/','1H/2H Weapon Requirements')+' with your real STR/DEX/INT/FAI/ARC values. <strong>3. Compare the same character conditions.</strong> '+link('../weapon-compare/','Weapon Comparison')+' uses source-limited nominal v1.17 AR, not boss-specific DPS.</p>'+
  '<p>A defensible “best Strength”, “best Dex”, “best Faith” or “bleed weapon” answer also needs current-patch reinforcement, affinity, moveset, status buildup, enemy defense and player preference. The catalog does not supply a verified ranking, and this page does not label an AR winner a universally best weapon.</p>','weapons-decision-guide'),
 'armor':()=>panel('Choose armor for a real equipment-load and Poise goal',
  '<p><strong>Step 1:</strong> establish the maximum equipped weight for the roll tier you want in '+link('../equip-load-calculator/','Equip Load Calculator')+'. <strong>Step 2:</strong> after explicitly loading the pinned source, filter by slot, weight and Poise above. <strong>Step 3:</strong> use '+link('../armor-optimizer/','Armor Optimizer')+' only with the source-backed items and constraints you actually selected.</p>'+
  '<p>The ten reference combinations are not a ranking of the best armor sets for every build. Poise thresholds, individual damage negation, fashion, talisman effects and current game patch can change the decision. No source field is filled by guessing.</p>','armor-decision-guide'),
 'talismans':()=>panel('Selecting a talisman for the effect you actually need',
  '<p>Use the fourteen isolated selections to inspect whether an observed bonus concerns an <strong>attribute</strong>, maximum HP, stamina or equip load. Compare a candidate under the same Wretch-10 reference conditions before transferring assumptions to another build. For roll weight, calculate your own load in '+link('../equip-load-calculator/','Equip Load')+'; for allocation decisions, use '+link('../build-planner/','Build Planner')+'.</p>'+
  '<p>This is not an “all talismans” encyclopedia: talismans outside the observed fourteen, legendary acquisition routes, the best talismans by build and multiple-item stack outcomes are not established by these rows. Such missing entries must not silently appear in search results.</p>','talisman-decision-guide'),
 'spells':()=>panel('Choose between a sorcery FP plan and a Sacred Seal comparison',
  '<p>For the seven source-observed <strong>sorceries</strong>, select a spell and your actual current FP above to calculate how many whole casts the budget supports. If you are deciding between <strong>incantations or Sacred Seals</strong>, first read the game-displayed Incant Scaling values and compare them in '+link('../spell-scaling-calculator/','Seal Calculator')+'. For limited staff-specific observed examples, use '+link('../spell-calculator/','Spell Calculator')+'.</p>'+
  '<p>Do not mistake an FP-per-cast comparison for damage, healing effectiveness, top incantations, all spells, staff rankings or a current-game tier list. This page intentionally does not populate unsupported incantation entries.</p>','spell-decision-guide'),
 'builds':()=>panel('Turn an example into your own playable character plan',
  '<p><strong>1. Pick an eight-stat goal</strong> from a transparent example rather than treating it as a meta build. <strong>2. Compare starting origins</strong> using '+link('../class-optimizer/','Class Optimizer')+'. <strong>3. Enter your level target</strong> into '+link('../build-planner/','Build Planner')+' and examine '+link('../soft-caps/','attribute soft caps')+'. <strong>4. Check weapon requirements and roll load</strong> before choosing equipment.</p>'+
  '<p>Strength, bleed, Samurai and Faith queries describe different playstyles. The seven vectors are arithmetic starting points, not complete weapon/talisman/armor loadouts, PvP effectiveness rankings or a verified “2026 build tier list.”</p>','build-decision-guide')
});

const generators={'weapons':weaponBody,'armor':armorBody,'talismans':talismanBody,'spells':spellBody,'great-runes':runeBody,'builds':buildsBody,'spell-scaling-calculator':sealBody};
const extras=[['weapons','Weapons'],['armor','Armor'],['talismans','Talismans'],['spells','Spells'],['great-runes','Great Runes'],['builds','Builds'],['spell-scaling-calculator','Seal Calculator']];
const followUp = {
  weapons: ['Will the weapon work with your stats?', 'First check the grip you plan to use. Once you meet the requirements, compare attack ratings with the same upgrade level and affinity.', ['weapon-requirements','Check one hand vs. two'], ['weapon-compare','Compare up to four weapons']],
  armor: ['How much weight can you spend on armor?', 'Equip your weapons and talismans first. Use the remaining weight budget to find armor that meets your Poise goal without changing your roll.', ['equip-load-calculator','Find your roll limit'], ['armor-optimizer','Search armor combinations']],
  talismans: ['Does swapping a talisman break your build?', 'Remove the old bonus from your stats before testing weapon requirements. If maximum load also changes, use the new maximum when checking your roll.', ['weapon-requirements','Check unboosted stats'], ['equip-load-calculator','Recheck your load']],
  spells: ['What if the combo costs too much FP?', 'Try replacing the most expensive cast and compare damage per FP. For incantations, keep Faith and the spell fixed while comparing seals.', ['spell-calculator','Compare damage per FP'], ['spell-scaling-calculator','Compare Sacred Seals']],
  'great-runes': ['Can you still use your gear after a death?', 'Turn off the Great Rune bonus above. Check the weapon that needs the most Strength or Dexterity, then check your roll with the lower maximum load.', ['weapon-requirements','Test requirements without the bonus'], ['equip-load-calculator','Check the new roll tier']],
  builds: ['New character or rebirth?', 'A new character can save levels by choosing a different origin. For an existing character, keep your starting class and redistribute only the points you earned.', ['class-optimizer','Compare starting classes'], ['respec-planner','Reallocate at the same level']],
  'spell-scaling-calculator': ['Does the higher scaling value help your spell?', 'Test the same incantation against the same defenses. Keep equipment bonuses fixed, then compare how many casts fit into your FP budget.', ['spell-calculator','Check incantation damage'], ['spells','Plan a casting sequence']]
}
function renderFollowUp(slug) {
  const [heading,guide,...destinations]=followUp[slug]
  return '<section class="panel hub-panel hub-footer-links"><h2>'+e(heading)+'</h2><p>'+e(guide)+'</p><nav aria-label="Next steps">'+destinations.map(([route,title])=>link('../'+route+'/',title)).join('')+'</nav></section>'
}

export function renderKeywordHub(slug,catalog){
 if(!HUB_ROUTES.includes(slug))throw Error('Unregistered keyword hub '+slug);
 const m=target[slug],prefix='../',body=generators[slug](catalog);
 const shortcut={weapons:'Check swap weight',armor:'Check Poise after a swap',talismans:'Compare HP and damage reduction',spells:'Budget a spell combo'}[slug]
 const related=(shortcut?'<a href="#decision">'+shortcut+'</a> · ':'')+extras.filter(([n])=>n!==slug).map(([n,label])=>link('../'+n+'/',label)).join(' · ');
 return '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
 '<title>'+e(m.title)+'</title>'+
 '<meta name="description" content="'+e(m.lead)+'">'+
 '<link rel="icon" type="image/svg+xml" href="../favicon.svg">'+
 '<link rel="stylesheet" href="../assets/style.css"><link rel="stylesheet" href="../assets/keyword-hubs.css?v=a8a1b3c"></head>'+
 '<body data-page="hub-'+e(slug)+'">'+
 '<header class="site-header"><div class="container header-inner">'+
 '<a class="brand" href="../" aria-label="Elden Ring Calculator homepage"><span class="brand-mark" aria-hidden="true">✧</span><span><span class="brand-name">ELDEN RING <span class="gold">CALCULATOR</span></span></span></a>'+
 '<nav class="nav" aria-label="Main navigation"><a href="../">Tools</a><a href="../build-planner/">Build Planner</a><a href="../weapon-database/">Weapons</a><a href="../class-optimizer/">Class Optimizer</a><a href="../level-rune-calculator/">Rune Calculator</a></nav><details class="mobile-menu"><summary aria-label="Open mobile navigation">Menu ☰</summary><nav aria-label="Mobile navigation"><a href="../">Tools</a><a href="../build-planner/">Build Planner</a><a href="../weapons/">Weapons</a><a href="../spells/">Spells</a></nav></details>'+
 '<a class="header-status" href="../validation-status/"><span class="status-dot"></span> Accuracy record</a></div></header>'+
 '<main class="container hub-page"><nav class="seo-breadcrumb" aria-label="Breadcrumb"><ol><li><a href="../">Elden Ring Calculator</a></li><li aria-current="page">'+e(m.title)+'</li></ol></nav><section class="hero hub-hero"><div class="eyebrow">Source-attributed Elden Ring reference · browser-only</div><h1>'+e(m.h1)+'</h1><p>'+e(m.lead)+'</p><span class="pill">'+e(m.badge)+'</span></section>'+
 '<nav class="hub-anchor" aria-label="Related topic references">'+related+'</nav>'+body+renderDecision(slug)+(intentGuides[slug]?.()||'')+caveat+
 renderFollowUp(slug)+'</main>'+ 
 '<footer class="site-footer"><div class="container footer-flex"><div><a class="footer-brand" href="../">✧ ELDEN RING CALCULATOR</a><p>Unofficial fan-made reference. Not affiliated with FromSoftware or Bandai Namco Entertainment.</p></div><div class="footer-links"><a href="../validation-status/">Accuracy &amp; sources</a><a href="../privacy/">Privacy</a><a href="../about/">About</a></div></div></footer>'+
 '<script type="module" src="../src/keyword-hubs-client.mjs"></script></body></html>';
}
