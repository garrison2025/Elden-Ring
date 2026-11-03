/** Lightweight Class Optimizer entry. Game rules stay in shared core.mjs. */
import {STATS,CLASSES,parseSharedStats,commas} from './core.mjs';
import {compareClassRunePaths,CLASS_RUNE_PRESETS} from './class-rune-compare.mjs';
import {installResultMicrofeedback} from './ui-motion.mjs';
import {$,status,clearValues} from './tool-ui-common.mjs';
const fmt=commas;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function statInputs(root,values){root.innerHTML=STATS.map((name,i)=>`<label class="stat-field"><span>${name}</span><input data-stat="${i}" inputmode="numeric" type="number" min="1" max="99" step="1" value="${values[i]}"><small>${['VIG','MND','END','STR','DEX','INT','FAI','ARC'][i]}</small></label>`).join('')}
function values(root){return [...root.querySelectorAll('[data-stat]')].map(x=>x.value)}
function queryURL(relative,params){const u=new URL(relative,location.href);for(const [key,value] of Object.entries(params))u.searchParams.set(key,String(value));return u.toString()}
function initClass(){
 const grid=$('#target-grid');
 const params=new URLSearchParams(location.search);
 const shared=parseSharedStats(params.get('stats'));
 const toggle=$('#include-dlc'),sort=$('#class-sort');
 // The extra-content switch must be explicit; an unknown shared flag never
 // quietly grants access to optional starting classes.
 toggle.checked=params.get('tarnished')==='1';
 statInputs(grid,shared||[40,20,25,30,30,10,10,10]);
 const buildUrl=(row,target)=>{
  const spread=row.stats.map((v,i)=>Math.max(v,target[i]));
  const args={origin:row.className,stats:spread.join(',')};
  if(row.dlc)args.tarnished='1';
  return queryURL('../build-planner/',args);
 };
 const render=()=>{
  try{
   const target=values(grid).map(Number);
   const result=compareClassRunePaths(target,{
    allowExtra:toggle.checked,sortBy:sort.value
   });
   const chosen=result.rows[0];
   const isRuneGoal=sort.value==='runes';
   const rows=result.rows.map((row,i)=>{
    const link=esc(buildUrl(row,target));
    const name=esc(row.className);
    return '<tr><td>'+(i+1)+'</td><th scope="row">'+
     '<strong>'+name+'</strong> '+(row.dlc?'<span class="tag">Extra</span>':'')+
     '</th><td>'+row.startingLevel+'</td><td>'+row.level+'</td>'+
     '<td>+'+row.levelUps+'</td><td>'+fmt(row.runeTotal)+'</td>'+
     '<td>'+(row.extraFinalLevels===0?'Minimum':('+'+row.extraFinalLevels))+'</td>'+
     '<td><a class="class-plan-link" href="'+link+'" aria-label="Plan target stats with '+name+'">Plan ↗</a></td></tr>';
   });
   $('#class-results').innerHTML=rows.join('');
   $('#best-class').textContent=chosen.className+' · Lv '+chosen.level;
   $('#class-choice-caption').textContent=isRuneGoal?
    'Fewest level-up runes from a new character':'Lowest final character level';
   $('#class-choice-explanation').textContent=isRuneGoal?
    fmt(chosen.runeTotal)+' runes for '+chosen.levelUps+' level-ups from '+chosen.className+
    ' (starts at RL '+chosen.startingLevel+'). Lowest achievable final level across all enabled origins: RL '+
    result.lowestFinalLevel+'. These goals can select different starting classes.':
    'Reaches the specified minimum stats at RL '+chosen.level+'. Fewest fresh-start rune cost across enabled origins: '+
    fmt(result.lowestRuneTotal)+' runes ('+result.lowestRuneOrigin+'). The two winners need not match.';
   $('#edit-build-link').href=buildUrl(chosen,target);
   $('#edit-build-link').hidden=false;
   status('Source-class starting vectors and existing level-up rune formula only. No equipment or combat strength ranking.');
  }catch(error){
   clearValues(['#best-class','#class-choice-explanation']);
   $('#class-results').innerHTML='';
   $('#edit-build-link').hidden=true;
   status(error.message,true);
  }
 };
 grid.addEventListener('input',render);
 toggle.addEventListener('change',render);
 sort.addEventListener('change',render);
 const sourceTable=$('#base-class-stats');
 if(sourceTable)sourceTable.addEventListener('click',event=>{
  const target=event.target.closest('button[data-class-target]');
  if(!target||!sourceTable.contains(target))return;
  const cls=CLASSES.find(x=>!x.dlc&&x.name===target.dataset.classTarget);
  if(!cls)return;
  statInputs(grid,[...cls.stats]);render();
  $('#class-seo-target-feedback').textContent='Comparing the eight original stats of '+cls.name+
   ' as target. These are starting attributes, not a recommended best build.'+
   ' The starting-class filter and browser URL were not changed.';
  $('#best-class').scrollIntoView({behavior:'auto',block:'nearest'});
 });
 const exampleTable=$('#class-rune-examples');
 if(exampleTable)exampleTable.addEventListener('click',event=>{
  const trigger=event.target.closest('button[data-class-preset]');
  if(!trigger||!exampleTable.contains(trigger))return;
  const preset=CLASS_RUNE_PRESETS.find(x=>x.id===trigger.dataset.classPreset);
  if(!preset)return;
  // Static examples are computed with the ten original classes only.
  toggle.checked=false;
  sort.value='level';
  statInputs(grid,[...preset.stats]);render();
  $('#class-rune-example-feedback').textContent='Loaded the eight minimum attributes of '+
   preset.label+'. The example is hypothetical. Optional origins have been turned off.'+
   ' No local save, game character or URL was changed.';
  $('#best-class').scrollIntoView({behavior:'auto',block:'nearest'});
 });
 render();
}
if(document.body.dataset.page==='class'){
 initClass();
 installResultMicrofeedback();
}
