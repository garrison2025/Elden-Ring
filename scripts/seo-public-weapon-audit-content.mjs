/**
 * Standalone, crawlable content for two formerly developer-only pages.
 * The source-review examples are generated directly from the same validated
 * ledger that feeds the interactive 72-item page, never hand-copied.
 *
 * This is a source-to-source audit, NOT real 1.17.3 gameplay validation.
 */
import {validateRecoveredSourceReferences} from '../public/src/recovered-weapon-reference.mjs';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
 .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const link=(url,label)=>{
 if(typeof url!=='string'||!/^https:\/\//.test(url))
  throw Error('Public source-reference link must be HTTPS.');
 return '<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>';
};
const addBefore=(html,needle,fragment)=>{
 if(html.includes('id="public-source-methodology"')||html.includes('id="public-workbench-guide"'))
  throw Error('Public weapon SEO content already injected: duplicate guide blocked.');
 if(!html.includes(needle)||html.split(needle).length!==2)
  throw Error('Public weapon SEO content boundary changed or duplicated.');
 return html.replace(needle,fragment+needle);
};
const reported=(record,field,which)=>{
 if(field==='requirements')return (which==='first'?
  record.requirementsPinned117:record.requirementsFromReference).join(' / ');
 if(field==='attackAtPlusZero')return (which==='first'?
  record.reference.attackAtPlusZero:record.crosscheck.attackAtPlusZero).join(' / ');
 if(field==='scalingAtPlusZero')return (which==='first'?
  record.reference.scalingAtPlusZero:
  record.crosscheck.scalingGradesAsReported.map(v=>v??'not listed')).join(' / ');
 throw Error('Unexpected source dispute field '+field);
};
const fields=Object.freeze({
 requirements:'STR / DEX / INT / FAI / ARC requirements',
 attackAtPlusZero:'+0 physical / magic / fire / lightning / holy',
 scalingAtPlusZero:'Unupgraded STR / DEX / INT / FAI / ARC grades'
});
export function injectPublicWeaponSourceGuide(html,ledger,catalog){
 const counts=validateRecoveredSourceReferences(ledger,catalog);
 if(counts.total!==72||counts.sourceConflicts!==8||counts.currentGameVerified!==0||
  counts.thirdSourceFields!==9)
  throw Error('Research source evidence has changed: re-review index-ready public guide.');
 const differences=ledger.records.filter(x=>x.disputedFields.length);
 const rows=differences.flatMap(x=>x.disputedFields.map(field=>{
  if(!Object.hasOwn(fields,field))throw Error('Unrecognized source disagreement field');
  return '<tr><th scope="row">'+esc(x.name)+'</th><td>'+esc(fields[field])+'</td>'+
   '<td>'+esc(reported(x,field,'first'))+'</td><td>'+esc(reported(x,field,'second'))+'</td>'+
   '<td>'+link(x.reference.sourceUrl,'Community source A')+' · '+
    link(x.crosscheck.sourceUrl,'Individual source B')+
    (x.thirdSource?' · '+link(x.thirdSource.sourceUrl,'Third published source'):'')+
   '</td></tr>';
 }));
 if(rows.length!==9)throw Error('Expected nine contested fields from eight items');
 const guide=
 '<section class="panel info" id="public-source-methodology" aria-labelledby="public-source-methodology-title">'+
 '<span class="eyebrow">Public source-audit guide · v1.17 references · not 1.17.3 certified</span>'+
 '<h2 id="public-source-methodology-title">How to read the 72 weapon source references</h2>'+
 '<p>This page is a <strong>source comparison and uncertainty audit</strong>, not a substitute for the <a href="../weapon-database/">487-entry weapon database</a> or the <a href="../weapon-ar-calculator/">weapon AR calculator</a>. Each entry below represents a published candidate at <strong>default affinity and reinforcement +0</strong>. The two named public references are not original in-game screenshots; a difference between them remains unresolved even when a third site agrees.</p>'+
 '<ol><li><strong>Check the +0 field.</strong> Weapon base-attack components are not total player Attack Rating, and letter grades are not numerical scaling.</li>'+
 '<li><strong>Read both sources.</strong> A source may omit a letter instead of explicitly showing a dash. Original <code>?</code> entries preserve that distinction.</li>'+
 '<li><strong>Inspect the conflict evidence.</strong> The table below shows exactly where independently hosted pages report different numbers or grades. Published agreement is not proof of independent data lineage.</li>'+
 '<li><strong>Use current-game screenshots only for verification.</strong> Compare the application/regulation version and the uninfused +0 equipment-detail menu before promoting any field. The <a href="../validation-status/">accuracy record</a> documents remaining evidence gates.</li></ol>'+
 '<p><strong>Dataset scope:</strong> '+counts.total+' historical candidates, '+
 counts.crosscheckedReferences+' with a second public source, '+
 counts.sourceConflicts+' records with disagreements across '+
 rows.length+' disputed fields, and '+counts.currentGameVerified+
 ' independently verified in-game records. The complete searchable 72-entry source table is available further down this page; it is loaded from this site\'s local JSON without external paid APIs.</p>'+
 '</section>'+
 '<section class="panel info" id="public-source-dispute-table" aria-labelledby="public-source-dispute-heading">'+
 '<h2 id="public-source-dispute-heading">Eight named weapon conflicts · nine documented fields</h2>'+
 '<p>Below are actual conflicting published source observations from the site\'s reviewed ledger. The values remain <strong>unreviewed source claims</strong>, including where the third published reference agrees. Do not use either side as verified current-patch gameplay data.</p>'+
 '<div class="table-wrap"><table class="datatable"><caption>Source-report disagreements at +0, not verified game statistics</caption>'+
 '<thead><tr><th scope="col">Item</th><th scope="col">Disputed field</th><th scope="col">Source A</th><th scope="col">Source B</th><th scope="col">Source citations</th></tr></thead>'+
 '<tbody>'+rows.join('')+'</tbody></table></div>'+
 '<p>For equipment you want to compare by actual source-version model, use the separate <a href="../weapon-compare/">weapon comparison tool</a>. It has its own data and validation boundaries; this ledger cannot silently override that tool.</p>'+
 '</section>';
 return addBefore(html,'<section class="panel"><h2>Source-data audit</h2>',guide);
}
export function injectPublicWeaponWorkbenchGuide(html){
 const guide=
 '<section class="panel info" id="public-workbench-guide" aria-labelledby="public-workbench-guide-title">'+
 '<span class="eyebrow">Advanced weapon data explorer · browser-only</span>'+
 '<h2 id="public-workbench-guide-title">Explore affinities, upgrades and the raw parameter source</h2>'+
 '<p>Use this page when your question is <strong>which variant and reinforcement parameter produced an AR value?</strong> It accepts an opt-in fixed <strong>public v1.17 regulation snapshot</strong> or a local compact JSON file you supply. It lets you inspect source variants, choose a specific reinforcement row, compare one-handed and two-handed outcomes and audit whether the imported dataset has complete required fields. It does <em>not</em> automatically reflect the latest game patch.</p>'+
 '<h3>Choose the right tool</h3>'+
 '<div class="table-wrap"><table class="datatable"><thead><tr><th scope="col">Your goal</th><th scope="col">Use this page or another tool</th><th scope="col">Evidence boundary</th></tr></thead><tbody>'+
 '<tr><th scope="row">Quickly check one weapon AR for your stats</th><td><a href="../weapon-ar-calculator/">Weapon AR Calculator</a></td><td>Source-scoped v1.17 model, not certified current-game damage</td></tr>'+
 '<tr><th scope="row">Inspect many affinity / reinforcement source variants</th><td>Advanced Weapon Data Workbench (this page)</td><td>Explicit user load; source dataset and upgrade rows required</td></tr>'+
 '<tr><th scope="row">Compare two to four named weapons</th><td><a href="../weapon-compare/">Weapon Compare</a></td><td>Source-version nominal AR is not boss damage</td></tr>'+
 '<tr><th scope="row">Review missing or disputed source facts</th><td><a href="../weapon-source-review/">72 Source References &amp; Conflicts</a></td><td>Published data, not game-client certification</td></tr>'+
 '</tbody></table></div>'+
 '<h3>How to use the source-parameter explorer</h3>'+
 '<ol><li><strong>Choose a source.</strong> Click <em>Load public v1.17 dataset</em> yourself, or import your own local JSON; the page does not fetch it automatically.</li>'+
 '<li><strong>Search a weapon and affinity.</strong> Check the full named variant from the imported dataset; never assume a quality, heavy, keen or other affinity solely from the base weapon name.</li>'+
 '<li><strong>Set reinforcement and stats.</strong> Select only levels present in the source file. Input STR, DEX, INT, FAI and ARC for the same character and explicitly decide whether ordinary two-handing applies.</li>'+
 '<li><strong>Read the result as source-derived.</strong> The page can show component calculations and unknown or incomplete source rows. It cannot establish current-patch game parity, enemy damage, motion values, status buildup, or your actual equipped-game status menu.</li>'+
 '<li><strong>Audit and clear your data.</strong> Run the local structural audit to find missing source tables and use Clear from memory when finished. Uploaded JSON remains on your device, not on an account or server.</li></ol>'+
 '<h3>Frequently asked questions</h3>'+
 '<h4>Is this the same as a normal AR calculator?</h4>'+
 '<p>No. A normal AR calculator accepts a weapon and returns a version-scoped model outcome. This workbench is designed to inspect the <strong>source inputs and variant-level differences</strong> behind those outcomes, or to test a separate user-supplied structured dataset.</p>'+
 '<h4>Does an imported file become accurate game data?</h4>'+
 '<p>No. Importing a JSON file or matching two public tables does not verify its licence, patch version, weapon availability, accuracy or individual game-client screenshots. Missing or unsupported numerical fields must remain unknown.</p>'+
 '<h4>Is this tool free and private?</h4>'+
 '<p>The calculations run inside your browser with no account or paid API. The pinned public file is fetched only when explicitly requested from the upstream source. Locally selected files are not uploaded to this site.</p>'+
 '</section>';
 return addBefore(html,'<div class="workbench-grid">',guide);
}
