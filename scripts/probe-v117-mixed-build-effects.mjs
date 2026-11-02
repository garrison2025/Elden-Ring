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
const task='build',pass=Number(process.env.V117_COMBINED_EFFECT_PASS);
if(![1,2].includes(pass))throw Error('Need two separate passes');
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
async function build(){
 const initial=await page(capture);
 const rune=await choose({placeholder:'Select equipped Great Rune...',name:"Godrick's Great Rune",type:'single'});
 const tear=await choose({placeholder:'Search equipped Crystal Tears for Physick...',name:'Intelligence-knot Crystal Tear'});
 const talisman=await choose({placeholder:'Search equipped talismans...',name:'Starscourge Heirloom'});
 if(!rune.ok||!tear.ok||!talisman.ok)
  throw Error('Unable to genuinely equip one talisman + Rune + Physick '+
   JSON.stringify({rune,tear,talisman}).slice(0,7000));
 const controls=['activate-rune','activate-physick'];
 const targetConfigs=[{rune:false,physick:false},{rune:false,physick:true},
  {rune:true,physick:false},{rune:true,physick:true}];
 const fields=['finalvigor','finalmind','finalendurance','finalstrength','finaldexterity',
  'finalintelligence','finalfaith','finalarcane','HP','FP','Stamina','Equip Load',
  'Physical Defense','Magic Defense'];
 const results=[];
 const read=()=>page(function(fields,controls){
  const out=Object.fromEntries(fields.map(id=>[id,document.getElementById(id)?.value??null]));
  return{values:out,checks:Object.fromEntries(controls.map(id=>[id,document.getElementById(id)?.checked])),
   siteVersion:document.body?.innerText.match(/Elden Ring Version:[^\n]*/)?.[0],
   fullTextTail:document.body?.innerText.slice(-1800)};
 },fields,controls);
 const ensure=async(id,desired)=>{
  for(let attempt=0;attempt<5;attempt++){
   const before=await read();if(before.checks[id]===desired)return true;
   const pos=await page(function(id){
    const e=document.getElementById(id);
    if(!e)return{found:false};
    const el=e.closest('.p-checkbox')||e.parentElement?.parentElement||e;
    el.scrollIntoView({block:'center',behavior:'instant'});
    const r=el.getBoundingClientRect();return{found:true,x:r.left+r.width/2,y:r.top+r.height/2,
     width:innerWidth,height:innerHeight,html:el.outerHTML.slice(0,300)};
   },id);
   if(!pos.found||!await pointer(pos))return false;
   await sleep(300);
  }
  return false;
 };
 for(const c of targetConfigs){
  if(!await ensure('activate-rune',c.rune)||!await ensure('activate-physick',c.physick))
   throw Error('Cannot configure exact activated Rune/Physick target state '+JSON.stringify(c));
  const output=await read();
  if(output.siteVersion!=='Elden Ring Version: v1.17'||
   output.checks['activate-rune']!==c.rune||
   output.checks['activate-physick']!==c.physick||
   fields.some(x=>output.values[x]===null))
   throw Error('Fail shut on missing reference effective fields '+JSON.stringify({c,output}));
  results.push({target:c,...output});
 }
 return{scenario:'Tarnished.dev v1.17 Wretch 10 all base stats + one Starscourge Heirloom + Godrick Rune + Intelligence-knot tear; 4 actual switch states',
  initialVersion:initial.version,rune:{name:rune.name,selected:rune.selected},tear:{name:tear.name,selected:tear.selected},
  talisman:{name:talisman.name,selected:talisman.selected},rows:results,
  status:'FOUR_GENUINE_THREE_CATEGORY_EFFECT_STACK_STATES_OBSERVED'};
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
 const analysis=await build();
 const record={task,pass,version:baseline.version,reference:'Tarnished.dev PUBLIC v1.17',analysis,
  limitation:'Browser observation only; independent numerical parity requires same-input model and source proof'};
 await mkdir(resolve('.audit'),{recursive:true});
 const filename=resolve('.audit/v117-three-category-effects-'+task+'-pass-'+pass+'.json');
 await writeFile(filename,JSON.stringify(record,null,2)+'\n');
 console.log('[LIVE V117 MULTI CATEGORY BUILD RESULT] '+JSON.stringify(record).slice(0,19500));
 console.log('[LIVE V117 MULTI CATEGORY BUILD STATUS] '+JSON.stringify({task,pass,status:analysis.status||analysis.rows?.map(x=>x.status)}));
}
try{await main()}finally{
 try{ws?.close()}catch{}try{chrome?.kill('SIGTERM')}catch{}
 await sleep(300);if(chrome?.exitCode===null)try{chrome.kill('SIGKILL')}catch{}
 if(profile)await rm(profile,{recursive:true,force:true}).catch(()=>{});
}
