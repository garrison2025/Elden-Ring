import {SOFT_CAP_GUIDE,SOFT_CAP_SOURCE} from '../public/src/soft-caps-reference.mjs';
export const SOFT_CAPS_MARKER='<!-- OFFICIAL_SOFT_CAP_REFERENCE_TABLE -->';
const h=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function renderSoftCapsReference(){
 if(SOFT_CAP_GUIDE.length!==12||new Set(SOFT_CAP_GUIDE.map(x=>x.key)).size!==12)
  throw Error('Soft cap reference completeness changed, source review required.');
 const trs=SOFT_CAP_GUIDE.map(x=>{
  if(x.caps.some((v,i)=>!Number.isInteger(v)||v<1||v>99||(i>0&&v<=x.caps[i-1])))
   throw Error('Invalid ordered source breakpoint '+x.key);
  return '<tr><th scope="row">'+h(x.stat)+'</th><td>'+h(x.label)+'</td>'+
   '<td>'+x.caps.join(' / ')+'</td><td>'+h(x.note)+'</td></tr>';
 }).join('\n');
 return '<section class="panel info soft-caps-table" id="soft-cap-table" aria-labelledby="soft-cap-table-title">'+
 '<div class="eyebrow">Breakpoints separated by actual effect · 12 source categories</div>'+
 '<h2 id="soft-cap-table-title">Elden Ring soft caps table: all eight attributes</h2>'+
 '<p>Read each row as <strong>stat + effect</strong>, not a blanket stat maximum. For example, Endurance has two rows because its stamina and equip-load returns change at different points. These are approximate explanations from the publisher’s historical guide, not current-patch marginal-gain curves.</p>'+
 '<div class="table-wrap soft-caps-table-scroll" role="region" tabindex="0" aria-label="Elden Ring all eight attribute and effect soft cap breakpoints">'+
 '<table class="datatable"><caption>Publisher-described general attribute breakpoints grouped by return type</caption>'+
 '<thead><tr><th scope="col">Attribute</th><th scope="col">Effect measured</th>'+
 '<th scope="col">Approximate soft caps</th><th scope="col">Scope and limitations</th></tr></thead>'+
 '<tbody>'+trs+'</tbody></table></div>'+
 '<p class="note">Every breakpoint must be read in context. Strength and Dexterity weapon numbers are approximate, while weapon and spell-tool curves may be equipment-dependent. Reference: <a href="'+SOFT_CAP_SOURCE+'" target="_blank" rel="noopener noreferrer">Bandai Namco official Advanced Stats guide (2023)</a>. These are not independently rechecked against every Regulation 1.17.3 weapon, staff or seal.</p></section>';
}
export function injectSoftCapsReference(html){
 if(typeof html!=='string'||html.split(SOFT_CAPS_MARKER).length!==2)
  throw Error('Soft cap route requires exactly one static reference marker.');
 return html.replace(SOFT_CAPS_MARKER,renderSoftCapsReference());
}
