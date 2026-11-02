/**
 * Human-first, crawlable source-derived comparisons for two existing tools.
 * No extra SEO URLs, AI API, new game stats, or runtime network calls.
 */
import {CLASSES,STATS,loadTier} from '../public/src/core.mjs';
const escape=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
export const CLASS_TABLE_MARKER='<!-- BUILD_VERIFIED_STARTING_CLASS_TABLE -->';
export const EQUIP_TABLE_MARKER='<!-- BUILD_VERIFIED_EQUIP_LOAD_TABLE -->';
export const EQUIP_MAX_EXAMPLES=Object.freeze([50,60,70,80,100]);

export function baseOriginRows(){
 const base=CLASSES.filter(c=>!c.dlc);
 if(base.length!==10)throw new Error('Source base class count changed; audit before public release.');
 return base.map(c=>{
  if(!Number.isInteger(c.level)||c.stats.length!==8||!c.stats.every(Number.isInteger))
   throw new Error('Source starting class record is malformed: '+c.name);
  return Object.freeze({name:c.name,level:c.level,stats:Object.freeze([...c.stats])});
 });
}
export function optionalOriginRows(){
 return CLASSES.filter(c=>c.dlc).map(c=>Object.freeze({
  name:c.name,level:c.level,stats:Object.freeze([...c.stats])
 }));
}
export function renderStartingClassTable(){
 const base=baseOriginRows();
 const tableRows=base.map(c=>
  '<tr><th scope="row">'+escape(c.name)+'</th><td>'+c.level+'</td>'+
   c.stats.map(v=>'<td>'+v+'</td>').join('')+
  '<td><button class="btn alt seo-class-target" type="button" data-class-target="'+
   escape(c.name)+'" aria-label="Use '+escape(c.name)+
   ' starting attributes as optimizer target">Compare stats</button></td></tr>'
 ).join('\n');
 const gated=optionalOriginRows();
 if(gated.length!==2)throw new Error('Optional content class source count changed.');
 return [
  '<section class="panel info seo-intent-reference" id="base-class-stats" aria-labelledby="base-class-stats-title">',
  '<div class="eyebrow">Original base-game data · complete 10-class comparison</div>',
  '<h2 id="base-class-stats-title">Elden Ring starting class stats: all 10 original classes</h2>',
  '<p>Compare every starting level and all eight attributes directly, even with JavaScript off.'+
  ' Starting class affects the <strong>minimum level</strong> needed to reach a target spread;'+
  ' it does not decide your best weapon or playstyle. The source starting stats below come'+
  ' from the same class data used in the optimizer above. Choose <strong>Compare stats</strong>'+
  ' to try that class’s original stats as a target without creating a new search URL.</p>',
  '<div class="table-wrap seo-table-scroll" role="region" tabindex="0" aria-label="All ten original Elden Ring starting classes and stats">',
  '<table class="datatable seo-class-stats"><caption>Base-game origins, starting level and eight character attributes</caption>',
  '<thead><tr><th scope="col">Starting class</th><th scope="col">Level</th>'+
  ['VIG','MND','END','STR','DEX','INT','FAI','ARC'].map(x=>'<th scope="col">'+x+'</th>').join('')+
  '<th scope="col">Try target</th></tr></thead>',
  '<tbody>'+tableRows+'</tbody></table></div>',
  '<p class="note">Two further origins are optional and are <strong>not</strong> included'+
  ' in this base-game table: '+gated.map(c=>escape(c.name)+' (level '+c.level+')').join(' and ')+
  '. Turn on the separate extra-content checkbox above only if your edition includes them.'+
  ' This table is sourced community game data, not new client-captured Regulation 1.17.3 proof.</p>',
  '<p id="class-seo-target-feedback" class="note" role="status" aria-live="polite">'+
  'The table is readable without scripts; buttons are optional interactive shortcuts.</p>',
  '<p class="note">After finding your lowest-level origin, <a href="../build-planner/">'+
  'allocate its eight attributes in the Build Calculator</a> and '+
  '<a href="../level-rune-calculator/#rune-level-chart">calculate its rune costs</a>.'+
  ' Source details: <a target="_blank" rel="noopener noreferrer" '+
  'href="https://eldenring.wiki.gg/wiki/Origins">Eldenpedia Origins</a>.</p>',
  '</section>'
 ].join('\n');
}
/** Largest 0.1-unit weight strictly below a percentage boundary. */
export function safeWeightAtTenth(maxWeight,ratio){
 if(!Number.isFinite(maxWeight)||maxWeight<=0||!([0.3,0.7].includes(ratio)))
  throw new RangeError('Positive maximum load and a supported roll boundary required.');
 const threshold=maxWeight*ratio;
 return (Math.ceil(threshold*10-1e-10)-1)/10;
}
export function equipLoadExampleRows(){
 return EQUIP_MAX_EXAMPLES.map(max=>{
  const light=safeWeightAtTenth(max,.3),medium=safeWeightAtTenth(max,.7);
  if(loadTier(light,max).tier!=='Light'||loadTier(medium,max).tier!=='Medium'||
     loadTier(max*.3,max).tier==='Light'||loadTier(max*.7,max).tier==='Medium')
   throw new Error('Equip reference row failed exact class boundary for '+max);
  return Object.freeze({max,light,medium,heavyStarts:max*.7});
 });
}
export function renderEquipLoadTable(){
 const rows=equipLoadExampleRows().map(x=>
  '<tr><th scope="row">'+x.max.toFixed(1)+'</th>'+
  '<td>'+x.light.toFixed(1)+'</td><td>'+x.medium.toFixed(1)+'</td>'+
  '<td>'+x.heavyStarts.toFixed(1)+'</td>'+
  '<td><button class="btn alt seo-equip-try" type="button" data-equip-max="'+x.max+
   '" data-equip-weight="'+x.medium.toFixed(1)+
   '" aria-label="Try hypothetical medium roll weight '+x.medium.toFixed(1)+
   ' at max load '+x.max.toFixed(1)+'">Try example</button></td></tr>'
 ).join('\n');
 return [
 '<section class="panel info seo-intent-reference" id="equip-load-safe-weights" aria-labelledby="equip-safe-title">',
 '<div class="eyebrow">Example limits · computed with the existing load-tier rules</div>',
 '<h2 id="equip-safe-title">Elden Ring light roll and medium roll: safe weight chart</h2>',
 '<p>For each <strong>hypothetical maximum equip load</strong>, these are the highest',
 ' equipment weights in <strong>0.1 increments</strong> that stay below 30% (light) or',
 ' below 70% (medium). Exactly 30% becomes Medium; exactly 70% becomes Heavy.',
 ' Never round an exact threshold upward when planning a roll tier.</p>',
 '<div class="table-wrap seo-table-scroll" role="region" tabindex="0" aria-label="Elden Ring equip load safe weight chart">',
 '<table class="datatable seo-equip-table"><caption>Maximum load and strict safe equipped weights, at 0.1 precision</caption>',
 '<thead><tr><th scope="col">Max load</th><th scope="col">Light up to</th>',
 '<th scope="col">Medium up to</th><th scope="col">Heavy begins at</th>',
 '<th scope="col">Use in calculator</th></tr></thead>',
 '<tbody>'+rows+'</tbody></table></div>',
 '<p class="note">Example: max load 70 means a light weight of 20.9 or less,',
 ' medium 21.0 through 48.9, and heavy from 49.0. The precise safe upper value',
 ' depends on your own displayed in-game maximum. The buttons load',
 ' <strong>illustrative values only</strong>; they do not identify your real equipped gear,',
 ' apply talisman/Endurance bonuses or change a saved loadout.</p>',
 '<p class="note">Enter the max load actually displayed in the game to calculate your own',
 ' exact percentage. For character attribute plans, use the',
 ' <a href="../build-planner/">Elden Ring Build Calculator</a>; for equipment optimization',
 ' <a href="../armor-optimizer/">the experimental armor comparison</a> remains source-limited.',
 ' Reference: <a href="https://eldenring.wiki.gg/wiki/Equip_Load" target="_blank"',
 ' rel="noopener noreferrer">Eldenpedia Equip Load</a>.</p>',
 '<p id="equip-seo-feedback" class="note" role="status" aria-live="polite">',
 'These example buttons only change the two manual calculator inputs after a click.</p>',
 '</section>'
 ].join('\n');
}
export function injectClassEquipTables(html,route){
 if(typeof html!=='string')throw new TypeError('HTML source required.');
 const isClass=route==='class-optimizer';
 const isEquip=route==='equip-load-calculator';
 if(!isClass&&!isEquip)throw new RangeError('Only the two reviewed SEO tools are eligible.');
 const marker=isClass?CLASS_TABLE_MARKER:EQUIP_TABLE_MARKER;
 if(html.split(marker).length!==2)throw new Error('Expected exactly one reviewed chart insertion point: '+route);
 return html.replace(marker,isClass?renderStartingClassTable():renderEquipLoadTable());
}
