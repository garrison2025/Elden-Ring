/**
 * Offline, repeatable Chromium MOBILE LAB observations: NOT GSC/CrUX field CWV.
 * INP is a single synthetic click, null if Event Timing does not supply it.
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
const live=process.env.AUDIT_LIVE_ORIGIN==='https://eldenringcalculator.com';
const origin=live?'https://eldenringcalculator.com':'http://127.0.0.1:'+server.address().port;
const executable=process.env.CHROME_BIN||['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser'].find(existsSync);
assert.ok(executable,'Chrome/Chromium required for local lab');
const profile=await mkdtemp(join(tmpdir(),'elden-vitals-'));
const child=spawn(executable,['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--disable-background-networking','--disable-extensions','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--remote-allow-origins=*','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
let ws=null,serial=0;const pending=new Map(),blockedExternal=new Set(),interceptionErrors=[];
const vitalsSource="(()=>{const m=window.__lab={lcp:null,cls:0,inp:null,events:0,unsupported:[]};const obs=(type,cb,opts={})=>{try{if(!PerformanceObserver.supportedEntryTypes.includes(type)){m.unsupported.push(type);return;}new PerformanceObserver(list=>list.getEntries().forEach(cb)).observe({type,buffered:true,...opts});}catch{m.unsupported.push(type)}};obs('largest-contentful-paint',e=>m.lcp=e.startTime);obs('layout-shift',e=>{if(!e.hadRecentInput)m.cls+=e.value});obs('event',e=>{if(e.interactionId>0){m.events++;m.inp=Math.max(m.inp||0,e.duration)}},{durationThreshold:16});})();";
function send(method,params={}){return new Promise((yes,no)=>{const id=++serial;const timer=setTimeout(()=>{pending.delete(id);no(Error('CDP timeout '+method))},18000);pending.set(id,{yes,no,timer});ws.send(JSON.stringify({id,method,params}));});}
async function evalJs(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error('Browser eval failed '+(r.exceptionDetails.text||''));return r.result?.value;}
async function nav(path){await send('Page.navigate',{url:origin+path});for(let i=0;i<120;i++){if(await evalJs('document.readyState==="complete"&&location.pathname==='+JSON.stringify(path)))return;await sleep(100);}throw Error('Page load timeout '+path);}
async function click(selector){const coords=await evalJs('(()=>{const el=document.querySelector('+JSON.stringify(selector)+');if(!el)return null;el.scrollIntoView({block:"center",behavior:"instant"});const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()');assert.ok(coords,'Missing click target '+selector);for(const [type,button,clickCount] of [['mouseMoved','none',0],['mousePressed','left',1],['mouseReleased','left',1]])await send('Input.dispatchMouseEvent',{type,...coords,button,clickCount});}
try{
 const endpoint=await waitForChromePage({profile,readText:readFile,request:fetch,getExitReason:()=>child.exitCode!==null?'Chrome exited '+child.exitCode:null});
 ws=new WebSocket(endpoint);await new Promise((yes,no)=>{const id=setTimeout(()=>no(Error('CDP connection timeout')),10000);ws.addEventListener('open',()=>{clearTimeout(id);yes()},{once:true});ws.addEventListener('error',()=>{clearTimeout(id);no(Error('CDP connection error'))},{once:true});});
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Fetch.requestPaused'){const {requestId,request}=m.params;const u=new URL(request.url);const allowed=u.origin===origin;if(!allowed)blockedExternal.add(u.origin);void send(allowed?'Fetch.continueRequest':'Fetch.failRequest',allowed?{requestId}:{requestId,errorReason:'BlockedByClient'}).catch(e=>interceptionErrors.push(String(e)));return;}const p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);m.error?p.no(Error(m.error.message)):p.yes(m.result)});
 await send('Page.enable');await send('Runtime.enable');await send('Fetch.enable',{patterns:[{urlPattern:'http*',requestStage:'Request'}]});await send('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1,mobile:true});await send('Page.addScriptToEvaluateOnNewDocument',{source:vitalsSource});
 const samples=[];
 for(const [path,selector] of [['/',null],['/stat-calculator/','#stat-vigor60'],['/weapon-ar-calculator/','.qar-alternatives summary'],['/damage-calculator/','#damage-mv']]){
  await nav(path);await sleep(800);
  if(selector){await click(selector);await sleep(350);}
  if(live){
   // Inspect declarations only. Interception blocks all external HTTP(S) requests before delivery.
   const ad=await evalJs('({legacyControl:!!document.getElementById("ad-preferences"),legacyScript:!!document.querySelector("script[src*=ad-consent]"),socialBar:[...document.scripts].filter(s=>{try{return new URL(s.src).hostname==="bauval.org"}catch{return false}}).length,adsense:[...document.scripts].filter(s=>{try{return new URL(s.src).hostname==="pagead2.googlesyndication.com"}catch{return false}}).length})');
   console.log('[AD DECLARATIONS] '+JSON.stringify({path,...ad,externalRequestsBlocked:true}));
   assert.equal(ad.legacyControl,false,'Retired ad control '+path);assert.equal(ad.legacyScript,false,'Retired consent script '+path);
   assert.equal(ad.socialBar,1,'Current Social Bar declaration '+path);assert.equal(ad.adsense,1,'Current AdSense declaration '+path);
  }
  const stats=await evalJs('(()=>{const v=window.__lab||{};const r=performance.getEntriesByType("resource");return {lcpMs:v.lcp??null,cls:Number((v.cls||0).toFixed(5)),inpSampleMs:v.inp??null,interactionEvents:v.events||0,unsupported:v.unsupported||[],resourceCount:r.length,transferBytes:r.reduce((s,x)=>s+(x.transferSize||0),0),domElements:document.querySelectorAll("*").length,viewportWidth:innerWidth,clientWidth:document.documentElement.clientWidth,visualWidth:visualViewport?.width??null,metaViewport:document.querySelector("meta[name=viewport]")?.content??null,documentWidth:document.documentElement.scrollWidth,overflowNodes:[...document.querySelectorAll("body *")].map(el=>({el,r:el.getBoundingClientRect()})).filter(x=>x.r.right>document.documentElement.clientWidth+3&&x.r.width>0&&!(()=>{let p=x.el.parentElement;while(p){const st=getComputedStyle(p);if(/auto|scroll|hidden|clip/.test(st.overflowX)&&p.getBoundingClientRect().right<=document.documentElement.clientWidth+3)return true;p=p.parentElement;}return false})()).sort((a,b)=>b.r.right-a.r.right).slice(0,25).map(x=>({tag:x.el.tagName,cls:String(x.el.className).slice(0,60),id:x.el.id,right:Math.round(x.r.right),width:Math.round(x.r.width),parent:x.el.parentElement?.className||""}))};})()');
  assert.ok(stats.clientWidth>=365&&stats.clientWidth<=400,'Unexpected mobile physical layout width: '+JSON.stringify(stats));
  assert.ok(stats.viewportWidth<=stats.clientWidth+5&&stats.documentWidth<=stats.clientWidth+5,
   'Mobile overflow at '+path+' '+JSON.stringify(stats));
  samples.push({path,...stats});console.log('[MOBILE VITALS LAB] '+JSON.stringify(samples.at(-1)));
 }
 assert.deepEqual(interceptionErrors,[],'External-request interception must succeed');
 await mkdir('.audit',{recursive:true});await writeFile(live?'.audit/live-mobile-vitals-lab.json':'.audit/mobile-vitals-lab.json',JSON.stringify({kind:live?'Live production with external HTTP(S) requests blocked by the test harness; unthrottled Chromium 375px; excludes advertising runtime cost; NOT field CWV':'Local unthrottled headless Chromium, 375px, 1 synthetic click per tool; NOT real-user CWV, CrUX or GSC',revision:process.env.GITHUB_SHA||null,measuredAt:new Date().toISOString(),blockedExternalOrigins:[...blockedExternal].sort(),externalRequestsBlocked:true,samples},null,2)+'\n');
 console.log('[MOBILE VITALS LAB] PASS: sampled LCP, CLS and available event timing (null if unsupported).');
}catch(e){console.error('[MOBILE VITALS LAB] FAIL '+(e.stack||e));process.exitCode=1;}
finally{for(const p of pending.values()){clearTimeout(p.timer);p.no(Error('Browser shutting down'))}pending.clear();try{ws?.close()}catch{}if(child.exitCode===null)child.kill('SIGTERM');await sleep(400);if(child.exitCode===null)child.kill('SIGKILL');server.close();await rm(profile,{recursive:true,force:true}).catch(()=>{});}
