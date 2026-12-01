/**
 * Offline, repeatable browser smoke of seven generated source-attributed keyword hubs.
 * All page behavior and 375px viewports are checked without downloading external datasets.
 * No external API, telemetry, secrets, CDN or paid dependency.
 */
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {resolve,join,sep,extname} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
import {waitForChromePage} from './browser-cdp-startup.mjs';
const root=resolve('dist'),sleep=n=>new Promise(r=>setTimeout(r,n));
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');let file=decodeURIComponent(url.pathname).replace(/^\/+/, '');
  if(!file||file.endsWith('/'))file+='index.html';
  const full=resolve(root,file);if(!full.startsWith(root+sep))throw Error('Unsafe path');
  const body=await readFile(full);
  const type={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'}[extname(full)];
  res.writeHead(200,{'Content-Type':type||'application/octet-stream','Cache-Control':'no-store'});res.end(body);
 }catch{res.writeHead(404);res.end('Not found');}
});
await new Promise((yes,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',yes);});
const origin='http://127.0.0.1:'+server.address().port;
const executable=process.env.CHROME_BIN||['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser'].find(existsSync);
assert.ok(executable,'Chrome/Chromium required for local lab');
const profile=await mkdtemp(join(tmpdir(),'elden-vitals-'));
const child=spawn(executable,['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--disable-background-networking','--disable-extensions','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--remote-allow-origins=*','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
let ws=null,serial=0;const pending=new Map();
const vitalsSource="(()=>{const m=window.__lab={lcp:null,cls:0,inp:null,events:0,unsupported:[]};const obs=(type,cb,opts={})=>{try{if(!PerformanceObserver.supportedEntryTypes.includes(type)){m.unsupported.push(type);return;}new PerformanceObserver(list=>list.getEntries().forEach(cb)).observe({type,buffered:true,...opts});}catch{m.unsupported.push(type)}};obs('largest-contentful-paint',e=>m.lcp=e.startTime);obs('layout-shift',e=>{if(!e.hadRecentInput)m.cls+=e.value});obs('event',e=>{if(e.interactionId>0){m.events++;m.inp=Math.max(m.inp||0,e.duration)}},{durationThreshold:16});})();";
function send(method,params={}){return new Promise((yes,no)=>{const id=++serial;const timer=setTimeout(()=>{pending.delete(id);no(Error('CDP timeout '+method))},18000);pending.set(id,{yes,no,timer});ws.send(JSON.stringify({id,method,params}));});}
async function evalJs(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error('Browser eval failed '+(r.exceptionDetails.text||''));return r.result?.value;}
async function nav(path){const target=new URL(path,origin);await send('Page.navigate',{url:target.href});for(let i=0;i<120;i++){if(await evalJs('document.readyState==="complete"&&location.pathname==='+JSON.stringify(target.pathname)+'&&location.search==='+JSON.stringify(target.search)))return;await sleep(100);}throw Error('Page load timeout '+path);}
async function click(selector){const coords=await evalJs('(()=>{const el=document.querySelector('+JSON.stringify(selector)+');if(!el)return null;el.scrollIntoView({block:"center",behavior:"instant"});const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()');assert.ok(coords,'Missing click target '+selector);for(const [type,button,clickCount] of [['mouseMoved','none',0],['mousePressed','left',1],['mouseReleased','left',1]])await send('Input.dispatchMouseEvent',{type,...coords,button,clickCount});}
try{
 const endpoint=await waitForChromePage({profile,readText:readFile,request:fetch,getExitReason:()=>child.exitCode!==null?'Chrome exited '+child.exitCode:null});
 ws=new WebSocket(endpoint);await new Promise((yes,no)=>{const id=setTimeout(()=>no(Error('CDP connection timeout')),10000);ws.addEventListener('open',()=>{clearTimeout(id);yes()},{once:true});ws.addEventListener('error',()=>{clearTimeout(id);no(Error('CDP connection error'))},{once:true});});
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);const p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);m.error?p.no(Error(m.error.message)):p.yes(m.result)});
 await send('Page.enable');await send('Runtime.enable');await send('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1,mobile:true});await send('Page.addScriptToEvaluateOnNewDocument',{source:vitalsSource});
 const paths=['/weapons/','/armor/','/talismans/','/spells/','/great-runes/','/builds/','/spell-scaling-calculator/'];
 const checks=[];
 let weaponHandoff=null,spellHandoff=null;
 for(const path of paths){
  await nav(path);await sleep(550);
  const h1=await evalJs('document.querySelector("h1")?.textContent||""');
  assert.match(h1,/Elden Ring/i,'Missing unique real-user H1 '+path);
  assert.equal(await evalJs('document.querySelectorAll("link[rel=canonical]").length'),0,
   'Preview must remain noindex with no canonical '+path);
  if(path==='/weapons/'){
   assert.equal(await evalJs('document.querySelectorAll(".hub-table tbody tr").length>10'),true);
   await evalJs('document.getElementById("hub-weapon-load").click()');
   for(let i=0;i<80;i++){if(await evalJs('document.getElementById("hub-weapon-list")?.querySelectorAll("tbody tr").length>0'))break;await sleep(120);}
   const loaded=await evalJs('document.querySelectorAll("#hub-weapon-list tbody tr").length');
   assert.ok(loaded>0&&loaded<=50,'Weapon catalog must load actual local source');
   await evalJs('(()=>{const el=document.getElementById("hub-weapon-query");el.value="Uchigatana";el.dispatchEvent(new Event("input",{bubbles:true}));})()');
   assert.match(await evalJs('document.getElementById("hub-weapon-status").textContent'),/matching entries/);
   assert.ok(await evalJs('document.getElementById("hub-weapon-sort")!==null'));
   assert.equal(await evalJs('document.getElementById("hub-weapon-usable").checked'),false);
   await evalJs('(()=>{const a=document.getElementById("hub-weapon-usable");a.checked=true;a.dispatchEvent(new Event("change",{bubbles:true}));})()');
   assert.match(await evalJs('document.getElementById("hub-weapon-status").textContent'),/matching entries/);
   await evalJs('(()=>{for(const [id,value] of [["hub-weapon-str","11"],["hub-weapon-dex","15"]]){const el=document.getElementById(id);el.value=value;el.dispatchEvent(new Event("input",{bubbles:true}));}})()');
   assert.ok(await evalJs('document.querySelectorAll("#hub-weapon-list tbody tr").length')>=1,'Stat-eligible Uchigatana should remain visible');
   weaponHandoff=await evalJs('document.querySelector("#hub-weapon-list tbody tr td:last-child a")?.getAttribute("href")');
   assert.ok(weaponHandoff?.startsWith('../weapon-ar-calculator/?'),'Actual catalog weapon AR handoff');
   const wParams=new URL(weaponHandoff,origin+'/weapons/').searchParams;
   assert.equal(wParams.get('weapon'),'Uchigatana');
   assert.equal(wParams.get('player'),'11,15,10,10,10','Only explicitly entered five attributes forwarded');
   assert.equal(wParams.has('upgrade'),false);
   assert.equal(wParams.has('variant'),false);
   await evalJs('(()=>{const el=document.getElementById("hub-weapon-max-weight");el.value="1";el.dispatchEvent(new Event("input",{bubbles:true}));})()');
   assert.equal(await evalJs('document.querySelectorAll("#hub-weapon-list tbody tr").length'),0,'Weight filter must exclude over-budget weapons');
  }else if(path==='/armor/'){
   assert.equal(await evalJs('document.getElementById("hub-armor-load").disabled'),false);
   assert.equal(await evalJs('document.getElementById("hub-armor-query").disabled'),true);
   assert.equal(await evalJs('document.querySelectorAll(".hub-table tbody tr").length'),10);
   // Do NOT auto-download the off-site 568 armor file during test or page load.
  }else if(path==='/talismans/'){
   assert.equal(await evalJs('document.querySelectorAll("[data-hub-talisman]").length'),14);
   await evalJs('(()=>{const x=document.getElementById("hub-talisman-query");x.value="Radagon";x.dispatchEvent(new Event("input",{bubbles:true}));})()');
   assert.equal(await evalJs('document.querySelectorAll("[data-hub-talisman]:not([hidden])").length'),2);
   assert.equal(await evalJs('document.getElementById("hub-talisman-roster-query").disabled'),true,
    'Historical third-party roster must remain opt-in');
   assert.equal(await evalJs('document.getElementById("hub-talisman-roster-load").disabled'),false);
   assert.equal(await evalJs('document.querySelectorAll("#hub-talisman-compare-a option").length'),14);
   assert.equal(await evalJs('document.querySelectorAll("#hub-talisman-compare-output tbody tr").length'),14,
    'Talisman comparison must expose eight source-attribute rows and six separate site readings');
   await evalJs('(()=>{const b=document.getElementById("hub-talisman-compare-b");b.value="Two Fingers Heirloom";b.dispatchEvent(new Event("change",{bubbles:true}));})()');
   assert.match(await evalJs('document.getElementById("hub-talisman-compare-status").textContent'),/SEPARATE site-observed Wretch-10/);
   assert.match(await evalJs('document.getElementById("hub-talisman-compare-output").textContent'),/STR independent stat change/);
   assert.equal(await evalJs('document.getElementById("hub-talisman-roster-query").disabled'),true,
    'Reference comparison must not trigger an external historical talisman download');
   await evalJs('(()=>{const b=document.getElementById("hub-talisman-compare-b");b.value=document.getElementById("hub-talisman-compare-a").value;b.dispatchEvent(new Event("change",{bubbles:true}));})()');
   assert.equal(await evalJs('document.querySelectorAll("#hub-talisman-compare-output tbody tr").length'),0,
    'Identical isolated selections must not be reported as a comparison');
  }else if(path==='/spells/'){
   assert.equal(await evalJs('document.querySelectorAll("#hub-spell-name option").length'),7);
   await evalJs('(()=>{const x=document.getElementById("hub-spell-name");x.value="Comet";x.dispatchEvent(new Event("change",{bubbles:true}));})()');
   assert.match(await evalJs('document.getElementById("hub-spell-result").textContent'),/4 complete casts from 100 FP/);
   spellHandoff=await evalJs('document.getElementById("hub-spell-open-model")?.getAttribute("href")');
   assert.equal(new URL(spellHandoff,origin+'/spells/').searchParams.get('spell'),'Comet');
   assert.equal(new URL(spellHandoff,origin+'/spells/').searchParams.has('fp'),false);
   assert.equal(await evalJs('document.getElementById("hub-spell-roster-query").disabled'),true);
   assert.equal(await evalJs('document.getElementById("hub-spell-roster-load").disabled'),false);
   assert.equal(await evalJs('document.querySelectorAll("#hub-spell-roster-list tbody tr").length'),0,
    '169 historical third-party rows may not be downloaded without a click');
  }else if(path==='/great-runes/'){
   assert.equal(await evalJs('document.querySelectorAll("[data-rune-stat]").length'),8);
   assert.match(await evalJs('document.getElementById("hub-rune-output").textContent'),/Rune Arc inactive/);
   await evalJs('(()=>{const x=document.getElementById("hub-rune-active");x.checked=true;x.dispatchEvent(new Event("change",{bubbles:true}));})()');
   assert.match(await evalJs('document.getElementById("hub-rune-output").textContent'),/Godrick active: VIG 20 → 25/);
  }else if(path==='/builds/'){
   assert.equal(await evalJs('document.querySelectorAll(".hub-plan").length'),7);
   await evalJs('(()=>{const x=document.getElementById("hub-build-query");x.value="Strength";x.dispatchEvent(new Event("input",{bubbles:true}));})()');
   assert.ok(await evalJs('document.querySelectorAll(".hub-plan:not([hidden])").length')>=1);
  }else if(path==='/spell-scaling-calculator/'){
   assert.match(await evalJs('document.getElementById("hub-seal-result").textContent'),/\+20%/);
   await evalJs('(()=>{const x=document.getElementById("hub-seal-b");x.value="200";x.dispatchEvent(new Event("input",{bubbles:true}));})()');
   assert.match(await evalJs('document.getElementById("hub-seal-result").textContent'),/0% relative/);
   assert.equal(await evalJs('document.getElementById("hub-v117-catalyst-source").disabled'),true,
    '16 MB pinned source must not be requested before user opens local catalog');
   assert.equal(await evalJs('document.getElementById("hub-v117-catalyst-calc").disabled'),true,
    'Source scaling calculator must not be enabled without an explicit source load');
   assert.equal(await evalJs('document.getElementById("hub-v117-catalyst-result").textContent'),'',
    'No source scaling result can appear on first visit');
   assert.equal(await evalJs('document.getElementById("hub-catalyst-pick").disabled'),true);
   assert.equal(await evalJs('document.querySelectorAll("#hub-catalyst-results tbody tr").length'),0);
   await evalJs('document.getElementById("hub-catalyst-load").click()');
   for(let i=0;i<90;i++){
    if(await evalJs('document.querySelectorAll("#hub-catalyst-results tbody tr").length')===32)break;
    await sleep(120);
   }
   assert.equal(await evalJs('document.querySelectorAll("#hub-catalyst-results tbody tr").length'),32);
   assert.equal(await evalJs('document.getElementById("hub-v117-catalyst-source").disabled'),false,
    'Validated first-party catalog allows user to explicitly fetch pinned public v1.17 source');
   assert.ok(await evalJs('document.querySelectorAll("#hub-v117-catalyst-a option").length')>2);
   assert.equal(await evalJs('document.getElementById("hub-v117-catalyst-calc").disabled'),true,
    'No source math may run until pinned JSON is user-loaded');
   assert.match(await evalJs('document.getElementById("hub-v117-catalyst-status").textContent'),/opt in|opt-in|Opt in/i);
   assert.match(await evalJs('document.getElementById("hub-catalyst-status").textContent'),/12 seals.*20 staffs/);
   await evalJs('(()=>{const q=document.getElementById("hub-catalyst-pick");q.value=[...q.options].find(x=>x.textContent==="Finger Seal").value;q.dispatchEvent(new Event("change",{bubbles:true}));document.getElementById("hub-catalyst-apply-a").click()})()');
   assert.equal(await evalJs('document.getElementById("hub-seal-name-a").value'),'Finger Seal');
   assert.equal(await evalJs('document.getElementById("hub-seal-a").value'),'');
   assert.equal(await evalJs('document.getElementById("hub-seal-b").value'),'');
   assert.match(await evalJs('document.getElementById("hub-seal-result").textContent'),/Missing values cannot be treated as zero/);
   await evalJs('(()=>{const k=document.getElementById("hub-catalyst-fai");k.value="40";k.dispatchEvent(new Event("input",{bubbles:true}));})()');
   assert.equal(await evalJs('[...document.querySelectorAll("#hub-catalyst-results tbody tr")].find(r=>r.textContent.includes("Erdtree Seal"))?.textContent.includes("Source requirements met")'),true);
   await evalJs('(()=>{const k=document.getElementById("hub-catalyst-int");k.value="";k.dispatchEvent(new Event("input",{bubbles:true}));})()');
   assert.equal(await evalJs('document.querySelectorAll("#hub-catalyst-results tbody tr").length'),0);
   assert.equal(await evalJs('document.getElementById("hub-catalyst-pick").disabled'),true);
   assert.equal(await evalJs('document.getElementById("hub-v117-catalyst-a").disabled'),true,
    'Malformed attributes must clear all source-derived candidate choices');
   assert.equal(await evalJs('document.getElementById("hub-v117-catalyst-result").textContent'),'');
  }
  const viewport=await evalJs('({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,inner:innerWidth})');
  assert.ok(viewport.client>=365&&viewport.client<=400&&viewport.scroll<=viewport.client+5,
   'Mobile keyword hub document overflow: '+path+' '+JSON.stringify(viewport));
  checks.push({path,h1,viewport});console.log('[KEYWORD HUB SMOKE] '+JSON.stringify(checks.at(-1)));
 }
 // Verify both user-chosen destinations are preselected without auto-fetching
 // the historical source or asserting current-game combat parity.
 await nav('/weapon-ar-calculator/'+new URL(weaponHandoff,origin+'/weapons/').search);
 assert.match(await evalJs('document.getElementById("qar-incoming-context").textContent'),/Requested Uchigatana/);
 assert.match(await evalJs('document.getElementById("qar-incoming-context").textContent'),/11 \/ 15 \/ 10 \/ 10 \/ 10/);
 assert.equal(await evalJs('document.getElementById("qar-workspace").hidden'),true);
 assert.equal(await evalJs('document.getElementById("qar-load-source").disabled'),false);
 assert.equal(await evalJs('document.getElementById("qar-str").value'),'11');
 await nav('/spell-calculator/'+new URL(spellHandoff,origin+'/spells/').search);
 assert.equal(await evalJs('document.getElementById("spell-math-spell").value'),'Comet');
 assert.match(await evalJs('document.getElementById("spell-model-handoff-status").textContent'),/Selected Comet from the Spells FP page/);
 assert.equal(await evalJs('document.getElementById("spell-math-damage").textContent'),'—');
 assert.equal(await evalJs('document.getElementById("spell-load-math").disabled'),false);
 await nav('/spell-calculator/?spell=Black%20Flame');
 assert.equal(await evalJs('document.getElementById("spell-math-spell").value'),'Glintstone Pebble');
 assert.match(await evalJs('document.getElementById("spell-model-handoff-status").textContent'),/Invalid or unsupported spell/);
 await nav('/spell-calculator/?spell=Comet&spell=Night%20Comet');
 assert.match(await evalJs('document.getElementById("spell-model-handoff-status").textContent'),/Invalid or unsupported spell/);
 console.log('[SEO TOOL HANDOFF BROWSER] weapon and five attributes prefilled; Comet preselected; bad spell rejected; no source auto-fetch.');
 // SEO task chain: select TWO actual catalog records over separate filters,
 // pass only source names and edited stats into the existing Compare UI.
 await nav('/weapons/');
 await evalJs('document.getElementById("hub-weapon-load").click()');
 for(let i=0;i<80;i++){
  if(await evalJs('document.querySelectorAll("#hub-weapon-list input[data-compare-weapon-id]").length')>0)break;
  await sleep(125);
 }
 assert.equal(await evalJs('document.getElementById("hub-weapon-compare-open").disabled'),true);
 for(const name of ['Uchigatana','Claymore']){
  await evalJs('(()=>{const q=document.getElementById("hub-weapon-query");q.value='+JSON.stringify(name)+';q.dispatchEvent(new Event("input",{bubbles:true}));})()');
  assert.equal(await evalJs('document.querySelectorAll("#hub-weapon-list input[data-compare-weapon-id]").length'),1);
  await evalJs('(()=>{const cb=document.querySelector("#hub-weapon-list input[data-compare-weapon-id]");cb.checked=true;cb.dispatchEvent(new Event("change",{bubbles:true}));})()');
 }
 assert.match(await evalJs('document.getElementById("hub-weapon-compare-status").textContent'),/2 of 4 source weapons selected/);
 assert.equal(await evalJs('document.getElementById("hub-weapon-compare-open").disabled'),false);
 await evalJs('(()=>{const x=document.getElementById("hub-weapon-str");x.value="20";x.dispatchEvent(new Event("input",{bubbles:true}));})()');
 await evalJs('document.getElementById("hub-weapon-compare-open").click()');
 // Navigation completion alone does not imply the deferred compare module has rendered its inputs.
 for(let i=0;i<120;i++){if(await evalJs('location.pathname==="/weapon-compare/"&&document.readyState==="complete"&&document.querySelectorAll("#wc-cards input[type=text]").length===2'))break;await sleep(100);}
 assert.equal(await evalJs('location.pathname'),'/weapon-compare/');
 const compareParams=new URLSearchParams(await evalJs('location.search'));
 assert.deepEqual(compareParams.getAll('candidate'),['Uchigatana','Claymore']);
 assert.equal(compareParams.get('player'),'20,10,10,10,10');
 assert.equal(compareParams.has('upgrade'),false);
 assert.equal(compareParams.has('affinity'),false);
 assert.equal(await evalJs('document.getElementById("wc-load-source").disabled'),false);
 assert.equal(await evalJs('document.getElementById("wc-output").hidden'),true);
 assert.deepEqual(await evalJs('[...document.querySelectorAll("#wc-cards input[type=text]")].map(x=>x.value)'),
  ['Uchigatana','Claymore']);
 assert.equal(await evalJs('document.getElementById("wc-str").value'),'20');
 assert.match(await evalJs('document.getElementById("wc-prefill-note").textContent'),/No affinity, upgrade level or AR was transferred/);
 await nav('/weapon-compare/?prefill=1&candidate=Uchigatana&candidate=Uchigatana');
 assert.match(await evalJs('document.getElementById("wc-prefill-note").textContent'),/Candidate URL rejected/);
 assert.deepEqual(await evalJs('[...document.querySelectorAll("#wc-cards input[type=text]")].map(x=>x.value)'),['','']);
 await nav('/builds/');
 const planHref=await evalJs('document.querySelector("#builds-browse .hub-plan a[href*=build-planner]")?.getAttribute("href")');
 assert.ok(planHref,'Build example must offer a real planner link');
 assert.equal(await evalJs('document.querySelectorAll("#builds-browse .hub-plan a[href*=build-planner]").length'),7);
 assert.equal(planHref,'../build-planner/','Static preset exposes clean canonical link');
 const presetHref=await evalJs('document.querySelector("#builds-browse .hub-plan a[data-state-href]").dataset.stateHref');
 assert.ok(new URL(presetHref,origin+'/builds/').searchParams.has('stats'));
 await click('#builds-browse .hub-plan a[data-state-href]');
 for(let i=0;i<120;i++){if(await evalJs('document.readyState==="complete"&&location.pathname==="/build-planner/"&&location.search.includes("stats=")'))break;await sleep(100);}
 assert.equal(await evalJs('location.pathname'),'/build-planner/');
 assert.ok(await evalJs('location.search.includes("stats=")'),'Real user click transfers preset state');
 assert.equal(await evalJs('document.getElementById("origin").value'),'Wretch');
 assert.deepEqual(await evalJs('[...document.querySelectorAll("#stat-grid [data-stat]")].map(x=>Number(x.value))'),
  [15,10,10,15,10,10,10,10]);
 console.log('[SEO COMPARE/BUILD BROWSER] sourced Uchigatana+Claymore, player input, no assumed upgrades or source auto-fetch, duplicate-rejected and Wretch 11 restored.');
 const spellLink=await evalJs('document.getElementById("build-spells-link").getAttribute("href")');
 const catalystLink=await evalJs('document.getElementById("build-catalyst-link").getAttribute("href")');
 assert.ok(catalystLink,'Build must provide explicit catalyst eligibility workflow');
 const cp=new URL(catalystLink,origin+'/build-planner/').searchParams;
 assert.equal(cp.get('origin'),'Wretch');
 assert.equal(cp.get('stats'),'15,10,10,15,10,10,10,10');
 await nav('/spell-scaling-calculator/'+new URL(catalystLink,origin+'/build-planner/').search);
 assert.deepEqual(await evalJs('["str","dex","int","fai","arc"].map(k=>document.getElementById("hub-catalyst-"+k).value)'),
  ['15','10','10','10','10']);
 assert.equal(await evalJs('document.getElementById("hub-seal-a").value'),'');
 assert.equal(await evalJs('document.getElementById("hub-seal-b").value'),'');
 assert.equal(await evalJs('document.querySelectorAll("#hub-catalyst-results tbody tr").length'),0);
 assert.match(await evalJs('document.getElementById("hub-catalyst-build-context").textContent'),/Build imported: Wretch/);
 const cr=await evalJs('document.getElementById("hub-catalyst-build-return").getAttribute("href")');
 assert.equal(new URL(cr).searchParams.get('stats'),'15,10,10,15,10,10,10,10');
 await nav('/spell-scaling-calculator/?origin=Samurai&stats=30,11,21,12,30,9,8,7');
 assert.match(await evalJs('document.getElementById("hub-catalyst-build-context").textContent'),/Invalid Build link ignored/);
 assert.equal(await evalJs('document.getElementById("hub-catalyst-build-return").hidden'),true);

 assert.ok(spellLink,'Build must provide explicit incantation workflow');
 const spellParams=new URL(spellLink,origin+'/build-planner/').searchParams;
 assert.equal(spellParams.get('origin'),'Wretch');
 assert.equal(spellParams.get('stats'),'15,10,10,15,10,10,10,10');
 await nav('/spells/'+new URL(spellLink,origin+'/build-planner/').search);
 assert.equal(await evalJs('document.getElementById("hub-spell-roster-type").value'),'incantations');
 assert.equal(await evalJs('document.getElementById("hub-spell-roster-castable").checked'),true);
 assert.deepEqual(await evalJs('["int","fai","arc"].map(s=>document.getElementById("hub-spell-roster-"+s).value)'),['10','10','10']);
 assert.match(await evalJs('document.getElementById("hub-spell-build-context").textContent'),/Build imported: Wretch/);
 assert.equal(await evalJs('document.querySelectorAll("#hub-spell-roster-list tbody tr").length'),0);
 assert.equal(await evalJs('document.getElementById("hub-spell-roster-load").disabled'),false);
 const returnHref=await evalJs('document.getElementById("hub-spell-build-return").getAttribute("href")');
 assert.equal(new URL(returnHref).searchParams.get('stats'),'15,10,10,15,10,10,10,10');
 await nav('/spells/?origin=Samurai&stats=30,11,21,12,30,9,8,7');
 assert.match(await evalJs('document.getElementById("hub-spell-build-context").textContent'),/Invalid Build link/);
 assert.equal(await evalJs('document.getElementById("hub-spell-build-return").hidden'),true);
 console.log('[BUILD / INCANTATION BROWSER] exact stats preserved, historical requirements filter scoped, no third-party prefetch, invalid link blocked.');

 await mkdir('.audit',{recursive:true});
 await writeFile('.audit/keyword-hub-smoke.json',JSON.stringify({scope:'Local Chromium mobile 375px, seven browser journeys, source-limited and preview-noindex; no external datasets fetched',revision:process.env.GITHUB_SHA||null,checkedAt:new Date().toISOString(),checks},null,2)+'\n');
 console.log('[KEYWORD HUB SMOKE] PASS: all seven mobile keyword hubs, user-visible workflows and no overflowing document.');
}catch(e){console.error('[MOBILE VITALS LAB] FAIL '+(e.stack||e));process.exitCode=1;}
finally{for(const p of pending.values()){clearTimeout(p.timer);p.no(Error('Browser shutting down'))}pending.clear();try{ws?.close()}catch{}if(child.exitCode===null)child.kill('SIGTERM');await sleep(400);if(child.exitCode===null)child.kill('SIGKILL');server.close();await rm(profile,{recursive:true,force:true}).catch(()=>{});}
