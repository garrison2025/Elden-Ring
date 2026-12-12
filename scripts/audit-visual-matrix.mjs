// All generated routes at the five V2 viewport widths. Actual first-fold PNGs
// and objective diagnostics; no subjective design, full-task or WCAG certification.
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir,mkdtemp,rm,readdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {resolve,join,sep,extname} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
import {waitForChromePage} from './browser-cdp-startup.mjs';
import {contrastProbeExpression} from './contrast-probe.mjs';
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
const profile=await mkdtemp(join(tmpdir(),'elden-visual-'));
const child=spawn(executable,['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--disable-background-networking','--disable-extensions','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--remote-allow-origins=*','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
let ws=null,serial=0;const pending=new Map(),blockedExternal=new Set(),interceptionErrors=[];
function send(method,params={}){return new Promise((yes,no)=>{const id=++serial;const timer=setTimeout(()=>{pending.delete(id);no(Error('CDP timeout '+method))},18000);pending.set(id,{yes,no,timer});ws.send(JSON.stringify({id,method,params}));});}
async function evalJs(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error('Browser eval failed '+(r.exceptionDetails.text||''));return r.result?.value;}
async function nav(path){await send('Page.navigate',{url:origin+path});for(let i=0;i<120;i++){if(await evalJs('document.readyState==="complete"&&location.pathname==='+JSON.stringify(path)))return;await sleep(100);}throw Error('Page load timeout '+path);}

const output=live?'.audit/visual-production':'.audit/visual-local';
const report={origin,revision:null,kind:'Headless Chromium first-fold viewport screenshots, external HTTP(S) requests blocked by test harness, reduced motion. No external source activation, full task/contrast/keyboard/screen-reader or field performance certification.',widths:[360,390,768,1024,1440],routes:[],samples:[],failures:[],status:'NOT RUN'};
const heights={360:800,390:844,768:1024,1024:768,1440:900};
report.keyboardSamples=[];report.contrastSamples=[];report.reflowSamples=[];
const probe=String.raw`(()=>{
 const doc=document.documentElement,w=doc.clientWidth;
 const visible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&!e.closest('[hidden],[inert]');};
 const label=e=>e.getAttribute('aria-label')?.trim()||e.getAttribute('aria-labelledby')?.split(/\s+/).map(id=>document.getElementById(id)?.textContent?.trim()||'').join(' ').trim()||[...e.labels||[]].map(x=>x.textContent?.trim()||'').join(' ').trim()||e.getAttribute('title')?.trim()||e.textContent?.trim()||'';
 const fields=[...document.querySelectorAll('main input:not([type=hidden]),main select,main textarea')].filter(visible);
 const buttons=[...document.querySelectorAll('main button,main a.btn,main summary')].filter(visible);
 const brief=e=>({tag:e.tagName,id:e.id||null,label:label(e).slice(0,100),height:Math.round(e.getBoundingClientRect().height*10)/10});
 const clipped=[...document.querySelectorAll('body *')].filter(e=>{if(!visible(e))return false;const r=e.getBoundingClientRect();if(r.right<=w+3&&r.left>=-3)return false;for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement){const s=getComputedStyle(p),b=p.getBoundingClientRect();if(/auto|scroll|hidden|clip/.test(s.overflowX)&&b.left>=-3&&b.right<=w+3)return false;}return true;}).slice(0,15).map(e=>({tag:e.tagName,id:e.id||null,cls:String(e.className).slice(0,100),left:Math.round(e.getBoundingClientRect().left),right:Math.round(e.getBoundingClientRect().right)}));
 const heading=[...document.querySelectorAll('main h1')].filter(visible);
 return {title:document.title,h1:heading.map(e=>e.textContent.trim()),clientWidth:w,innerWidth,scrollWidth:doc.scrollWidth,viewport:document.querySelector('meta[name=viewport]')?.content??null,clipped,unlabelledFields:fields.filter(e=>!label(e)).slice(0,30).map(brief),smallTargets:buttons.filter(e=>e.getBoundingClientRect().height<44).slice(0,30).map(brief),adDeclarations:[...document.scripts].filter(s=>{try{return ['bauval.org','pagead2.googlesyndication.com'].includes(new URL(s.src).hostname)}catch{return false}}).length};
})()`;
try{
 await mkdir(output,{recursive:true});
 const localInfo=JSON.parse(await readFile(join(root,'deployment-info.json'),'utf8'));
 let routes;
 if(live){
  const response=await fetch(origin+'/deployment-info.json',{cache:'no-store',signal:AbortSignal.timeout(10000)});
  assert.ok(response.ok,'Production deployment metadata failed');
  const info=await response.json();report.revision=info.revision;
  if(process.env.EXPECTED_REVISION)assert.equal(report.revision,process.env.EXPECTED_REVISION,'Wrong live revision');
  routes=[...info.indexedRoutes,...info.excludedFromSearchRoutes].sort();
 }else{
  report.revision=localInfo.revision;
  const entries=await readdir(root,{withFileTypes:true});
  routes=['/',...entries.filter(e=>e.isDirectory()&&existsSync(join(root,e.name,'index.html'))).map(e=>'/'+e.name+'/')].sort();
 }
 assert.equal(routes.length,32,'Frozen 29 indexed + 3 research routes required');
 assert.equal(new Set(routes).size,32);
 assert.ok(routes.every(x=>x==='/'||/^\/[a-z0-9-]+\/$/.test(x)),'Unexpected route format');
 report.routes=routes;
 const endpoint=await waitForChromePage({profile,readText:readFile,request:fetch,getExitReason:()=>child.exitCode!==null?'Chrome exited '+child.exitCode:null});
 ws=new WebSocket(endpoint);await new Promise((yes,no)=>{const id=setTimeout(()=>no(Error('CDP connection timeout')),10000);ws.addEventListener('open',()=>{clearTimeout(id);yes()},{once:true});ws.addEventListener('error',()=>{clearTimeout(id);no(Error('CDP connection error'))},{once:true});});
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Fetch.requestPaused'){const {requestId,request}=m.params;const u=new URL(request.url);const allowed=u.origin===origin;if(!allowed)blockedExternal.add(u.origin);void send(allowed?'Fetch.continueRequest':'Fetch.failRequest',allowed?{requestId}:{requestId,errorReason:'BlockedByClient'}).catch(e=>interceptionErrors.push(String(e)));return;}const p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);m.error?p.no(Error(m.error.message)):p.yes(m.result)});
 await send('Page.enable');await send('Runtime.enable');await send('Fetch.enable',{patterns:[{urlPattern:'http*',requestStage:'Request'}]});await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 for(const width of report.widths){
  await send('Emulation.setDeviceMetricsOverride',{width,height:heights[width],deviceScaleFactor:1,mobile:width<768});
  await send('Emulation.setTouchEmulationEnabled',{enabled:width<768,maxTouchPoints:width<768?5:1});
  for(const path of routes){
   const slug=path==='/'?'home':path.slice(1,-1);
   try{
    await nav(path);await evalJs('document.fonts.ready.then(()=>true)');await sleep(100);
    const stats=await evalJs(probe);
    // Fresh page, actual browser keyboard input; not a synthetic DOM click.
    // Do this once per route, after the default screenshot has been captured.

    const screenshot=slug+'-'+width+'.png';
    const shot=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    await writeFile(join(output,screenshot),Buffer.from(shot.data,'base64'));
    const sample={path,width,height:heights[width],screenshot,...stats};
    report.samples.push(sample);
    const reasons=[];
    // Desktop Chromium uses a classic scrollbar (often 15px); innerWidth
    // includes it while clientWidth does not. Compare scroll extent to the
    // actual content viewport, not the nominal screenshot width.
    const gutter=width-stats.clientWidth;
    if(stats.innerWidth!==width||gutter<0||gutter>(width<768?3:24)||stats.scrollWidth>stats.clientWidth+3)reasons.push('viewport / horizontal page overflow');
    if(stats.clipped.length)reasons.push('visible content beyond the viewport (not inside a local scroll container)');
    if(stats.h1.length!==1||!stats.h1[0])reasons.push('missing or multiple visible main H1');
    if(!stats.viewport)reasons.push('missing viewport meta');
    // Ad delivery is excluded by the network interception above; declaration count is informational.
    if(stats.unlabelledFields.length)reasons.push('visible form control has no name');
    if(stats.smallTargets.length)reasons.push('main action target is shorter than 44px');
    if(width===1440){
     const contrast=await evalJs(contrastProbeExpression());report.contrastSamples.push({path,...contrast});
     console.log('[SOLID CONTRAST] '+JSON.stringify({path,checked:contrast.checked,unresolved:contrast.unresolved,lowCount:contrast.lowCount,low:contrast.low.slice(0,8)}));
     await send('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
     await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
     const focused=await evalJs('document.activeElement?.classList.contains("erc-skip-link")===true');
     if(focused){
      await send('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
      await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
      await sleep(80);
     }
     const skipped=focused&&await evalJs('document.activeElement?.id==="erc-main-content"');
     report.keyboardSamples.push({path,firstTabSkipLink:focused,enterFocusesMain:skipped});
     if(!focused||!skipped)reasons.push('keyboard skip-link activation failed');
    }
    if(reasons.length)report.failures.push({path,width,reasons,clipped:stats.clipped,unlabelledFields:stats.unlabelledFields,smallTargets:stats.smallTargets});
    console.log('[VISUAL MATRIX] '+JSON.stringify({path,width,clientWidth:stats.clientWidth,innerWidth:stats.innerWidth,scrollWidth:stats.scrollWidth,unlabelledFields:stats.unlabelledFields.length,smallTargets:stats.smallTargets.length,failures:reasons}));
   }catch(e){report.failures.push({path,width,reasons:[String(e.message).slice(0,300)]});console.error('[VISUAL MATRIX] '+path+' '+width+' '+String(e.message).slice(0,300));}
  }
 }
 // CSS viewport equivalent to 1280px at 200% zoom, then 400%.
 // This is reflow emulation, not native browser zoom or 200% text-only certification.
 for(const width of [640,320]){
  await send('Emulation.setDeviceMetricsOverride',{width,height:width===640?450:360,deviceScaleFactor:width===640?2:1,mobile:true});
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  for(const path of routes){
   try{
    await nav(path);await evalJs('document.fonts.ready.then(()=>true)');
    const s=await evalJs(probe);
    const reasons=[];
    if(s.innerWidth!==width||s.scrollWidth>s.clientWidth+3||Math.abs(s.clientWidth-width)>3)reasons.push('page overflow');
    if(s.clipped.length)reasons.push('visible clipped content');
    // Diagnose text overflow that can escape a parent even when its own
    // bounding box fits. Never hide or suppress the page overflow gate.
    let textOverflow=[];
    if(reasons.length)textOverflow=await evalJs(`(()=>{const out=[],walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),w=document.documentElement.clientWidth;let n;while((n=walker.nextNode())&&out.length<20){const e=n.parentElement;if(!e||!n.textContent.trim()||!e.getClientRects().length||e.closest('script,style,[hidden],[inert]'))continue;let contained=false;for(let p=e;p&&p!==document.body;p=p.parentElement){const s=getComputedStyle(p);if(/auto|scroll|hidden|clip/.test(s.overflowX)&&p.getBoundingClientRect().right<=w+3){contained=true;break;}}if(contained)continue;const r=document.createRange();r.selectNodeContents(n);for(const b of r.getClientRects()){if(b.right>w+3||b.left< -3){out.push({tag:e.tagName,id:e.id||null,text:n.textContent.trim().slice(0,120),left:Math.round(b.left),right:Math.round(b.right)});break;}}}return out})()`);
    if(s.h1.length!==1)reasons.push('missing main heading');
    // External ad requests are blocked for controlled visual measurements.
    report.reflowSamples.push({path,width,clientWidth:s.clientWidth,scrollWidth:s.scrollWidth,reasons,clipped:s.clipped,textOverflow});
    console.log('[REFLOW] '+JSON.stringify(report.reflowSamples.at(-1)));
   }catch(e){report.reflowSamples.push({path,width,reasons:[String(e.message)]});}
  }
 }
 assert.equal(report.contrastSamples.length,routes.length,'Incomplete contrast diagnostic');
 const contrastChecked=report.contrastSamples.reduce((n,x)=>n+x.checked,0);
 assert.ok(contrastChecked>0,'Contrast diagnostic resolved no eligible text; investigate computed backgrounds');
 assert.equal(report.reflowSamples.length,routes.length*2,'Incomplete reflow diagnostic');
 for(const item of report.reflowSamples)if(item.reasons.length)report.failures.push({...item,kind:'reflow'});
 report.additionalDiagnostics={solidContrast:'Advisory; unresolved gradients and other complex backgrounds require manual checks. No contrast certification.',reflow:'Required CSS viewport reflow gate; not actual UA zoom or text-only resizing.',contrastChecked,contrastUnresolved:report.contrastSamples.reduce((n,x)=>n+x.unresolved,0),contrastLowCount:report.contrastSamples.reduce((n,x)=>n+x.lowCount,0),reflowFlagged:report.reflowSamples.filter(x=>x.reasons.length).length};
 assert.equal(report.samples.length,routes.length*report.widths.length,'Incomplete screenshot matrix');
 assert.equal(report.keyboardSamples.length,routes.length,'Incomplete keyboard skip-link matrix');
 assert.deepEqual(interceptionErrors,[],'External-request interception must succeed');report.blockedExternalOrigins=[...blockedExternal].sort();report.externalRequestsBlocked=true;
 report.status=report.failures.length?'FAIL':'PASS';
 if(report.failures.length)process.exitCode=1;
}catch(e){report.status='FAIL';report.error=String(e);console.error(e);process.exitCode=1;}
finally{
 await mkdir(output,{recursive:true});await writeFile(join(output,'report.json'),JSON.stringify(report,null,2)+'\n');
 console.log('[VISUAL MATRIX SUMMARY] '+JSON.stringify({status:report.status,screenshots:report.samples.length,keyboardSamples:report.keyboardSamples.length,diagnostics:report.additionalDiagnostics,failures:report.failures,error:report.error}));
 for(const p of pending.values()){clearTimeout(p.timer);p.no(Error('Browser shutting down'))}pending.clear();try{ws?.close()}catch{}if(child.exitCode===null)child.kill('SIGTERM');await sleep(400);if(child.exitCode===null)child.kill('SIGKILL');server.close();await rm(profile,{recursive:true,force:true}).catch(()=>{});
}
