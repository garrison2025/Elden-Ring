/**
 * Search-visible milestone table generated directly from pinned source observations.
 * Each row displays independent one-axis Wretch snapshots; no invented game data.
 */
import {calculateObservedStats} from '../public/src/stat-observed-calculator.mjs';
export const STAT_MILESTONES=Object.freeze([10,20,30,40,50,60,80,99]);
const SOURCE_RUN='https://github.com/garrison2025/Elden-Ring/actions/runs/41281685407';
const OFFICIAL='https://www.bandainamcoent.com/news/elden-ring-introduction-part-2-advanced-stats';
function axis(index,n){
 const stats=Array(8).fill(10);stats[index]=n;
 const observation=calculateObservedStats(stats);
 if(observation.evidence!=='DIRECT_ONE_AXIS')throw Error('Milestone is not a directly sampled Wretch axis: '+index+'/'+n);
 return observation.vitals;
}
export function statMilestoneRows(){
 return STAT_MILESTONES.map(n=>Object.freeze({
  attribute:n,hp:axis(0,n).hp,fp:axis(1,n).fp,
  stamina:axis(2,n).stamina,maxEquipLoad:axis(2,n).maxEquipLoadDisplay
 }));
}
export function injectStatSourceMilestones(html){
 const marker='<!-- BUILD_STAT_SOURCE_MILESTONES -->';
 if(html.split(marker).length!==2)throw Error('Expected one Stat source milestone placeholder');
 const rows=statMilestoneRows();
 const body=rows.map(r=>'<tr data-observed-stat="'+r.attribute+'"><th scope="row">'+r.attribute+'</th>'+
  '<td>'+r.hp+'</td><td>'+r.fp+'</td><td>'+r.stamina+'</td><td>'+r.maxEquipLoad.toFixed(1)+'</td></tr>').join('');
 const v40=rows.find(x=>x.attribute===40),v60=rows.find(x=>x.attribute===60);
 if(v40.hp!==1450||v60.hp!==1900)throw Error('Pinned Vigor 40/60 observations unexpectedly changed');
 const section='<section class="panel info stat-source-milestones" id="stat-milestones" aria-labelledby="stat-milestones-title">'+
  '<div class="eyebrow">Exact reference observations · no JavaScript needed</div>'+
  '<h2 id="stat-milestones-title">Elden Ring Vigor, Mind and Endurance: HP, FP, stamina and equip load</h2>'+
  '<p>These columns are <strong>three independent Wretch single-attribute source readings</strong>: Vigor to HP, Mind to FP, Endurance to stamina and displayed maximum equip load. They do not describe one character with all three stats simultaneously at the row value. No interpolated data, buffs or current game-client claim.</p>'+
  '<div class="stat-reference" tabindex="0" aria-label="Scroll for stat milestones"><table class="stat-report">'+
  '<caption>Captured v1.17 no-gear single-axis Wretch snapshots; max load is displayed to one decimal.</caption>'+
  '<thead><tr><th scope="col">Stat points</th><th scope="col">HP at VIG</th><th scope="col">FP at MND</th>'+
  '<th scope="col">Stamina at END</th><th scope="col">Max equip load at END</th></tr></thead><tbody>'+body+'</tbody></table></div>'+
  '<h3>What changes from 40 to 60 Vigor?</h3>'+
  '<p>With this captured baseline, <strong>VIG 40 = '+v40.hp+' base HP</strong> and <strong>VIG 60 = '+v60.hp+
  ' base HP</strong>. That is <strong>+'+(v60.hp-v40.hp)+' HP across 20 points</strong>, based on the archived source values. It is a concrete comparison, not a universal build recommendation.</p>'+
  '<p><a href="'+OFFICIAL+'" target="_blank" rel="noopener noreferrer">Bandai Namco’s Vigor scaling explanation</a> describes the diminishing returns after 40; the <a href="'+SOURCE_RUN+'" target="_blank" rel="noopener noreferrer">original browser observation</a> supplies the archived input/output evidence used here.</p>'+
  '</section>';
 return html.replace(marker,section);
}
