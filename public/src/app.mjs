import {STATS,CLASSES,classForName,validateStats,buildLevel,optimizeClasses,runeCostForLevel,runeRange,targetFromRunes,loadTier,commas,farmingRunsNeeded,parseSharedStats} from './core.mjs';
import {compareClassRunePaths,CLASS_RUNE_PRESETS} from './class-rune-compare.mjs';
import {installResultMicrofeedback} from './ui-motion.mjs';
import {installBuildInlineSummary} from './build-inline-summary.mjs';
import {verifiedV117BaseVitals} from './v117-base-vitals-direct.mjs';
import {observedV117WretchDefense} from './v117-wretch-derived-defense.mjs';
import {validateCommunityCatalog} from './community-weapons.mjs';
import {parseBuildWeaponId,parseContentFlag,buildWeaponOptions,inspectBuildWeapon} from './build-weapon-reference.mjs';
import {makeBuildSmithingUrl} from './build-smithing-handoff.mjs';
import {makeBuildToReferenceArUrl} from './build-to-reference-ar.mjs';
import {makeEquipCandidatesUrl} from './equipment-loadout.mjs';
import {planShortlistWielding} from './build-shortlist-feasibility.mjs';
import {compareBuildSnapshots,normalizeBuildComparisonSnapshot} from './build-compare.mjs';
import {getBuildExampleById} from './build-seo-examples.mjs';
import {planBuildTargetLevel,BUILD_TARGET_MILESTONES} from './build-target-level-budget.mjs';
import {BUILD_PORTABLE_KIND,MAX_BUILD_PORTABLE_JSON_BYTES,
 makePortableBuildJson,parsePortableBuildJson} from './build-portable-json.mjs';
import {BUILD_BUNDLE_KIND,BUILD_BUNDLE_SCOPE,MAX_BUILD_BUNDLE_JSON_BYTES,
 encodeCombinedBuildBundle,decodeCombinedBuildBundle} from './build-combined-bundle.mjs';
