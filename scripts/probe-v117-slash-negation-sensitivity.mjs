#!/usr/bin/env node
/** NEW actual public v1.17 browser observations for four previously open gaps.
 * One independent NEW Chrome profile per pass; set enemy Slash Dmg Negation raw 0.5 and VS Slash 100 BEFORE first Show Table. No assumed percent normalization or game parity.
 * Browser uses real CDP trusted keyboard/mouse. Defensive capture of all effects.
 */
import {spawn} from 'node:child_process';
import {readFile,mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {existsSync} from 'node:fs';
import {waitForChromePage} from './browser-cdp-startup.mjs';
const task='damage',pass=Number(process.env.V117_NEGATION_SENSITIVITY_PASS);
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
 const actions=['1-Handed R1 1','1-Handed R1 2','1-Handed R2 1',
  '1-Handed Charged R2 1'];
 const source=await page(capture);
 const stats=[await keyboard('strength',15),await keyboard('dexterity',20)];
 if(stats.some(x=>!x.ok))throw Error('Fresh source Wretch STR15 DEX20 was not applied');
 const weapon=await choose({placeholder:'Search weapons...',name:'Uchigatana'});
 if(!weapon.ok)throw Error('Source Uchigatana selection missing');
 const selected=[];
 for(const name of actions){
  const move=await choose({placeholder:'Select Moveset...',name,type:'single'});
  if(!move.ok)throw Error('Source action not selected '+name);
  selected.push({name,ok:move.ok});
 }
 // Source website sensitivity test: change a SECOND independent target input
 // (Slash Dmg Negation raw 0.5) before the first ever result-table render.
 // The source UI's 0.5 units must NOT be assumed to mean 50% without evidence.
 const negationChanged=await keyboard('Slash Dmg Negation',0.5);
 if(!negationChanged.found||negationChanged.valid!==true||Number(negationChanged.old)!==0||Number(negationChanged.value)!==0.5)
  throw Error('Fresh source Slash Dmg Negation raw 0→0.5 not actually accepted via trusted keyboard: '+JSON.stringify(negationChanged));
 const pre=await page(function(){
  const ids=['Physical Defense','VS Slash','Slash Dmg Negation'];
  const inputs=ids.map(id=>{
   const e=document.getElementById(id);
   return{id,value:e?.value,valid:e?.checkValidity?.(),disabled:e?.disabled,
    label:(e?.parentElement?.parentElement?.textContent||'').trim().slice(0,100)};
  });
  const text=document.body?.innerText||'';
  const idx=text.indexOf('Enemy Def/Neg');
  const panel=idx>=0?text.slice(idx,idx+300):'MISSING';
  const renderedOutputBeforeClick=text.includes('DPS Paired\n1H R1 1');
  return{inputs,panel,renderedOutputBeforeClick};
 });
 if(!pre.inputs.some(x=>x.id==='Physical Defense'&&x.value==='100'&&x.valid===true)||
   !pre.inputs.some(x=>x.id==='VS Slash'&&x.value==='100'&&x.valid===true&&
     x.label.includes('Slash Def.'))||
   !pre.inputs.some(x=>x.id==='Slash Dmg Negation'&&Number(x.value)===0.5&&x.valid===true&&x.label.includes('Slash Neg.')))
  throw Error('Not a verified source enemy Slash negation raw=0.5, Slash defense 100, generic Physical100 scene '+JSON.stringify(pre));
 if(pre.renderedOutputBeforeClick)
  throw Error('Result table already rendered before fresh negation-sensitivity Show Table click');
 const show=await button('Show Table');
 if(!show.ok)throw Error('Fresh negation-sensitivity first Show Table click unavailable '+JSON.stringify(show));
 await sleep(1300);
 const site=await page(capture);
 if(site.version!=='Elden Ring Version: v1.17')
  throw Error('Site version changed between input and result');
 const chosen=site.controlLabels.filter(x=>actions.includes(x));
 if(chosen.length!==4||!actions.every(x=>chosen.includes(x)))
  throw Error('Exact source move list not all visible after results '+JSON.stringify(chosen));
 const result=await page(function(){
  const line=(document.body?.innerText||'').split('\n').map(x=>x.trim()).filter(Boolean);
  const i=line.lastIndexOf('Uchigatana');
  const row=i>=0?line.slice(i,i+24):[];
  const ids=['Physical Defense','VS Slash','Slash Dmg Negation'];
  return{row,context:line.slice(Math.max(0,i-24),i),
   finalControls:ids.map(id=>({id,value:document.getElementById(id)?.value}))};
 });
 if(result.row[0]!=='Uchigatana'||result.row[1]!=='Katana'||
   result.row[2]!=='Standard'||result.row[9]!=='376')
  throw Error('Source negation-sensitivity result is not Uchigatana Standard AR376 '+JSON.stringify(result.row));
 const hits=[12,14,16,18].map(i=>Number(result.row[i]));
 if(hits.some(n=>!Number.isSafeInteger(n)||n<0||n>10000))
  throw Error('Site did not expose four parseable hits '+JSON.stringify(result.row));
 if(!result.finalControls.some(x=>x.id==='VS Slash'&&x.value==='100')||
  !result.finalControls.some(x=>x.id==='Physical Defense'&&x.value==='100')||
  !result.finalControls.some(x=>x.id==='Slash Dmg Negation'&&Number(x.value)===0.5))
  throw Error('Source Slash negation raw0.5 or Slash100 lost after first render '+JSON.stringify(result.finalControls));
 return{
  status:'FRESH_CHROMIUM_FIRST_TABLE_SLASH_NEGATION_RAW_0_5_HITS_CAPTURED',
  stats,weaponConfirmed:weapon.ok,selectedMoves:selected,
  inputBeforeFirstTable:pre,negationInputChange:negationChanged,
  sourceVersion:site.version,clickedFirstShowTable:show.ok,
  tableBeforeClick:false,visibleReferenceHits:hits,
  afterFirstTable:result,
  sourceReferenceOnly:true,gameClientParityCertified:false,
  note:'Four source website hit values with actual enemy Slash Negation raw 0.5, Slash Def 100, generic Physical Def 100, entered BEFORE FIRST Show Table in new Chrome profile. The UI does not prove whether 0.5 means 50%, 0.5 percentage points or another normalized unit, and cannot certify game-client hits or source calculation wiring.'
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
  limitation:'New Chrome profile, actual Slash Dmg Negation raw input 0.5 before FIRST Show Table, not game-client parity or percent normalization proof'};
 await mkdir(resolve('.audit'),{recursive:true});
 const filename=resolve('.audit/v117-fresh-slash-neg-0p5-'+task+'-pass-'+pass+'.json');
 await writeFile(filename,JSON.stringify(record,null,2)+'\n');
 console.log('[V117 FRESH SLASH NEGATION RAW 0P5 FOUR SITE HITS] '+JSON.stringify(record).slice(0,19500));
 console.log('[V117 FRESH SLASH NEGATION RAW 0P5 STATUS] '+JSON.stringify({task,pass,status:analysis.status||analysis.rows?.map(x=>x.status)}));
}
try{await main()}finally{
 try{ws?.close()}catch{}try{chrome?.kill('SIGTERM')}catch{}
 await sleep(300);if(chrome?.exitCode===null)try{chrome.kill('SIGKILL')}catch{}
 if(profile)await rm(profile,{recursive:true,force:true}).catch(()=>{});
}
