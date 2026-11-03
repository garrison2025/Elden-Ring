#!/usr/bin/env node
/** Two independently launched public v1.17 Chrome sessions. Specific question:
 * Is an editable Slash Defense control ACTUALLY present on the Tarnished.dev
 * damage page? If yes, capture source Slash150 hit outputs. If not, explicitly
 * report that the same-input experiment cannot be done in the public UI.
 * No client-game parity claims, no hidden inputs assumed, no payable API.
 */
import {spawn} from 'node:child_process';
import {readFile,mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {existsSync} from 'node:fs';
import {waitForChromePage} from './browser-cdp-startup.mjs';
const task='damage',pass=Number(process.env.V117_SLASH_CONTROL_PASS);
if(![1,2].includes(pass))throw Error('Need 1/2 independent Chrome session');
const chromePath=['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser'].find(existsSync);
if(!chromePath)throw Error('No real Chromium');
let chrome,ws,profile,id=0;
const pending=new Map(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function send(method,params={}){
 const n=++id;return new Promise((ok,bad)=>{
  const timer=setTimeout(()=>{pending.delete(n);bad(Error(method+' timeout'));},25000);
  pending.set(n,{ok,bad,timer});
  ws.send(JSON.stringify({id:n,method,params}));
 });
}
async function page(fn,...args){
 const r=await send('Runtime.evaluate',{expression:'('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')',returnByValue:true,awaitPromise:true});
 if(r.exceptionDetails)throw Error('Page exception '+r.exceptionDetails.text);
 return r.result?.value;
}
async function pointer(info){
 if(!info?.x||!Number.isFinite(info.y)||info.x<=0||info.y<=0||info.x>=info.width||info.y>=info.height)return false;
 for(const [type,button] of [['mouseMoved','none'],['mousePressed','left'],['mouseReleased','left']])
  await send('Input.dispatchMouseEvent',{type,x:info.x,y:info.y,button,clickCount:1});
 await sleep(350);return true;
}
function positionFor(el){
 if(!el)return {found:false};
 el.scrollIntoView({block:'center',inline:'center',behavior:'instant'});
 const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
 return{found:true,x,y,width:innerWidth,height:innerHeight,
  target:document.elementFromPoint(x,y)?.outerHTML?.slice(0,100),label:(el.innerText||el.textContent||'').trim().slice(0,110)};
}
async function button(label){
 const pos=await page(function(label){
  const el=[...document.querySelectorAll('button,[role="button"]')].find(e=>(e.innerText||e.textContent||'').trim()===label);
  if(!el||el.disabled)return{found:false,label};
  el.scrollIntoView({block:'center',behavior:'instant'});
  const r=el.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;
  return{found:true,x,y,width:innerWidth,height:innerHeight,
   hit:document.elementFromPoint(x,y)?.closest('button')?.innerText?.trim()};
 },label);
 if(!pos.found||pos.hit!==label)return {ok:false,...pos};
 return {ok:await pointer(pos),...pos};
}
async function keyboard(id,value){
 const old=await page(function(id){
  const e=document.getElementById(id);if(!e||e.disabled||e.readOnly)return{found:false,id};
  e.scrollIntoView({block:'center',behavior:'instant'});e.focus();
  return{found:true,old:e.value,valid:e.checkValidity()};
 },id);
 if(!old.found)return{...old,ok:false};
 await send('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'a',code:'KeyA',windowsVirtualKeyCode:65,modifiers:2});
 await send('Input.dispatchKeyEvent',{type:'keyUp',key:'a',code:'KeyA',windowsVirtualKeyCode:65,modifiers:2});
 await send('Input.insertText',{text:String(value)});
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
 await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
 await sleep(250);
 const actual=await page(function(id){const e=document.getElementById(id);return{value:e?.value,valid:e?.checkValidity()}},id);
 return{...old,...actual,ok:actual.value===String(value)&&actual.valid};
}
async function choose({placeholder,name,type='multi'}){
 const root=await page(function(placeholder,type){
  let el=[...document.querySelectorAll('.p-multiselect,.p-dropdown')]
   .find(e=>e.querySelector('.p-multiselect-label,.p-dropdown-label')?.textContent?.trim()===placeholder);
  if(!el){
   const label=[...document.querySelectorAll('span,div')].find(e=>e.children.length===0&&e.textContent?.trim()===placeholder);
   el=label?.parentElement?.parentElement;
  }
  if(placeholder==='Search weapons...')el=document.getElementById('select-weapons')||el;
  const trigger=placeholder==='Search weapons...'?el:(el?.querySelector('.p-multiselect-trigger,.p-dropdown-trigger')||el);
  if(!trigger)return{found:false,labels:[...document.querySelectorAll('.p-multiselect-label,.p-dropdown-label')].map(x=>x.textContent.trim()).slice(0,35)};
  const p=trigger.getBoundingClientRect();
  trigger.scrollIntoView({block:'center',behavior:'instant'});
  const r=trigger.getBoundingClientRect();return{found:true,x:r.x+r.width/2,y:r.y+r.height/2,width:innerWidth,height:innerHeight};
 },placeholder,type);
 if(!root.found||!await pointer(root))return{ok:false,why:'selector trigger not clicked',root};
 await sleep(250);
 const options=await page(function(){
  return [...document.querySelectorAll('.p-multiselect-item,.p-dropdown-item,[role="option"]')].filter(e=>e.getBoundingClientRect().height>0).map(e=>({text:e.textContent.trim().slice(0,140),disabled:e.getAttribute('aria-disabled')})).slice(0,50);
 });
 let opt=await page(function(name){
  const el=[...document.querySelectorAll('.p-multiselect-item,.p-dropdown-item,[role="option"]')].find(e=>e.textContent?.trim()===name&&e.getBoundingClientRect().height>0);
  if(!el)return{found:false};
  el.scrollIntoView({block:'center',behavior:'instant'});const r=el.getBoundingClientRect();
  return{found:true,x:r.left+r.width/2,y:r.top+r.height/2,width:innerWidth,height:innerHeight,disabled:el.getAttribute('aria-disabled')};
 },name);
 if(!opt.found){
  const filter=await page(function(){const e=document.querySelector('.p-multiselect-filter,.p-dropdown-filter');e?.focus();return!!e;});
  if(filter){
   await send('Input.insertText',{text:name});await sleep(300);
   opt=await page(function(name){
    const el=[...document.querySelectorAll('.p-multiselect-item,.p-dropdown-item,[role="option"]')].find(e=>e.textContent?.trim()===name&&e.getBoundingClientRect().height>0);
    if(!el)return{found:false};el.scrollIntoView({block:'center',behavior:'instant'});
    const r=el.getBoundingClientRect();return{found:true,x:r.left+r.width/2,y:r.top+r.height/2,width:innerWidth,height:innerHeight,disabled:el.getAttribute('aria-disabled')};
   },name);
  }
 }
 const clicked=opt.found&&opt.disabled!=='true'&&await pointer(opt);
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
 await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
 return{ok:Boolean(clicked),name,placeholder,root,options:options.slice(0,15),option:opt,
  selected:await page(function(){return [...document.querySelectorAll('.p-multiselect-token,.p-dropdown-label')].map(e=>e.textContent?.trim()).filter(Boolean).slice(0,50)})};
}
function capture(){
 const text=document.body?.innerText||'';
 const inputs=[...document.querySelectorAll('input')].map(e=>({id:e.id,value:e.value,
  checked:e.checked,type:e.type,placeholder:e.placeholder,valid:e.checkValidity?.(),
  html:e.outerHTML.slice(0,220)}));
 const controlLabels=[...document.querySelectorAll('.p-dropdown-label,.p-multiselect-label')].map(e=>e.textContent.trim()).slice(0,70);
 return {version:text.match(/Elden Ring Version:[^\n]*/)?.[0]??null,
   url:location.href,inputs,controlLabels,top:text.slice(0,1050),tail:text.slice(-14500)};
}
async function open(task){
 const url='https://www.tarnished.dev/'+({
  armor:'armor-optimizer',damage:'damage-calculator',spell:'spell-calculator',build:'build-planner'})[task];
 await send('Page.navigate',{url});await sleep(4500);
 let result=await page(capture);
 if(result.inputs.length<20){await sleep(4000);result=await page(capture);}
 if(result.version!=='Elden Ring Version: v1.17')throw Error('UNOBSERVABLE: expected public v1.17, got '+result.version);
 return result;
}
async function damage(){
 const exactActions=['1-Handed R1 1','1-Handed R1 2',
  '1-Handed R2 1','1-Handed Charged R2 1'];
 const base=await page(capture);
 const changed=[await keyboard('strength',15),await keyboard('dexterity',20)];
 if(changed.some(x=>!x.ok))throw Error('Exact Wretch STR15 DEX20 input not independently observed');
 const weapon=await choose({placeholder:'Search weapons...',name:'Uchigatana'});
 if(!weapon.ok)throw Error('Public source exact Uchigatana selection failed');
 const moves=[];
 for(const name of exactActions){
  const item=await choose({placeholder:'Select Moveset...',name,type:'single'});
  if(!item.ok)throw Error('Source move was not actually selected: '+name);
  moves.push({name,selected:item.ok});
 }
 // DOM reconnaissance: source's Enemy Def/Neg panel is distinct from
 // character own VS Slash / Slash Dmg Negation stats. Do not infer enemy data
 // from generic player character defensive fields.
 const enemyPanelTargets=await page(function(){
  const leaf=[...document.querySelectorAll('*')].filter(el=>
   el.children.length===0&&el.textContent?.trim()==='Enemy Def/Neg');
  return leaf.slice(0,8).map(el=>{
   const ancestors=[],a=el;
   for(let n=0;n<5&&a;n++,a=a.parentElement){
    const r=a.getBoundingClientRect();
    ancestors.push({tag:a.tagName,role:a.getAttribute('role'),cls:String(a.className||'').slice(0,160),
     text:(a.textContent||'').trim().slice(0,130),
     html:a.outerHTML.slice(0,370),visible:r.width>0&&r.height>0});
   }
   return{ancestors};
  });
 });
 console.log('[V117 ENEMY PANEL RAW DOM] '+JSON.stringify(enemyPanelTargets).slice(0,8800));
 const enemyToggle=await button('Enemy Def/Neg');
 let opened=enemyToggle.ok;
 if(!opened){
  const fallback=await page(function(){
   const leaf=[...document.querySelectorAll('*')].find(el=>
    el.children.length===0&&el.textContent?.trim()==='Enemy Def/Neg');
   const trigger=leaf?.closest('button,[role="button"],.p-accordion-header-link,.p-accordion-header,.p-panel-header')
    ||leaf?.parentElement;
   if(!trigger)return{found:false};
   trigger.scrollIntoView({block:'center',behavior:'instant'});
   const r=trigger.getBoundingClientRect();
   return{found:true,x:r.left+r.width/2,y:r.top+r.height/2,width:innerWidth,height:innerHeight,
    html:trigger.outerHTML.slice(0,450)};
  });
  opened=fallback.found&&await pointer(fallback);
  console.log('[V117 ENEMY PANEL FALLBACK CLICK] '+JSON.stringify({opened,info:fallback}).slice(0,850));
 }
 await sleep(500);
 const enemyPanelAfter=await page(function(){
  const inputs=[...document.querySelectorAll('input')].filter(x=>/slash|def|neg|phys/i.test(x.id+' '+x.name))
   .map(x=>({id:x.id,value:x.value,disabled:x.disabled,readOnly:x.readOnly,
    context:(x.parentElement?.parentElement?.textContent||'').trim().slice(0,125)}));
  const text=document.body?.innerText||'';
  const idx=text.indexOf('Enemy Def/Neg');
  return{inputs,around:idx>=0?text.slice(Math.max(0,idx-70),idx+950):'not in body',
   sectionExpanded:!!document.querySelector('input[id*="Slash Def"],input[id*="Slash Def."]')};
 });
 console.log('[V117 ENEMY PANEL OPEN INSPECTION] '+JSON.stringify({
  toggle:enemyToggle,opened,after:enemyPanelAfter
 }).slice(0,12500));
 const parseScene=async()=>{
  const site=await page(capture);
  if(site.version!=='Elden Ring Version: v1.17')throw Error('Source v1.17 changed during action');
  const selections=site.controlLabels.filter(x=>exactActions.includes(x));
  if(selections.length!==4||!exactActions.every(x=>selections.includes(x)))
   throw Error('Not all four source moves visibly selected: '+JSON.stringify(selections));
  const detail=await page(function(){
   const all=[...document.querySelectorAll('input')].map(el=>{
    const label=(el.closest('label')?.textContent||'').trim();
    const r=el.getBoundingClientRect();
    const style=getComputedStyle(el);
    return{id:el.id,name:el.name,value:el.value,
     type:el.type,readOnly:el.readOnly,disabled:el.disabled,
     label:label.slice(0,160),ariaLabel:el.getAttribute('aria-label'),
     visible:r.width>0&&r.height>0&&style.visibility!=='hidden',
     valid:el.checkValidity?.()};
   });
   const line=(document.body?.innerText||'').split('\n').map(x=>x.trim()).filter(Boolean);
   const position=line.lastIndexOf('Uchigatana');
   const row=position>=0?line.slice(position,position+24):[];
   return{allInputs:all,defenseFields:all.filter(x=>/defense/i.test(x.id+' '+x.name+' '+x.label+' '+(x.ariaLabel||''))),
    possibleSlashControls:all.filter(x=>/slash/i.test(x.id+' '+x.name+' '+x.label+' '+(x.ariaLabel||''))),
    sourceRow:row,sourceColumns:line.slice(Math.max(0,position-25),Math.max(0,position))};
  });
  if(!detail.sourceRow.length||detail.sourceRow[0]!=='Uchigatana'||
   detail.sourceRow[1]!=='Katana'||detail.sourceRow[2]!=='Standard'||
   detail.sourceRow[9]!=='376')
   throw Error('Exact public source table context not confirmed: '+JSON.stringify(detail.sourceRow));
  const originalHits=[12,14,16,18].map(i=>Number(detail.sourceRow[i]));
  if(originalHits.some(n=>!Number.isSafeInteger(n)||n<0||n>5000))
   throw Error('Visible four real hit columns were not parseable '+JSON.stringify(detail.sourceRow));
  for(const el of detail.defenseFields){
   if(!el.valid)throw Error('Source defense input invalid '+el.id);
  }
  return {version:site.version,selectedMoves:selections,originalHits,details:detail};
 };
 const firstShow=await button('Show Table');
 if(!firstShow.ok)throw Error('Could not actually click Show Table in source UI');
 await sleep(1200);
 const baseline=await parseScene();
 const generic=baseline.details.defenseFields.find(x=>x.id==='Physical Defense');
 if(!generic||generic.value!=='100')throw Error('Generic source Physical Defense 100 not confirmed');
 const slashEditable=baseline.details.possibleSlashControls.filter(x=>
  x.visible&&!x.readOnly&&!x.disabled&&x.type!=='hidden');
 const afterGenericChange=await keyboard('Physical Defense',150);
 if(!afterGenericChange.ok)throw Error('Could not explicitly change GENERIC Physical Defense to 150');
 await sleep(1100);
 const generic150=await parseScene();
 const observedPhysical=generic150.details.defenseFields.find(x=>x.id==='Physical Defense');
 if(!observedPhysical||observedPhysical.value!=='150')
  throw Error('Changed generic Physical Defense 150 did not persist');
 let slash150=null,status='NO_EDITABLE_INDEPENDENT_SLASH_DEFENSE_CONTROL_OBSERVED';
 let slashChange=null,explicitTableReopen=null;
 const sourceVsSlash=slashEditable.find(x=>x.id==='VS Slash');
 const sourceSlashNegation=slashEditable.find(x=>x.id==='Slash Dmg Negation');
 if(sourceVsSlash&&sourceSlashNegation&&sourceVsSlash.value==='100'&&
    Number(sourceSlashNegation.value)===0){
  slashChange=await keyboard('VS Slash',150);
  if(!slashChange.ok)throw Error('Actual VS Slash input could not be changed 100→150');
  await sleep(1150);
  // Re-open the table when the source offers a separate UI toggle; merely
  // changing an input while an old result table remains visible is NOT proof
  // that the table was recomputed. This is recorded separately from the rows.
  const hide=await button('Hide Table');
  if(hide.ok){
   const show=await button('Show Table');
   if(!show.ok)throw Error('Source table was hidden but could not be re-opened');
   explicitTableReopen={hide:hide.ok,show:show.ok};
   await sleep(1500);
  }
  slash150=await parseScene();
  const actual=slash150.details.possibleSlashControls.find(x=>x.id==='VS Slash');
  const neg=slash150.details.possibleSlashControls.find(x=>x.id==='Slash Dmg Negation');
  const physical=slash150.details.defenseFields.find(x=>x.id==='Physical Defense');
  if(!actual||actual.value!=='150'||!neg||Number(neg.value)!==0||
    !physical||physical.value!=='150')
   throw Error('VS Slash 150 / Slash negation 0 / Physical 150 not all active on the source site');
  status='INDEPENDENT_VS_SLASH_150_UI_OBSERVED__OUTPUTS_NOT_MODEL_CERTIFIED';
 }else if(slashEditable.length>0){
  status='AMBIGUOUS_SLASH_CONTROL__NO_TRUSTED_SLASH_150_CHANGE';
 }
 // CRITICAL experimental control: the prior Slash150 value was typed AFTER
 // the output table was already open; an unchanged old table is NOT proof
 // of a recomputed target defense. Freshly navigate and re-select every
 // real source control, set VS Slash 150 BEFORE THE FIRST Show Table click,
 // then take the actual first-rendered four hit numbers.
 const freshPage=await open(task);
 const freshStat=[await keyboard('strength',15),await keyboard('dexterity',20)];
 if(freshStat.some(x=>!x.ok))throw Error('Fresh source Slash150 character stats failed');
 const freshWeapon=await choose({placeholder:'Search weapons...',name:'Uchigatana'});
 if(!freshWeapon.ok)throw Error('Fresh source Slash150 weapon was not actually selected');
 const freshMoves=[];
 for(const name of exactActions){
  const move=await choose({placeholder:'Select Moveset...',name,type:'single'});
  if(!move.ok)throw Error('Fresh source Slash150 move selector failed: '+name);
  freshMoves.push({name,ok:move.ok});
 }
 const freshSlashEdit=await keyboard('VS Slash',150);
 if(!freshSlashEdit.ok)throw Error('Fresh source VS Slash150 input not actually accepted');
 const freshPreShow=await page(function(){
  const fields=[...document.querySelectorAll('input')].filter(x=>
    x.id==='VS Slash'||x.id==='Slash Dmg Negation'||x.id==='Physical Defense')
   .map(x=>({id:x.id,value:x.value,disabled:x.disabled,
    valid:x.checkValidity()}));
  return{fields,buttonLabels:[...document.querySelectorAll('button')]
   .map(x=>x.innerText.trim()).filter(x=>/Show Table|Hide Table/.test(x))};
 });
 if(!freshPreShow.fields.some(x=>x.id==='VS Slash'&&x.value==='150'&&x.valid)||
  !freshPreShow.fields.some(x=>x.id==='Physical Defense'&&x.value==='100'&&x.valid)||
  !freshPreShow.fields.some(x=>x.id==='Slash Dmg Negation'&&Number(x.value)===0))
  throw Error('Fresh Slash150 source was not isolated from generic Physical100 and negation zero');
 if(!freshPreShow.buttonLabels.includes('Show Table'))
  throw Error('Fresh Slash150 webpage unexpectedly has no first Show Table action');
 const freshFirstShow=await button('Show Table');
 if(!freshFirstShow.ok)throw Error('Fresh Slash150 initial source table was not clicked');
 await sleep(1400);
 const freshResults=await parseScene();
 const afterFresh=await page(function(){
  const ids=['VS Slash','Slash Dmg Negation','Physical Defense'];
  return ids.map(id=>({id,value:document.getElementById(id)?.value}));
 });
 if(!afterFresh.some(x=>x.id==='VS Slash'&&x.value==='150')||
  !afterFresh.some(x=>x.id==='Physical Defense'&&x.value==='100'))
  throw Error('Fresh Slash150 source values did not persist through initial result render');
 const freshSlash150={
  status:'SOURCE_NEW_TABLE_CLICKED_AFTER_SLASH_150',
  sourceVersion:freshPage.version,statChanges:freshStat,
  weaponConfirmed:freshWeapon.ok,moves:freshMoves,
  initialTableClick:freshFirstShow.ok,preRenderControls:freshPreShow,
  confirmedRenderedControls:afterFresh,
  fourHitNumbers:freshResults.originalHits,
  existingTableWasAlreadyOpen:false
 };
 console.log('[V117 FRESH SLASH150 SOURCE FOUR REAL HITS] '+JSON.stringify({
  pass,genericPhysical:100,slashDefense:150,slashNegation:0,
  initialTableClick:true,observedHits:freshSlash150.fourHitNumbers,
  previousBaselineHits:baseline.originalHits,sourceVersion:freshPage.version
 }));
 if(status==='INDEPENDENT_VS_SLASH_150_UI_OBSERVED__OUTPUTS_NOT_MODEL_CERTIFIED')
  status='INDEPENDENT_VS_SLASH_150_FRESH_TABLE_OBSERVED__NO_GAME_CERTIFICATION';
 return{
  status,
  scene:'Public Tarnished.dev v1.17; exact source Wretch STR15 DEX20, Uchigatana Standard +25, four selected 1H moves',
  weaponSelectionConfirmed:weapon.ok,statChanges:changed,
  sourceBaseline:{genericPhysical:100,slashEditableControls:slashEditable,
   fiveHitColumns:baseline.originalHits,fields:baseline.details.defenseFields,
   contextColumns:baseline.details.sourceColumns},
  sourceGenericPhysical150:{genericPhysical:150,actualKeyboardEdit:afterGenericChange,
   fiveHitColumns:generic150.originalHits,fields:generic150.details.defenseFields},
  independentSlash150:slash150?{
   actualVisibleSlashControl:slash150.details.possibleSlashControls,
   fourHitNumbers:slash150.originalHits,fields:slash150.details.defenseFields,
   actualKeyboardEdit:slashChange,explicitTableReopen
  }:null,
  independentSlash150FreshFirstRender:freshSlash150,
  actualMoveSelection:moves,
  sourceVersion:base.version,
  sourceInputObservabilityNotGameClientParity:true,
  resultRowsRecordedFromLiveSite:true,
  rightsAndPublicationApproved:false,
  note:'Only actual live source DOM inputs and four currently visible hit rows may establish a control and its observed output. Generic Physical 150 is NOT equivalent to Slash 150. The separately observed VS Slash control is a candidate source attribute; original hit totals and newly observed Slash150 hit outputs are recorded separately from any proof of game damage or the source website calculation mechanism.'
 };
}
async function main(){
 profile=await mkdtemp(join(tmpdir(),'v117-last-'+task+'-'+pass+'-'));
 chrome=spawn(chromePath,['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--disable-extensions',
  '--no-first-run','--disable-background-networking','--remote-debugging-address=127.0.0.1',
  '--remote-debugging-port=0','--remote-allow-origins=*','--user-data-dir='+profile,'about:blank'],
  {stdio:['ignore','ignore','pipe']});
 const ep=await waitForChromePage({profile,readText:readFile,request:fetch,
  getExitReason:()=>chrome.exitCode!==null?'Chrome exit '+chrome.exitCode:null});
 ws=new WebSocket(ep);await new Promise((ok,bad)=>{
  const t=setTimeout(()=>bad(Error('Chrome connection timeout')),15000);
  ws.addEventListener('open',()=>{clearTimeout(t);ok()},{once:true});
  ws.addEventListener('error',()=>{clearTimeout(t);bad(Error('Chrome WebSocket error'))},{once:true});
 });
 ws.addEventListener('message',evt=>{const m=JSON.parse(evt.data),p=pending.get(m.id);
  if(!p)return;pending.delete(m.id);clearTimeout(p.timer);
  if(m.error)p.bad(Error(m.error.message));else p.ok(m.result);
 });
 await send('Runtime.enable');await send('Page.enable');
 const baseline=await open(task);
 const analysis=await damage();
 const record={task,pass,version:baseline.version,reference:'Tarnished.dev PUBLIC v1.17',analysis,
  limitation:'Live browser input and output observation only; missing independent Slash UI prevents any site Slash150 same-input numerical parity claim'};
 await mkdir(resolve('.audit'),{recursive:true});
 const filename=resolve('.audit/v117-slash-control-'+task+'-pass-'+pass+'.json');
 await writeFile(filename,JSON.stringify(record,null,2)+'\n');
 console.log('[V117 SLASH CONTROL DOM REAL OUTPUT] '+JSON.stringify(record).slice(0,19500));
 console.log('[V117 SLASH CONTROL OBSERVABILITY STATUS] '+JSON.stringify({task,pass,status:analysis.status||analysis.rows?.map(x=>x.status)}));
}
try{await main()}finally{
 try{ws?.close()}catch{}try{chrome?.kill('SIGTERM')}catch{}
 await sleep(300);if(chrome?.exitCode===null)try{chrome.kill('SIGKILL')}catch{}
 if(profile)await rm(profile,{recursive:true,force:true}).catch(()=>{});
}