import {makeBuildAbShareUrl,validateSharedBuildAb} from './build-compare-share.mjs';
const $=s=>document.querySelector(s);const page=document.body.dataset.page;const fmt=commas;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const status=(text,bad=false)=>{const el=$('#feedback');if(el){el.textContent=text;el.className=bad?'feedback bad':'feedback';}};
function number(id){const s=$(id).value.trim();if(s==='')throw Error('Please fill out every number field.');const v=Number(s);if(!Number.isFinite(v))throw Error('Enter valid numbers.');return v}
function optionalNonNegative(id){const value=$(id).value.trim();if(value==='')return null;const n=Number(value);if(!Number.isSafeInteger(n)||n<0)throw new RangeError('Optional rune values must be non-negative whole numbers.');return n}
function clearValues(ids){for(const id of ids){const e=$(id);if(e)e.textContent='—'}}
function initRune(){
  const params=new URLSearchParams(location.search);const fromParam=params.get('from'),toParam=params.get('to');
  if(fromParam!==null&&/^\d{1,3}$/.test(fromParam))$('#from').value=fromParam;
  if(toParam!==null&&/^\d{1,3}$/.test(toParam))$('#to').value=toParam;
  function update(){try{
    const from=number('#from'),to=number('#to'),budget=optionalNonNegative('#budget'),perRun=optionalNonNegative('#runes-per-run');
    const spent=runeRange(from,to);
    $('#rune-total').textContent=fmt(spent);
    $('#next-cost').textContent=from===713?'MAX':fmt(runeCostForLevel(from));
    $('#rune-formula').textContent=`From Lv ${from} to Lv ${to} · ${to-from} level-ups`;
    if(budget===null){clearValues(['#reachable','#leftover']);}
    else{const result=targetFromRunes(from,budget);$('#reachable').textContent=result.level;$('#leftover').textContent=fmt(result.remaining)}
    if(perRun===null){$('#farm-runs').textContent='—'}
    else{$('#farm-runs').textContent=fmt(farmingRunsNeeded(from,to,budget??0,perRun));}
    status('Updated locally. Rune budget and farming yield are optional.');
  }catch(e){clearValues(['#rune-total','#next-cost','#reachable','#leftover','#farm-runs','#rune-formula']);status(e.message,true)}}
  ['#from','#to','#budget','#runes-per-run'].forEach(s=>$(s).addEventListener('input',update));
  // Static, readable chart rows have optional action buttons. They do not
  // create dozens of crawlable query-param URLs or persist user state.
  // The actual level cost is always calculated by the existing formula.
  const milestoneTable=$('#rune-level-chart');
  if(milestoneTable)milestoneTable.addEventListener('click',event=>{
    const action=event.target.closest('button[data-rune-target]');
    if(!action||!milestoneTable.contains(action))return;
    const target=Number(action.dataset.runeTarget);
    if(!Number.isInteger(target)||target<2||target>713)return;
    $('#from').value='1';
    $('#to').value=String(target);
    update();
    $('#rune-inputs').scrollIntoView({behavior:'auto',block:'start'});
    $('#from').focus({preventScroll:true});
  });
  update();
}
function classOptions(select,includeExtra=false){select.innerHTML=CLASSES.filter(c=>includeExtra||!c.dlc).map(c=>`<option value="${esc(c.name)}">${esc(c.name)}${c.dlc?' · extra content':''}</option>`).join('')}
function statInputs(root,values){root.innerHTML=STATS.map((name,i)=>`<label class="stat-field"><span>${name}</span><input data-stat="${i}" inputmode="numeric" type="number" min="1" max="99" step="1" value="${values[i]}"><small>${['VIG','MND','END','STR','DEX','INT','FAI','ARC'][i]}</small></label>`).join('')}
function values(root){return [...root.querySelectorAll('[data-stat]')].map(x=>x.value)}
function queryURL(relative,params){const u=new URL(relative,location.href);for(const [key,value] of Object.entries(params))u.searchParams.set(key,String(value));return u.toString()}
function initBuild(){
  const sel=$('#origin'),grid=$('#stat-grid'),extra=$('#build-tarnished-pack'),sote=$('#build-sote');
  const search=$('#build-weapon-search'),weaponSelect=$('#build-weapon'),weaponSummary=$('#build-weapon-summary');
  const weaponDetails=$('#build-weapon-detail-link'),weaponAr=$('#build-weapon-ar-link');
  let current=classForName('Samurai'),selectedWeaponId=null,weaponCatalog=null,weaponLoadError=null;
  let smithingIds=[];
  let pinnedBuild=null;
  const query=new URLSearchParams(location.search);
  let sharedProblem=null;
  try{extra.checked=parseContentFlag(query.get('tarnished'));sote.checked=parseContentFlag(query.get('sote'));}
  catch(e){extra.checked=false;sote.checked=false;sharedProblem='Invalid extra-content settings were ignored.';}
  classOptions(sel,extra.checked);sel.value=current.name;statInputs(grid,current.stats);
  const read=()=>validateStats(values(grid),current);
  const shortlistList=$('#build-smithing-list');
  function renderSmithingShortlist(message=''){
    const canAdd=Boolean(weaponCatalog&&selectedWeaponId&&
      !smithingIds.includes(selectedWeaponId)&&smithingIds.length<8);
    $('#build-smithing-add').disabled=!canAdd;
    $('#build-smithing-clear').disabled=smithingIds.length===0;
    shortlistList.replaceChildren();
    for(const id of smithingIds){
      const weapon=weaponCatalog?.weapons.find(w=>w.id===id);
      if(!weapon)continue;
      const li=document.createElement('li'),name=document.createElement('span');
      name.textContent=weapon.name+' · '+weapon.category+
        (weapon.expansion==='Shadow of the Erdtree'?' · SOTE':'');
      const remove=document.createElement('button');
      remove.type='button';remove.className='btn alt';
      remove.textContent='Remove';
      remove.setAttribute('aria-label','Remove '+weapon.name+' from smithing shortlist');
      remove.addEventListener('click',()=>{
        smithingIds=smithingIds.filter(value=>value!==id);
        renderSmithingShortlist();
      });
      li.append(name,remove);shortlistList.append(li);
    }
    const link=$('#build-smithing-open');
    const equipLink=$('#build-equipment-open');
    link.hidden=smithingIds.length===0;
    equipLink.hidden=smithingIds.length===0;
    if(smithingIds.length){
      link.href=makeBuildSmithingUrl(smithingIds,location.href);
      equipLink.href=makeEquipCandidatesUrl(smithingIds,location.href);
    }
    $('#build-smithing-feedback').textContent=message||
      (smithingIds.length?smithingIds.length+' of 8 weapons selected. Confirm every smithing track and +level after opening the planner.':
        'No weapons added. Choose a weapon above, then add it.');
    renderWieldPlan();
  }
  const wieldPlan=()=>planShortlistWielding(smithingIds,weaponCatalog?.weapons,read(),current,{
    allowSote:sote.checked
  });
  function renderWieldPlan(){
    const root=$('#build-wield-plan'),rows=$('#build-wield-rows');
    root.hidden=smithingIds.length===0;rows.replaceChildren();
    const oneButton=$('#build-wield-apply-one'),twoButton=$('#build-wield-apply-two');
    oneButton.disabled=true;twoButton.disabled=true;
    if(!smithingIds.length)return;
    try{
      const plan=wieldPlan();
      const status=grip=>{
        if(grip===null)return 'Unknown or DISPUTED requirements';
        if(grip.canWield)return 'Meets requirements';
        return '+'+grip.totalMissing+' points · '+
          grip.missing.map(x=>x.stat+' +'+x.points).join(', ');
      };
      for(const item of plan.rows){
        const row=document.createElement('tr');
        const heading=document.createElement('th');heading.scope='row';
        heading.textContent=item.name+' · '+item.category+
          (item.requirementsDisputed?' · SOURCE CONFLICT':'');
        row.append(heading);
        for(const value of [
          status(item.oneHand),
          status(item.twoHand)+(item.requirementsKnown&&!item.standardTwoHandBonus?
            ' (no 2H STR bonus assumed)':''),
          item.weight===null?'Unknown':String(item.weight)
        ]){
          const cell=document.createElement('td');cell.textContent=value;row.append(cell);
        }
        rows.append(row);
      }
      const summary=target=>{
        const upgrades=target.shortfalls.map(x=>x.stat+' +'+x.points).join(', ');
        return target.additionalLevels+' added level(s) · '+
          fmt(target.additionalRunes)+' incremental runes · '+
          (upgrades||'Already meets the known requirements.');
      };
      $('#build-wield-one-summary').textContent=summary(plan.oneHand);
      $('#build-wield-two-summary').textContent=summary(plan.twoHand);
      oneButton.disabled=!plan.allSafeToApply;
      twoButton.disabled=!plan.allSafeToApply;
      $('#build-wield-note').textContent=plan.allSafeToApply?
        'All '+plan.weaponCount+' candidates have documented, non-conflicting requirement values. '+
        'The stat targets are cumulative requirements for individually wielding each candidate, NOT simultaneous equipment load.':
        'Some weapon requirements are missing or source-disputed. Showing supported details, but automatic stat targets are disabled to avoid false precision.';
    }catch(error){
      $('#build-wield-one-summary').textContent='Unavailable';
      $('#build-wield-two-summary').textContent='Unavailable';
      $('#build-wield-note').textContent='Correct the current Build or shortlist: '+error.message;
    }
  }
  function applyWieldStats(grip){
    try{
      const plan=wieldPlan();
      if(!plan.allSafeToApply)throw new RangeError('Unknown or disputed requirements prevent automatic stat allocation.');
      const target=plan[grip];
      for(const [index,field] of [...grid.querySelectorAll('[data-stat]')].entries())
        field.value=String(target.targetStats[index]);
      render();
      $('#build-wield-note').textContent='Applied the minimum known '+(grip==='oneHand'?'one-hand':'eligible two-hand')+
        ' attributes for separately wielding all shortlisted candidates. Confirm every weapon in game.';
    }catch(error){$('#build-wield-note').textContent='Could not apply stat target: '+error.message;}
  }
  $('#build-wield-apply-one').addEventListener('click',()=>applyWieldStats('oneHand'));
  $('#build-wield-apply-two').addEventListener('click',()=>applyWieldStats('twoHand'));
  $('#build-smithing-add').addEventListener('click',()=>{
    if(!weaponCatalog||!selectedWeaponId)return;
    if(smithingIds.includes(selectedWeaponId)||smithingIds.length>=8)return;
    try{
      inspectBuildWeapon(weaponCatalog.weapons,selectedWeaponId,read(),{allowSote:sote.checked});
      smithingIds=[...smithingIds,selectedWeaponId];
      renderSmithingShortlist();
    }catch(error){renderSmithingShortlist('Cannot add weapon: '+error.message);}
  });
  $('#build-smithing-clear').addEventListener('click',()=>{
    smithingIds=[];renderSmithingShortlist();
  });
  function refreshWeaponChoices(){
    if(!weaponCatalog)return;
    const matches=buildWeaponOptions(weaponCatalog.weapons,search.value,selectedWeaponId,35,sote.checked);
    weaponSelect.replaceChildren();
    const none=document.createElement('option');none.value='';none.textContent='No weapon selected';weaponSelect.append(none);
    for(const w of matches.options){
      const opt=document.createElement('option');opt.value=w.id;
      opt.textContent=w.name+' · '+w.category+(w.expansion==='Shadow of the Erdtree'?' · SOTE':'');
      weaponSelect.append(opt);
    }
    weaponSelect.value=selectedWeaponId||'';
    if(weaponSelect.selectedIndex<0)weaponSelect.value='';
    const count=document.createElement('span');
    count.className='sr-only';count.textContent=matches.matching+' search matches.';
    if(matches.matching===0&&!selectedWeaponId)weaponSummary.textContent='No matches for this search. Try another name.';
  }
  function renderWeapon(stats){
    weaponDetails.hidden=true;weaponAr.hidden=true;
    if(weaponLoadError){weaponSummary.textContent='Weapon references unavailable: '+weaponLoadError;return;}
    if(!weaponCatalog){weaponSummary.textContent='Loading local weapon references…';return;}
    if(!selectedWeaponId){
      if(requestedWeapon)weaponSummary.textContent=
        'A linked Shadow of the Erdtree weapon is waiting. Tick the SOTE reference checkbox to activate it.';
      else if(!search.value.trim())weaponSummary.textContent='No weapon selected. Search the catalogue to add one.';
      return;
    }
    try{
      const model=inspectBuildWeapon(weaponCatalog.weapons,selectedWeaponId,stats,{allowSote:sote.checked});
      const one=model.requirementsDisputed?'one-hand requirements DISPUTED':
        model.oneHanded===null?'requirements unknown':
        model.oneHanded?'one-hand requirements met':'one-hand requirements NOT met';
      const two=model.requirementsDisputed?'two-hand requirements DISPUTED':
        model.twoHanded===null?'two-hand requirements unknown':
        model.twoHanded?'two-hand requirements met':'two-hand requirements NOT met';
      weaponSummary.textContent=model.name+' · '+model.category+' · '+one+' · '+two+' · weapon weight '+
        (model.weight===null?'unknown':model.weight)+' (NOT total load). '+model.note;
      weaponDetails.href=queryURL('../weapon-database/',{weapon:selectedWeaponId,stats:stats.join(',')});
      weaponDetails.hidden=false;
      try{
       weaponAr.href=makeBuildToReferenceArUrl(model,stats);
       weaponAr.hidden=false;
      }catch{
       // Keep a working requirement preview even if this name cannot safely
       // round-trip into the independent v1.17 source search.
       weaponAr.hidden=true;
      }
    }catch(e){weaponSummary.textContent='Weapon reference unavailable: '+e.message;}
  }
  const getComparisonSnapshot=stats=>normalizeBuildComparisonSnapshot({
    origin:current.name,stats,weaponId:selectedWeaponId,
    ownsTarnishedPack:extra.checked,ownsSote:sote.checked
  });
  function renderBuildComparison(stats){
    const visible=$('#build-ab-results'),clear=$('#build-ab-clear');
    clear.disabled=pinnedBuild===null;
    $('#build-ab-share').disabled=true;
    $('#build-ab-share-field').hidden=true;
    $('#build-ab-share-url').value='';
    if(!pinnedBuild){
      visible.hidden=true;
      $('#build-ab-status').textContent='Pin a Build as A to compare it against future edits.';
      return;
    }
    try{
      const model=compareBuildSnapshots(pinnedBuild,getComparisonSnapshot(stats),{
        weapons:weaponCatalog?.weapons??null
      });
      visible.hidden=false;
      $('#build-ab-share').disabled=false;
      const showSigned=n=>(n>0?'+':'')+fmt(n);
      const weaponDescription=entry=>{
        if(!entry)return 'No weapon selected.';
        const one=entry.requirementsDisputed?'source requirements DISPUTED':
          entry.oneHanded===null?'requirements unavailable':
          entry.oneHanded?'1H requirements met':
          '1H '+entry.missingOneHanded+' attribute point(s) short';
        return entry.name+' · '+one+' · single-weapon weight '+
          (entry.weight===null?'unknown':entry.weight)+
          ' · source: '+entry.sourceTier+
          (entry.attackDisputed?' · +0 attack DISPUTED':'')+' · not AR';
      };
      const summarize=entry=>
       'Level '+entry.level+' · '+fmt(entry.levelUpPoints)+' points above origin · '+
       fmt(entry.runeBudget)+' runes from own starting class';
      $('#build-ab-origin-a').textContent=model.baseline.origin;
      $('#build-ab-origin-b').textContent=model.current.origin;
      $('#build-ab-summary-a').textContent=summarize(model.baseline);
      $('#build-ab-summary-b').textContent=summarize(model.current);
      $('#build-ab-weapon-a').textContent='A: '+weaponDescription(model.baseline.weapon);
      $('#build-ab-weapon-b').textContent='B: '+weaponDescription(model.current.weapon);
      const rows=$('#build-ab-rows');rows.replaceChildren();
      const entries=[
        {label:'Character level',baseline:model.baseline.level,current:model.current.level,delta:model.levelDelta},
        {label:'Points above starting class',baseline:model.baseline.levelUpPoints,
          current:model.current.levelUpPoints,delta:model.allocatedDelta},
        {label:'Rune cost from own origin',baseline:model.baseline.runeBudget,
          current:model.current.runeBudget,delta:model.runeBudgetDelta},
        ...model.statRows
      ];
      for(const entry of entries){
        const row=document.createElement('tr');
        const th=document.createElement('th');th.scope='row';th.textContent=entry.label;
        row.append(th);
        for(const value of [fmt(entry.baseline),fmt(entry.current),showSigned(entry.delta)]){
          const td=document.createElement('td');td.textContent=value;row.append(td);
        }
        if(entry.delta!==0)row.classList.add('build-ab-changed');
        rows.append(row);
      }
      $('#build-ab-status').textContent=model.changedStats+' of 8 attributes differ. '+
       (model.sameOrigin?'Same starting class.':'Different starting classes: rune budgets are calculated separately.')+
       ' A is temporary and remains pinned until you replace or clear it.';
    }catch(error){
      visible.hidden=true;
      $('#build-ab-status').textContent='Comparison unavailable: '+error.message;
    }
  }
  function renderTargetBudget(){
    const area=$('#build-target-summary'),link=$('#build-target-rune-link');
    const feedback=$('#build-target-feedback');
    const fields=['#build-target-available','#build-target-allocated',
      '#build-target-difference','#build-target-runes'];
    area.hidden=true;link.hidden=true;clearValues(fields);
    try{
      const targetText=$('#build-target-level').value.trim();
      if(!/^\d{1,3}$/.test(targetText))
        throw new RangeError('Enter a whole target character level from 1 to 713.');
      const result=planBuildTargetLevel(current,read(),Number(targetText));
      area.hidden=false;
      $('#build-target-allocated').textContent=fmt(result.allocatedPoints);
      if(result.status==='TARGET_BELOW_CLASS_START'){
        $('#build-target-available').textContent='Not available';
        $('#build-target-difference').textContent='Below class start';
        $('#build-target-runes').textContent='—';
      }else{
        $('#build-target-available').textContent=fmt(result.availableAtTarget);
        $('#build-target-difference').textContent=result.status==='OVER_TARGET'?
          'Over by '+fmt(result.pointsOverTarget):
          result.status==='AT_TARGET'?'Exactly at target':'+'+fmt(result.remainingPoints)+' remaining';
        $('#build-target-runes').textContent=result.additionalRunes===null?
          'Not a level-up calculation':fmt(result.additionalRunes);
        if(result.linkable){
          link.href=queryURL('../level-rune-calculator/',{
            from:result.currentLevel,to:result.targetLevel
          });
          link.hidden=false;
        }
      }
      feedback.textContent=result.note;
    }catch(error){
      feedback.textContent='Target budget unavailable: '+error.message+
        ' Correct the target and all eight attributes to continue.';
    }
  }
  for(const target of BUILD_TARGET_MILESTONES){
    $('#build-target-'+target).addEventListener('click',()=>{
      $('#build-target-level').value=String(target);
      renderTargetBudget();
    });
  }
  $('#build-target-level').addEventListener('input',renderTargetBudget);
  function render(){try{
    const v=read(),level=buildLevel(current,v);
    $('#build-level').textContent=level;$('#spent-points').textContent=level-current.level;
    $('#build-runecost').textContent=fmt(runeRange(current.level,level));
    renderTargetBudget();
    $('#build-summary').textContent=current.name+' · Lv '+level+' · '+v.join(' / ');
    const base=verifiedV117BaseVitals(v,{origin:current.name});
    const values={'#base-hp':base.hp,'#base-fp':base.fp,
      '#base-stamina':base.stamina,'#base-equip-load':base.maxEquipLoadDisplay};
    for(const [selector,value] of Object.entries(values))
      $(selector).textContent=value===null?'Unverified':fmt(value);
    $('#base-vitals-note').textContent=base.note;
    const def=observedV117WretchDefense(v,{origin:current.name});
    const defenseCells=['physical','magic','fire','lightning','holy',
      'immunity','robustness','focus','vitality','discovery'];
    for(let i=0;i<defenseCells.length;i++)
      $('#build-def-'+defenseCells[i]).textContent=
        def.values===null?'Unverified':fmt(def.values[i]);
    $('#build-def-tier').textContent=def.status==='direct-site-same-input'?
      'Direct same-input public v1.17':
      def.status==='estimated-not-site-certified'?
      'REFERENCE-DERIVED ESTIMATE · not exact-site certified':'Not independently verified';
    $('#build-def-note').textContent=def.note;
    $('#class-compare-link').href=queryURL('../class-optimizer/',{stats:v.join(',')});
    $('#rune-plan-link').href=queryURL('../level-rune-calculator/',{from:current.level,to:level});
    $('#respec-link').href=queryURL('../respec-planner/',{origin:current.name,stats:v.join(',')});
    $('#weapon-req-link').href=queryURL('../weapon-requirements/',{stats:v.join(',')});
    $('#weapon-catalog-link').href=queryURL('../weapon-database/',{
      origin:current.name,stats:v.join(','),
      ...(extra.checked?{tarnished:'1'}:{}),...(sote.checked?{sote:'1'}:{}),
      ...(selectedWeaponId?{weapon:selectedWeaponId}:{})
    });
    for(const id of ['#class-compare-link','#rune-plan-link','#respec-link','#weapon-req-link','#weapon-catalog-link'])$(id).hidden=false;
    renderWeapon(v);
    renderSmithingShortlist();
    renderBuildComparison(v);
    status(sharedProblem||'Plan valid. Attribute level is calculated locally; selected weapons are community references only.');
  }catch(e){
    clearValues(['#build-level','#spent-points','#build-runecost','#build-summary']);
    renderTargetBudget(); // Fail-closed: no stale point totals or rune links when stats are invalid.
    for(const id of ['#base-hp','#base-fp','#base-stamina','#base-equip-load'])
      $(id).textContent='Unverified';
    $('#base-vitals-note').textContent='Correct the eight character attributes; no previous derived vitals are carried forward.';
    for(const name of ['physical','magic','fire','lightning','holy','immunity',
      'robustness','focus','vitality','discovery'])$('#build-def-'+name).textContent='Unverified';
    $('#build-def-tier').textContent='Not verified';
    $('#build-def-note').textContent='Correct all eight attributes first; no previous defensive output carried forward.';
    for(const id of ['#class-compare-link','#rune-plan-link','#respec-link','#weapon-req-link','#weapon-catalog-link'])$(id).hidden=true;
    weaponDetails.hidden=true;weaponAr.hidden=true;weaponSummary.textContent='Correct the eight character attributes before checking weapon requirements.';
    renderSmithingShortlist();
    if(pinnedBuild){
      $('#build-ab-results').hidden=true;
      $('#build-ab-status').textContent='Correct the current Build inputs to compare with pinned A: '+e.message;
    }
    status(e.message,true);
  }}
  $('#build-ab-pin').addEventListener('click',()=>{
    try{
      const next=getComparisonSnapshot(read());
      if(next.weaponId!==null){
        if(!weaponCatalog)throw new RangeError('Wait for the weapon reference catalog to load.');
        inspectBuildWeapon(weaponCatalog.weapons,next.weaponId,next.stats,{
          allowSote:next.ownsSote
        });
      }
      pinnedBuild=next;
      render();
      $('#build-ab-status').textContent='Build A pinned. Edit class, attributes or weapon above to compare B. '+
       'The baseline is temporary, not shared or saved.';
    }catch(error){
      $('#build-ab-status').textContent='Cannot pin Build A: '+error.message;
    }
  });
  $('#build-ab-clear').addEventListener('click',()=>{
    pinnedBuild=null;renderBuildComparison(null);
  });
  $('#build-ab-share').addEventListener('click',async()=>{
    try{
      if(!pinnedBuild)throw new RangeError('Pin Build A before sharing a comparison.');
      const currentB=getComparisonSnapshot(read());
      // Require both optional source weapons to exist in our actual local catalog.
      compareBuildSnapshots(pinnedBuild,currentB,{weapons:weaponCatalog?.weapons??null});
      const url=makeBuildAbShareUrl(pinnedBuild,currentB,location.href);
      const input=$('#build-ab-share-url');
      input.value=url;
      $('#build-ab-share-field').hidden=false;
      try{
        if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable');
        await navigator.clipboard.writeText(url);
        $('#build-ab-status').textContent='Two-Build comparison link copied. Both states will be revalidated when opened.';
      }catch{
        input.focus();input.select();
        $('#build-ab-status').textContent='Clipboard unavailable. Copy the selected two-Build URL manually.';
      }
    }catch(error){
      $('#build-ab-share-field').hidden=true;
      $('#build-ab-status').textContent='Cannot share comparison: '+error.message;
    }
  });
  sel.addEventListener('change',()=>{current=classForName(sel.value);statInputs(grid,current.stats);render()});
  extra.addEventListener('change',()=>{
    if(!extra.checked&&current.dlc){current=classForName('Samurai');statInputs(grid,current.stats);}
    classOptions(sel,extra.checked);sel.value=current.name;render();
  });
  sote.addEventListener('change',()=>{
    if(!sote.checked&&weaponCatalog){
      smithingIds=smithingIds.filter(id=>weaponCatalog.weapons.find(w=>w.id===id)?.expansion!=='Shadow of the Erdtree');
      renderSmithingShortlist('Shadow of the Erdtree weapon shortlist entries removed because DLC references are disabled.');
    }
    if(!sote.checked&&selectedWeaponId&&weaponCatalog?.weapons.find(w=>w.id===selectedWeaponId)?.expansion==='Shadow of the Erdtree'){
      requestedWeapon=selectedWeaponId;selectedWeaponId=null;
    }
    if(sote.checked&&requestedWeapon&&weaponCatalog){
      try{inspectBuildWeapon(weaponCatalog.weapons,requestedWeapon,read(),{allowSote:true});
        selectedWeaponId=requestedWeapon;requestedWeapon=null;sharedProblem=null;}
      catch(e){sharedProblem='Cannot restore weapon: '+e.message;requestedWeapon=null;}
    }
    refreshWeaponChoices();render();
  });
  grid.addEventListener('input',render);
  // The three crawlable examples load the same validated public class/stat
  // vectors as the static HTML. No navigation/query-parameter URL, fabricated
  // status/AR value, automatic save or extra-content unlock is involved.
  const sampleBox=$('#build-quick-examples');
  if(sampleBox)sampleBox.addEventListener('click',event=>{
    const button=event.target.closest('button[data-build-example]');
    if(!button||!sampleBox.contains(button))return;
    const sample=getBuildExampleById(button.dataset.buildExample);
    if(!sample)return;
    try{
      const cls=CLASSES.find(c=>c.name===sample.origin&&!c.dlc);
      if(!cls)throw Error('This original starting class is not available.');
      const safe=validateStats([...sample.stats],cls);
      if(buildLevel(cls,safe)!==sample.level)throw Error('Example level check failed.');
      current=cls;
      classOptions(sel,extra.checked);
      sel.value=cls.name;
      statInputs(grid,safe);
      // Clear the optional selected weapon so the sample does not imply that
      // any specific equipment/AR is equipped or weapon requirements are met.
      selectedWeaponId=null;requestedWeapon=null;
      search.value='';
      refreshWeaponChoices();
      render();
      $('#build-example-feedback').textContent='Loaded '+sample.origin+
       ' level '+sample.level+' as editable attributes. Optional selected weapon cleared.'+
       ' This is an illustrative stat allocation, not a combat build recommendation.'+
       ' Locally saved builds and pinned A/B comparisons are unchanged.';
      $('#build-level').scrollIntoView({behavior:'auto',block:'nearest'});
    }catch(error){
      $('#build-example-feedback').textContent='Example could not be loaded: '+error.message;
    }
  });
  $('#reset-build').addEventListener('click',()=>{statInputs(grid,current.stats);render()});
  search.addEventListener('input',()=>{refreshWeaponChoices();render()});
  weaponSelect.addEventListener('change',()=>{selectedWeaponId=weaponSelect.value||null;requestedWeapon=null;sharedProblem=null;render()});
  // Explicit file transfer, not localStorage and not a game save.
  // Reuse the existing schema-gated class, stat and source weapon validation.
  const portableFeedback=$('#build-portable-feedback');
  const portablePicker=$('#build-import-json');
  const portableMessage=(message,bad=false)=>{
    portableFeedback.textContent=message;
    portableFeedback.dataset.state=bad?'error':'unreviewed';
  };
  $('#build-export-json').addEventListener('click',()=>{
    try{
      const stats=read();
      const targetText=$('#build-target-level').value.trim();
      if(!/^\d{1,3}$/.test(targetText))
        throw new RangeError('Enter a valid whole target RL before exporting.');
      const json=makePortableBuildJson({
        schemaVersion:1,kind:BUILD_PORTABLE_KIND,
        scope:'CLASS_STATS_OPTIONAL_WEAPON_TARGET_ONLY',
        origin:current.name,stats,weaponId:selectedWeaponId,
        ownsTarnishedPack:extra.checked,ownsSote:sote.checked,
        targetLevel:Number(targetText)
      },weaponCatalog?.weapons??null);
      const objectUrl=URL.createObjectURL(new Blob([json],{type:'application/json'}));
      try{
        const a=document.createElement('a');
        a.href=objectUrl;
        a.download='elden-ring-character-'+current.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+
          '-rl'+buildLevel(current,stats)+'.json';
        document.body.append(a);a.click();a.remove();
        portableMessage('Character JSON download requested. This file contains only class, eight stats, one optional weapon source ID, content flags and target level; no full equipment or game save.');
      }finally{setTimeout(()=>URL.revokeObjectURL(objectUrl),1200);}
    }catch(error){portableMessage('Cannot export character JSON: '+error.message,true);}
  });
  let portableBusy=false;
  const portableClear=()=>{
    portablePicker.value='';
    portableMessage('File selection cleared. Current Build editor and locally saved Build are unchanged.');
  };
  $('#build-import-clear').addEventListener('click',()=>{
    if(portableBusy)return;
    portableClear();
  });
  portablePicker.addEventListener('change',()=>{
    const file=portablePicker.files?.[0];
    portableMessage(file?
      'Selected '+file.name+'. Click Validate and load chosen Build. No character fields have changed yet.':
      'No import file selected. Current character remains unchanged.');
  });
  $('#build-import-apply').addEventListener('click',async()=>{
    if(portableBusy)return;
    portableBusy=true;
    $('#build-import-apply').disabled=true;
    try{
      const file=portablePicker.files?.[0];
      if(!file||!file.name.toLowerCase().endsWith('.json')||
        !Number.isSafeInteger(file.size)||file.size<12||
        file.size>MAX_BUILD_PORTABLE_JSON_BYTES)
        throw new RangeError('Choose a portable .json character file under 8 KiB.');
      const text=await file.text();
      // All parsing, DLC gates, source ID checks and level boundaries
      // must succeed BEFORE writing even one field of the active editor.
      const record=parsePortableBuildJson(text,weaponCatalog?.weapons??null);
      const cls=CLASSES.find(c=>c.name===record.origin);
      if(!cls)throw new RangeError('Unknown imported starting class.');
      extra.checked=record.ownsTarnishedPack;
      sote.checked=record.ownsSote;
      current=cls;
      selectedWeaponId=record.weaponId;
      requestedWeapon=null;
      sharedProblem=null;
      smithingIds=[]; // not included in this portable-character scope
      pinnedBuild=null; // must not silently pair old build A with imported B
      classOptions(sel,extra.checked);
      sel.value=cls.name;
      statInputs(grid,record.stats);
      $('#build-target-level').value=String(record.targetLevel);
      search.value='';
      refreshWeaponChoices();
      render();
      portableMessage('Loaded '+cls.name+' · RL '+buildLevel(cls,record.stats)+
        ', target RL '+record.targetLevel+'. Optional weapon and content settings validated. Smithing shortlist and pinned A/B were cleared; the saved local Build was NOT overwritten. Equipment and game saves were not imported.');
    }catch(error){
      portableMessage('Import rejected; current character was NOT changed: '+error.message,true);
    }finally{
      portableBusy=false;
      $('#build-import-apply').disabled=false;
    }
  });
  // Existing equipment panel is a second local module. This synchronous
  // same-page message exposes a narrow, explicit adapter, never global state
  // or a server. All combined fields are validated before either UI changes.
  const combinedFile=$('#build-combined-file');
  const combinedStatus=$('#build-combined-status');
  const combinedMessage=(message,error=false)=>{
    combinedStatus.textContent=message;
    combinedStatus.dataset.state=error?'error':'draft';
  };
  const equipmentDraftBridge=()=>{
    let api=null;
    document.dispatchEvent(new CustomEvent('buildlab:equipment-draft-bridge-request',{
      detail:{accept:adapter=>{api=adapter;}}
    }));
    if(!api)throw new RangeError('Equipment module is unavailable. Open or reload Build Planner.');
    return api;
  };
  const currentPortableCharacter=()=>{
    const target=$('#build-target-level').value.trim();
    if(!/^\d{1,3}$/.test(target))
      throw new RangeError('Enter a valid whole target RL (1–713).');
    return {
      schemaVersion:1,kind:BUILD_PORTABLE_KIND,
      scope:'CLASS_STATS_OPTIONAL_WEAPON_TARGET_ONLY',
      origin:current.name,stats:read(),weaponId:selectedWeaponId,
      ownsTarnishedPack:extra.checked,ownsSote:sote.checked,
      targetLevel:Number(target)
    };
  };
  $('#build-combined-export').addEventListener('click',()=>{
    try{
      const bridge=equipmentDraftBridge();
      if(!bridge.isReady())
        throw new RangeError('Open the equipment planner further down this page and configure your actual slots before exporting both parts.');
      const json=encodeCombinedBuildBundle({
        schemaVersion:1,kind:BUILD_BUNDLE_KIND,scope:BUILD_BUNDLE_SCOPE,
        character:currentPortableCharacter(),equipment:bridge.read()
      },weaponCatalog?.weapons??null);
      const url=URL.createObjectURL(new Blob([json],{type:'application/json'}));
      try{
        const a=document.createElement('a');
        a.href=url;
        a.download='elden-ring-character-and-equipment.json';
        document.body.append(a);a.click();a.remove();
        combinedMessage('Combined character + equipment draft JSON download requested. Both existing modules were validated and included. No complete game save or activation settings are implied.');
      }finally{setTimeout(()=>URL.revokeObjectURL(url),1200);}
    }catch(error){combinedMessage('Cannot export combined Build: '+error.message,true);}
  });
  combinedFile.addEventListener('change',()=>{
    const f=combinedFile.files?.[0];
    combinedMessage(f?'Selected '+f.name+'. Both character and equipment stay unchanged until you click Validate and load BOTH parts.':
      'Selection cleared. Neither current character nor equipment was modified.');
  });
  let combinedBusy=false;
  $('#build-combined-clear').addEventListener('click',()=>{
    if(combinedBusy)return;
    combinedFile.value='';
    combinedMessage('Selection cleared. Both character and equipment remain unchanged.');
  });
  $('#build-combined-apply').addEventListener('click',async()=>{
    if(combinedBusy)return;
    combinedBusy=true;
    $('#build-combined-apply').disabled=true;
    try{
      const file=combinedFile.files?.[0];
      if(!file||!file.name.toLowerCase().endsWith('.json')||
        !Number.isSafeInteger(file.size)||file.size<12||
        file.size>MAX_BUILD_BUNDLE_JSON_BYTES)
        throw new RangeError('Choose a combined Build .json file no larger than 20 KiB.');
      // Strict v1 schema, whole class, numeric stats, every equipment slot,
      // selected weapon ID and independent DLC gates validated as one unit.
      const record=decodeCombinedBuildBundle(
        await file.text(),weaponCatalog?.weapons??null);
      const bridge=equipmentDraftBridge();
      await bridge.ensureReady();
      bridge.preflight(record.equipment,{
        allowSote:record.character.ownsSote,
        allowTarnishedPack:record.character.ownsTarnishedPack
      });
      const cls=CLASSES.find(x=>x.name===record.character.origin);
      if(!cls)throw new RangeError('Unknown starting class.');
      // Preserve a rollback snapshot even when current stat fields are
      // temporarily invalid. No localStorage save or URL replacement occurs.
      const before={
        current,selectedWeaponId,requestedWeapon,sharedProblem,
        extra:extra.checked,sote:sote.checked,target:$('#build-target-level').value,
        statText:[...grid.querySelectorAll('[data-stat]')].map(x=>x.value),
        search:search.value,shortlist:[...smithingIds],
        pinnedBuild,gear:bridge.read()
      };
      try{
        extra.checked=record.character.ownsTarnishedPack;
        sote.checked=record.character.ownsSote;
        current=cls;
        selectedWeaponId=record.character.weaponId;
        requestedWeapon=null;
        sharedProblem=null;
        smithingIds=[];
        pinnedBuild=null;
        classOptions(sel,extra.checked);sel.value=cls.name;
        statInputs(grid,record.character.stats);
        $('#build-target-level').value=String(record.character.targetLevel);
        search.value='';
        refreshWeaponChoices();
        bridge.apply(record.equipment);
        render();
      }catch(error){
        // Roll back both local editors if a DOM/render failure interrupts
        // applying the already-validated draft.
        extra.checked=before.extra;
        sote.checked=before.sote;
        current=before.current;
        selectedWeaponId=before.selectedWeaponId;
        requestedWeapon=before.requestedWeapon;
        sharedProblem=before.sharedProblem;
        smithingIds=before.shortlist;
        pinnedBuild=before.pinnedBuild;
        classOptions(sel,extra.checked);sel.value=current.name;
        statInputs(grid,current.stats);
        for(const [i,x] of [...grid.querySelectorAll('[data-stat]')].entries())
          x.value=before.statText[i];
        $('#build-target-level').value=before.target;
        search.value=before.search;
        refreshWeaponChoices();
        bridge.apply(before.gear);
        render();
        throw error;
      }
      combinedMessage('Combined character and equipment loaded: '+cls.name+
        ' · RL '+buildLevel(cls,record.character.stats)+
        ' · target '+record.character.targetLevel+
        '. All six weapon slots, four armor pieces and other entered items were restored. Unavailable armor source references may still produce UNKNOWN weights. Temporary Smithing/A-B states cleared; previously saved character and equipment drafts untouched.');
    }catch(error){
      combinedMessage('Combined Build rejected; neither part was replaced: '+error.message,true);
    }finally{
      combinedBusy=false;$('#build-combined-apply').disabled=false;
    }
  });

  const savedKey='buildlab:local-build:v1';
  $('#save-build').addEventListener('click',()=>{try{
    const stats=read();
    if(selectedWeaponId){if(!weaponCatalog)throw Error('Wait for weapon references to load.');
      inspectBuildWeapon(weaponCatalog.weapons,selectedWeaponId,stats,{allowSote:sote.checked});}
    localStorage.setItem(savedKey,JSON.stringify({version:2,origin:current.name,stats,weaponId:selectedWeaponId,
      ownsTarnishedPack:extra.checked,ownsSote:sote.checked}));
    status('Build saved locally with the selected weapon and content options.');
  }catch(e){status('Unable to save locally: '+e.message,true)}});
  $('#load-build').addEventListener('click',()=>{try{
    const saved=localStorage.getItem(savedKey);if(!saved){status('No saved build on this browser.');return;}
    const parsed=JSON.parse(saved);
    if(!parsed||(parsed.version!==1&&parsed.version!==2))throw Error('Saved build has an unsupported format.');
    const cls=CLASSES.find(c=>c.name===parsed.origin);if(!cls)throw Error('Saved build origin is unavailable.');
    const old=parsed.version===1;
    if(old&&cls.dlc)throw Error('This older save uses a Tarnished Pack origin. Recreate it with the extra-content setting.');
    const nextExtra=old?false:parsed.ownsTarnishedPack===true;
    const nextSote=old?false:parsed.ownsSote===true;
    if(cls.dlc&&!nextExtra)throw Error('Saved origin requires Tarnished Pack access.');
    const stats=validateStats(parsed.stats,cls);
    const nextWeapon=old?null:parseBuildWeaponId(parsed.weaponId);
    if(nextWeapon){
      if(!weaponCatalog)throw Error('Wait for the weapon catalog to load before restoring weapon selections.');
      inspectBuildWeapon(weaponCatalog.weapons,nextWeapon,stats,{allowSote:nextSote});
    }
    extra.checked=nextExtra;sote.checked=nextSote;current=cls;selectedWeaponId=nextWeapon;
    if(!nextSote&&weaponCatalog)smithingIds=smithingIds.filter(id=>
      weaponCatalog.weapons.find(w=>w.id===id)?.expansion!=='Shadow of the Erdtree');
    classOptions(sel,extra.checked);sel.value=cls.name;statInputs(grid,stats);
    search.value='';refreshWeaponChoices();render();
    status(old?'Legacy build stats restored. Extra-content flags and weapons were not stored in v1.':'Saved build and reference selection restored.');
  }catch(e){status('Unable to load saved build: '+e.message,true)}});
  $('#delete-build').addEventListener('click',()=>{try{
    localStorage.removeItem(savedKey);status('Saved build deleted from this browser.');
  }catch(e){status('Unable to clear local storage: '+e.message,true)}});
  $('#share-build').addEventListener('click',async()=>{try{
    const v=read();
    if(selectedWeaponId){if(!weaponCatalog)throw Error('Wait for weapon data to load.');
      inspectBuildWeapon(weaponCatalog.weapons,selectedWeaponId,v,{allowSote:sote.checked});}
    const u=queryURL(location.pathname,{origin:current.name,stats:v.join(','),
      ...(extra.checked?{tarnished:'1'}:{}),...(sote.checked?{sote:'1'}:{}),
      ...(selectedWeaponId?{weapon:selectedWeaponId}:{})});
    try{await navigator.clipboard.writeText(u);status('Build and optional weapon reference link copied.');}
    catch{history.replaceState({},'',u);status('Build link placed in the address bar; copy it to share.');}
  }catch(e){status(e.message,true)}});
  const cls=CLASSES.find(c=>c.name===query.get('origin')),shared=parseSharedStats(query.get('stats'));
  if(cls&&shared){
    if(cls.dlc&&!extra.checked)sharedProblem='Shared origin needs Tarnished Pack. Enable the separate origin option to use it.';
    else try{validateStats(shared,cls);current=cls;classOptions(sel,extra.checked);sel.value=cls.name;statInputs(grid,shared);}
    catch{sharedProblem='Invalid shared build; starting class defaults restored.';}
  }
  let requestedWeapon=null;
  try{requestedWeapon=parseBuildWeaponId(query.get('weapon'));}
  catch{sharedProblem='Invalid shared weapon ID ignored.';}
  render();
  fetch('../data/community-weapon-catalog.json',{cache:'default'}).then(async response=>{
    if(!response.ok)throw Error('HTTP '+response.status);
    const catalog=validateCommunityCatalog(await response.json());
    weaponCatalog=catalog;search.disabled=false;weaponSelect.disabled=false;
    if(requestedWeapon!==null){
      try{inspectBuildWeapon(catalog.weapons,requestedWeapon,read(),{allowSote:sote.checked});
        selectedWeaponId=requestedWeapon;requestedWeapon=null;}
      catch(e){
        if(e.message.startsWith('Enable Shadow of the Erdtree'))sharedProblem=
          'This shared weapon requires Shadow of the Erdtree. Enable the weapon reference option to select it.';
        else{sharedProblem='Shared weapon not available: '+e.message;requestedWeapon=null;}
      }
    }
    if(query.has('compare')){
      try{
        const sharedAb=validateSharedBuildAb(location.search,catalog.weapons);
        if(sharedAb){
          const B=sharedAb.current;
          const nextClass=CLASSES.find(c=>c.name===B.origin);
          extra.checked=B.ownsTarnishedPack;sote.checked=B.ownsSote;
          current=nextClass;selectedWeaponId=B.weaponId;requestedWeapon=null;
          classOptions(sel,extra.checked);sel.value=current.name;
          statInputs(grid,B.stats);search.value='';
          pinnedBuild=sharedAb.baseline;sharedProblem=null;
        }
      }catch(error){
        pinnedBuild=null;
        sharedProblem='Invalid two-Build comparison link: '+error.message+
          '. No A/B comparison was loaded.';
      }
    }
    refreshWeaponChoices();render();
  }).catch(e=>{weaponLoadError=e.message;search.disabled=true;weaponSelect.disabled=true;render();});
}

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
function initEquip(){
 const q=new URLSearchParams(location.search);
 const safe=value=>typeof value==='string'&&/^(?:0|[1-9][0-9]{0,3})(?:\.[0-9]{1,3})?$/.test(value);
 if(safe(q.get('weight')))$('#gear-weight').value=q.get('weight');
 if(safe(q.get('max'))&&Number(q.get('max'))>0)$('#max-load').value=q.get('max');
 const update=()=>{
  // A blank, not-yet-entered value is UNKNOWN, not the 0 of an empty loadout.
  if($('#gear-weight').value.trim()===''||$('#max-load').value.trim()===''){
   clearValues(['#load-percent','#load-tier','#medium-limit','#light-limit','#load-guidance']);
   $('#load-bar').style.width='0';
   status('Enter your current equipped weight and maximum load from the game to calculate.');
   return;
  }
  try{
 const w=number('#gear-weight'),max=number('#max-load'),d=loadTier(w,max);
 $('#load-percent').textContent=d.percent.toFixed(1)+'%';$('#load-tier').textContent=d.tier;
 $('#medium-limit').textContent=d.mediumBelow.toFixed(2);$('#light-limit').textContent=d.lightBelow.toFixed(2);
 $('#load-bar').style.width=Math.min(100,d.percent)+'%';$('#load-bar').dataset.tier=d.tier.toLowerCase();
 const guidance=d.tier==='Light'?`Light roll active. You can add up to (but not including) ${(d.lightBelow-w).toFixed(2)} more weight before medium load.`:
 d.tier==='Medium'?`Medium roll active. To reach light load, reduce equipment weight below ${d.lightBelow.toFixed(2)}.`:
 d.tier==='Heavy'?`Heavy roll active. Reduce weight below ${d.mediumBelow.toFixed(2)} to return to medium load.`:
 `Overloaded. Reduce weight below ${d.heavyBelow.toFixed(2)} to be able to roll, or below ${d.mediumBelow.toFixed(2)} for medium load.`;
 $('#load-guidance').textContent=guidance;
 status(['#gear-weight','#max-load'].some(id=>$(id).dataset.source==='build-draft')?
  'DRAFT FROM BUILD, not confirmed game-menu values. Recheck both displayed in-game weight and maximum before relying on this tier.':
  'Uses your displayed in-game maximum load; no inferred equipment data.');
 }catch(e){clearValues(['#load-percent','#load-tier','#medium-limit','#light-limit','#load-guidance']);$('#load-bar').style.width='0';status(e.message,true)}};
 ['#gear-weight','#max-load'].forEach(id=>$(id).addEventListener('input',event=>{
  if(event.isTrusted)delete $(id).dataset.source;
  update();
 }));
 const chart=$('#equip-load-safe-weights');
 if(chart)chart.addEventListener('click',event=>{
  const button=event.target.closest('button[data-equip-max][data-equip-weight]');
  if(!button||!chart.contains(button))return;
  const max=Number(button.dataset.equipMax),weight=Number(button.dataset.equipWeight);
  if(![50,60,70,80,100].includes(max)||!Number.isFinite(weight)||
   loadTier(weight,max).tier!=='Medium')return;
  $('#max-load').value=String(max);
  $('#gear-weight').value=weight.toFixed(1);
  update();
  $('#equip-seo-feedback').textContent='Loaded a hypothetical '+weight.toFixed(1)+
   ' equipped weight and '+max.toFixed(1)+' maximum load. These do NOT represent'+
   ' your real equipment; replace both values with what your game displays.'+
   ' The separate equipment-slot editor and local saves were not modified.';
  $('#load-tier').scrollIntoView({behavior:'auto',block:'nearest'});
 });
 update();
}

if(page==='rune')initRune();else if(page==='build')initBuild();else if(page==='class')initClass();else if(page==='equip')initEquip();
if(page==='build')installBuildInlineSummary();
installResultMicrofeedback();
