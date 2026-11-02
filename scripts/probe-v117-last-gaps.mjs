#!/usr/bin/env node
/** NEW actual public v1.17 browser observations for four previously open gaps.
 * One independently launched Chrome per task/pass. Does NOT label a probe as parity.
 * Browser uses real CDP trusted keyboard/mouse. Defensive capture of all effects.
 */
import {spawn} from 'node:child_process';
import {readFile,mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {existsSync} from 'node:fs';
import {waitForChromePage} from './browser-cdp-startup.mjs';
const task=process.env.V117_LAST_GAP_TASK,pass=Number(process.env.V117_LAST_GAP_PASS);
if(!['armor','damage','spell','build'].includes(task)||![1,2].includes(pass))throw Error('Need task armor/damage/spell/build and browser pass 1/2');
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
async function armor(){
 const input=await page(capture);
 const changed=[];
 for(const e of input.inputs.filter(e=>e.id.endsWith('_multiplier')&&e.id!=='poise_multiplier')){
  const r=await keyboard(e.id,0);
  changed.push({id:e.id,...r});
  if(!r.ok)throw Error('Poise-only reference constraint could not be set '+JSON.stringify(r));
 }
 if(changed.length!==12)throw Error('Missing 12 actual public multiplier controls '+changed.length);
 const before=await page(capture),calc=await button('Calculate Best Armor');
 if(!calc.ok)throw Error('Could not press Calculate Best Armor '+JSON.stringify(calc));
 await sleep(10500);
 const show=await button('Show Table');if(show.ok)await sleep(1500);
 const result=await page(capture);
 return{scenario:'Wretch10 normal roll; 12 multipliers zero, Poise 1; no gear',
  button:calc,table:show,changed:changed.length,before:before.tail.slice(-2000),
  output:result.tail.slice(-11000),effectiveInputs:result.inputs.filter(x=>x.id.endsWith('_multiplier')||x.id.includes('curr')||x.id.includes('poise')),
  status:show.ok&&result.tail.includes('Circlet of Light')?'REFERENCE_RESULT_OBSERVED':'REFERENCE_OUTPUT_UNOBSERVABLE'};
}
async function damage(){
 const baseline=await page(capture);
 const changes=[await keyboard('strength',15),await keyboard('dexterity',20)];
 const weapon=await choose({placeholder:'Search weapons...',name:'Uchigatana'});
 const selectors=await page(function(){return [...document.querySelectorAll('.p-dropdown,.p-multiselect')].map(x=>({text:x.parentElement?.innerText?.trim().slice(0,95),
  label:x.querySelector('.p-dropdown-label,.p-multiselect-label')?.textContent?.trim()??''})).filter(x=>/moveset|moveset|enemy|NG/i.test(x.text)).slice(0,30)});
 const movesetTarget=selectors.find(x=>x.label==='Select Moveset...');
 const move=movesetTarget?await choose({placeholder:'Select Moveset...',name:'1-Handed R1 1',type:'single'}):{ok:false,why:'No moveset selector'};
 const actualMove=await page(capture);
 const changedDefense=move.ok?await keyboard('Physical Defense',150):{ok:false,reason:'Moveset not selected'};
 const show=await button('Show Table');if(show.ok)await sleep(1450);
 const site=await page(capture);
 return{scenario:'Wretch STR15 DEX20 Uchigatana +25 Standard, default enemy, test available R1 option',changes,weapon,selectors,move,show,
  controlIds:baseline.inputs.filter(x=>/def|neg|ng|pvp|moveset/i.test(x.id)).map(x=>({id:x.id,value:x.value})),
  selectedMovesetAfter:actualMove.controlLabels.filter(x=>x.includes('R1')),changedDefense,
  sourceTail:site.tail.slice(-10000),
  status:weapon.ok&&show.ok&&move.ok&&changedDefense.ok?'SAME_INPUT_REAL_MOVE_TARGET_OBSERVED':'REFERENCE_DAMAGE_MOVES_UNOBSERVABLE'};
}
async function spell(){
 const rows=[];
 for(const name of ['Magic Glintblade','Night Comet']){
  const baseline=await open('spell');
  const input=await keyboard('intelligence',60);
  const spell=await choose({placeholder:'Search offensive sorceries...',name});
  const staff=await choose({placeholder:'Search weapons...',name:"Astrologer's Staff"});
  const show=await button('Show Table');if(show.ok)await sleep(1600);
  const site=await page(capture);
  rows.push({name,referenceVersion:site.version,stats:{INT:site.inputs.find(x=>x.id==='intelligence')?.value,
    smithing:site.inputs.find(x=>x.id==='smithinglevel')?.value},
   input,spell,staff,show,tail:site.tail.slice(-7800),
   status:input.ok&&spell.ok&&staff.ok&&show.ok?'SITE_ROW_TO_PARSE':'SITE_SCENE_UNOBSERVABLE'});
 }
 return{scenario:'Wretch INT60, Astrologers Staff +25, zero enemy defense, no effects; two NEW spells',rows};
}
async function build(){
 const before=await page(capture);
 const rune=await choose({placeholder:'Select equipped Great Rune...',name:"Godrick's Great Rune",type:'single'});
 const tear=await choose({placeholder:'Search equipped Crystal Tears for Physick...',name:'Intelligence-knot Crystal Tear'});
 const selected=await page(capture);
 const controls=['activate-rune','activate-physick'];
 const toggles=[],snapshots=[];
 for(const id of ['activate-rune','activate-physick','activate-rune','activate-physick']){
  const info=await page(function(id){
   const e=document.getElementById(id);if(!e)return{found:false};
   const el=e.closest('.p-inputswitch,[data-pc-name="inputswitch"],label')||e.parentElement?.parentElement||e;
   el.scrollIntoView({block:'center',behavior:'instant'});
   const target=el.querySelector('.p-inputswitch-slider,.p-toggleswitch-slider')||el;
   const n=target.getBoundingClientRect();
   return{found:true,id,checked:e.checked,disabled:e.disabled,
    html:el.outerHTML.slice(0,600),x:n.left+n.width/2,y:n.top+n.height/2,
    width:innerWidth,height:innerHeight};
  },id);
  const clicked=info.found&&!info.disabled&&await pointer(info);
  const after=await page(function(id){const e=document.getElementById(id);return{checked:e?.checked,value:e?.value}},id);
  toggles.push({id,info,clicked,after});
  snapshots.push({afterClick:id,
   checked:await page(function(ids){return ids.map(id=>({id,checked:document.getElementById(id)?.checked}))},controls),
   state:await page(capture)});
 }
 const result=await page(capture);
 const subset=state=>Object.fromEntries(['finalvigor','finalmind','finalendurance','finalstrength',
  'finaldexterity','finalintelligence','finalfaith','finalarcane',
  'HP','FP','Stamina','Equip Load','Physical Defense','Magic Defense'].map(id=>[id,state.inputs.find(e=>e.id===id)?.value??null]));
 return{scenario:'Unbuffed Wretch10, selected Godrick Great Rune and INT-knot tear, actually click activation controls',rune,tear,
  baseline:subset(before),selected:subset(selected),
  stateTransitions:snapshots.map(x=>({clicked:x.afterClick,checkboxes:x.checked,fields:subset(x.state)})),
  afterAllToggles:subset(result),toggles,
  activatedCheckboxes:controls.map(id=>({id,checked:result.inputs.find(e=>e.id===id)?.checked})),
  status:rune.ok&&tear.ok&&toggles.every(x=>x.clicked)&&toggles.some(x=>x.after.checked)?
   'FOUR_REAL_ACTIVATION_STATES_OBSERVED':'REFERENCE_ACTIVATION_UNOBSERVABLE'};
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
 const analysis=await ({armor,damage,spell,build})[task]();
 const record={task,pass,version:baseline.version,reference:'Tarnished.dev PUBLIC v1.17',analysis,
  limitation:'Browser observation only; independent numerical parity requires same-input model and source proof'};
 await mkdir(resolve('.audit'),{recursive:true});
 const filename=resolve('.audit/v117-last-gaps-'+task+'-pass-'+pass+'.json');
 await writeFile(filename,JSON.stringify(record,null,2)+'\n');
 console.log('[NEW LIVE V117 REMAINING TASK] '+JSON.stringify(record).slice(0,19500));
 console.log('[NEW LIVE V117 REMAINING STATUS] '+JSON.stringify({task,pass,status:analysis.status||analysis.rows?.map(x=>x.status)}));
}
try{await main()}finally{
 try{ws?.close()}catch{}try{chrome?.kill('SIGTERM')}catch{}
 await sleep(300);if(chrome?.exitCode===null)try{chrome.kill('SIGKILL')}catch{}
 if(profile)await rm(profile,{recursive:true,force:true}).catch(()=>{});
}
