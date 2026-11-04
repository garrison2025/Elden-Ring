/**
 * Crawlable, intent-specific task guidance from an existing user-audited catalog.
 * Never call minimum requirements a "best weapon" list or infer a status value.
 * The inputs are the SAME bundled source as the interactive weapon browser.
 */
const h=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const sourceLink=(href,title)=>'<a href="'+h(href)+'">'+h(title)+'</a>';
const frame=(title,contents,id)=>'<section class="panel hub-panel hub-seo-intent" id="'+h(id)+'"><h2>'+h(title)+'</h2>'+contents+'</section>';
export function renderWeaponStatIntents(catalog){
 if(!Array.isArray(catalog?.weapons)||catalog.weapons.length!==487)
  throw Error('Source weapon count changed; re-review static keyword examples');
 const groups=[
  {slug:'str',label:'Strength requirement 20+',index:0,min:20},
  {slug:'dex',label:'Dexterity requirement 20+',index:1,min:20},
  {slug:'fai',label:'Faith requirement 18+',index:3,min:18}
 ];
 const known=w=>typeof w?.id==='string'&&w.id.trim()&&typeof w.name==='string'&&w.name.trim()&&
  !/shield/i.test(w.category??'')&&
  Array.isArray(w.requirements)&&w.requirements.length===5&&
  w.requirements.every(n=>Number.isInteger(n)&&n>=0&&n<=99)&&
  !(w.flags??[]).some(f=>/requirement.*conflict|conflict.*requirement|unknown.*requirement|requirement.*unknown/i.test(f));
 const sections=groups.map(g=>{
  const all=catalog.weapons.filter(w=>known(w)&&w.requirements[g.index]>=g.min)
   .sort((a,b)=>a.requirements[g.index]-b.requirements[g.index]||a.name.localeCompare(b.name));
  if(all.length<6)throw Error('Need six real requirements for '+g.label);
  const rows=all.slice(0,6).map(w=>'<tr><th scope="row">'+
   sourceLink('../weapon-database/?weapon='+encodeURIComponent(w.id),w.name)+
   '</th><td>'+h(w.category)+'</td><td>'+h(w.requirements.join(' / '))+
   '</td><td>'+h(Number.isFinite(w.weight)?w.weight:'Not recorded')+'</td></tr>').join('');
  return '<section class="hub-intent-group" aria-labelledby="hub-req-'+g.slug+'">'+
   '<h3 id="hub-req-'+g.slug+'">'+h(g.label)+'</h3>'+
   '<p>'+all.length+' source records meet this one attribute threshold. Six examples are ordered by the MINIMUM REQUIREMENT, not combat performance.</p>'+
   '<div class="hub-table-scroll" role="region" tabindex="0" aria-label="'+h(g.label)+' reference entries"><table class="hub-table">'+
   '<thead><tr><th>Weapon reference</th><th>Family</th><th>STR / DEX / INT / FAI / ARC</th><th>Weight</th></tr></thead><tbody>'+rows+'</tbody></table></div></section>';
 }).join('');
 return frame('Strength, Dex and Faith weapon requirements: source-backed examples',
  '<p>Looking for <strong>Strength weapons</strong>, <strong>Dexterity weapons</strong> or <strong>Faith weapons</strong>? This is an evidence-limited eligibility lookup, not a best-weapons tier list. A higher required attribute is not proof of higher scaling, damage, an accessible early-game weapon, or PvP/PvE superiority. Each table comes from the existing community reference, with unknown or disputed requirements excluded.</p>'+
  sections+
  '<p>Use '+sourceLink('../weapon-requirements/','the one- or two-hand requirement checker')+
  ' to test your actual stats. Then compare matched level, affinity and upgrade with '+
  sourceLink('../weapon-ar-calculator/','Weapon AR Calculator')+
  '. A Bleed weapon recommendation additionally requires independent status-buildup and encounter evidence; this reference does not invent those values. '+
  sourceLink('../validation-status/','See source confidence')+'.</p>',
  'weapons-stat-intents');
}
export function renderIncantationGuide(){
 return frame('How to use incantations in Elden Ring: four steps',
  '<p>Incantations and sorceries require different casting equipment. The in-game tutorial describes memorizing spells at a Site of Grace, using a <strong>Sacred Seal for incantations</strong> and a <strong>staff for sorceries</strong>; casting spends FP. Our optional historical reference list is not all current-patch incantations.</p>'+
  '<ol class="hub-intent-steps">'+
  '<li><strong>Memorize the incantation.</strong> At a Site of Grace, select Memorize Spell and an available memory slot.</li>'+
  '<li><strong>Equip a Sacred Seal.</strong> Select the equipped seal in a hand; a Glintstone Staff alone will not cast an incantation.</li>'+
  '<li><strong>Check attributes and FP.</strong> Compare the selected spell requirements with your real stats. Faith is common, but extra attributes may apply; missing requirements are not zero.</li>'+
  '<li><strong>Select and cast the spell.</strong> Use the action for the hand holding the Sacred Seal and ensure enough FP remains. Seal scaling and final damage are separate questions.</li></ol>'+
  '<p><strong>Looking for an incantation list?</strong> Go to the '+
  sourceLink('#spells-community-browser','optional historical spell browser')+
  ', click Load, and filter the family to <strong>Incantations</strong>. Its 98 recorded entries are a historical sample, not a complete Regulation 1.17.3 catalog. For an actual Seal A/B choice, use '+
  sourceLink('../spell-scaling-calculator/','manual Incant Scaling comparison')+'.</p>'+
  '<p>Mechanics references: '+
  sourceLink('https://eldenring.wiki.gg/wiki/About_Sorceries_and_Incantations','in-game tutorial transcription')+
  ' · '+sourceLink('https://eldenring.wiki.gg/wiki/Sacred_Seals','Sacred Seals and controls')+
  '. No unsupported rankings or spell damage values are introduced.</p>',
  'incantations-howto');
}
export function renderBuildIntentPaths(){
 return frame('Strength, Faith, bleed and level plans solve different player problems',
  '<div class="hub-intent-compare">'+
  '<div><h3>Strength / Dexterity</h3><p>Choose a target level and check minimum weapon requirements before allocating extra STR or DEX. '+
  sourceLink('../weapons/#weapons-stat-intents','See real source requirement examples')+'.</p></div>'+
  '<div><h3>Faith / Incantations</h3><p>Plan Faith and any secondary spell requirements first. Choose a Sacred Seal independently of your FP budget. '+
  sourceLink('../spells/#incantations-howto','Read the casting guide')+'.</p></div>'+
  '<div><h3>Bleed / Arcane</h3><p>A character with high ARC does not automatically have verified Blood Loss buildup, eligible affinities or boss proc timings. Use '+
  sourceLink('../damage-calculator/','manual combat tests')+' only with real inputs.</p></div>'+
  '<div><h3>Rune level 125 / 150</h3><p>Verify an eight-stat target fits the selected starting class, then check the rune budget and equipment load. '+
  sourceLink('../build-planner/','Plan exact stats')+' · '+sourceLink('../class-optimizer/','compare origins')+'.</p></div>'+
  '</div><p>These are decision paths for seven example character stat allocations, not full gear builds, best-bleed rankings, patch-specific PvP ratings, or a manufactured 2026 tier list.</p>',
  'build-intent-paths');
}
