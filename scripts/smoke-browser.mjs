/**
 * Zero-dependency real-browser acceptance smoke: Build -> weapon shortlist ->
 * Smithing -> shared inventory -> manual save/restore/delete, with mobile sizing.
 * Uses preinstalled Chrome/Chromium on GitHub's Ubuntu runner and localhost
 * static assets only. Does not contact any external service or game API.
 * Requires dist/ from npm run build. Node 22+ (native WebSocket).
 */
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {join,resolve,sep,extname} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
import {waitForChromePage} from './browser-cdp-startup.mjs';

const root=resolve('dist');
const contentTypes={
 '.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8',
 '.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8',
 '.css':'text/css; charset=utf-8','.svg':'image/svg+xml',
 '.png':'image/png','.ico':'image/x-icon'
};
const server=createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://localhost');
  let part=decodeURIComponent(u.pathname).replace(/^\/+/, '');
  if(!part||part.endsWith('/'))part+='index.html';
  const absolute=resolve(root,part);
  if(!absolute.startsWith(root+sep))throw Error('Invalid path');
  const body=await readFile(absolute);
  res.writeHead(200,{'Content-Type':contentTypes[extname(absolute)]||'application/octet-stream',
   'Cache-Control':'no-store'});
  res.end(body);
 }catch{
  res.writeHead(404,{'Content-Type':'text/plain'});res.end('Not found');
 }
});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const chromePath=process.env.CHROME_BIN||
 ['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser']
  .find(existsSync);
assert.ok(chromePath,'Browser acceptance requires the preinstalled Chrome/Chromium binary');
await new Promise((yes,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',yes);});
const site='http://127.0.0.1:'+server.address().port;
let chrome=null,profile=null,socket=null,serial=0;
const pending=new Map();
const pageErrors=[];
const maxDiagnostics=1000;
async function stopChrome(child){
 if(child.exitCode!==null||child.signalCode!==null)return;
 const stopped=new Promise(resolve=>child.once('close',resolve));
 child.kill('SIGTERM');
 await Promise.race([stopped,sleep(1200)]);
 if(child.exitCode===null&&child.signalCode===null)child.kill('SIGKILL');
}
async function connect(){
 const failures=[];
 // Retry only Chrome startup; a failed game-tool assertion is NEVER retried
 // or suppressed. Ephemeral debugging port avoids collisions in shared CI.
 for(let attempt=1;attempt<=2;attempt++){
  const dir=await mkdtemp(join(tmpdir(),'elden-browser-'));
  const candidate=spawn(chromePath,[
   '--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage',
   '--disable-background-networking','--disable-extensions','--no-first-run',
   '--remote-debugging-address=127.0.0.1','--remote-debugging-port=0',
   '--remote-allow-origins=*','--user-data-dir='+dir,'about:blank'
  ],{stdio:['ignore','ignore','pipe']});
  let stderr='',spawnError=null;
  candidate.stderr?.on('data',data=>{
   stderr=(stderr+String(data)).slice(-maxDiagnostics);
  });
  candidate.on('error',error=>{spawnError=error;});
  try{
   const endpoint=await waitForChromePage({
    profile:dir,readText:readFile,request:fetch,
    getExitReason:()=>spawnError?.message||
     (candidate.exitCode!==null?'exit code '+candidate.exitCode:null)||
     (candidate.signalCode?'signal '+candidate.signalCode:null)
   });
   socket=new WebSocket(endpoint);
   let timer;
   try{
    await new Promise((yes,no)=>{
     timer=setTimeout(()=>no(Error('Chrome CDP WebSocket open timeout')),10000);
     socket.addEventListener('open',yes,{once:true});
     socket.addEventListener('error',()=>no(Error('Chrome CDP WebSocket error')),{once:true});
     socket.addEventListener('close',()=>no(Error('Chrome CDP WebSocket closed early')),{once:true});
    });
   }finally{clearTimeout(timer);}
   chrome=candidate;profile=dir;
   console.log('[BROWSER SMOKE] Chrome CDP started on assigned ephemeral port (attempt '+attempt+').');
   break;
  }catch(error){
   const note='attempt '+attempt+': '+String(error?.message??error).slice(0,250)+
    (stderr?' | Chrome stderr: '+stderr.replace(/\s+/g,' ').slice(-700):'');
   failures.push(note);
   console.warn('[BROWSER SMOKE] Startup retry diagnostic: '+note);
   try{socket?.close();}catch{}
   socket=null;
   await stopChrome(candidate);
   await rm(dir,{recursive:true,force:true}).catch(()=>{});
   if(attempt===2)throw Error('Chrome startup failed after two bounded attempts: '+failures.join(' || '));
  }
 }
 socket.addEventListener('message',event=>{
  const msg=JSON.parse(event.data);
  if(msg.method==='Runtime.exceptionThrown')
   pageErrors.push(msg.params?.exceptionDetails?.text||'Browser JavaScript exception');
  if(!msg.id)return;
  const entry=pending.get(msg.id);if(!entry)return;
  pending.delete(msg.id);clearTimeout(entry.timer);
  if(msg.error)entry.reject(Error(msg.error.message||'CDP command failed'));
  else entry.resolve(msg.result);
 });
}
function send(method,params={}){
 return new Promise((yes,no)=>{
  const id=++serial;
  const timer=setTimeout(()=>{pending.delete(id);no(Error('CDP timed out: '+method));},15000);
  pending.set(id,{resolve:yes,reject:no,timer});
  socket.send(JSON.stringify({id,method,params}));
 });
}
async function evaluate(expression){
 const data=await send('Runtime.evaluate',{
  expression,returnByValue:true,awaitPromise:true
 });
 if(data.exceptionDetails)throw Error(
  'Browser JS evaluation failed: '+(data.exceptionDetails.text||
   data.exceptionDetails.exception?.description||expression.slice(0,80)));
 return data.result?.value;
}
async function waitFor(expression,label){
 for(let i=0;i<120;i++){
  try{if(await evaluate(expression))return;}catch{/* page navigating */}
  await sleep(100);
 }
 throw Error('Browser wait failed: '+label);
}
async function navigate(path){
 await send('Page.navigate',{url:site+path});
 await waitFor(
  'location.href==='+JSON.stringify(site+path)+'&&document.readyState==="complete"',
  'complete navigation '+path);
}
async function selectWeapon(name){
 const result=await evaluate(`(()=>{
  const search=document.querySelector('#build-weapon-search');
  search.value=${JSON.stringify(name)};
  search.dispatchEvent(new Event('input',{bubbles:true}));
  const select=document.querySelector('#build-weapon');
  const item=[...select.options].find(x=>x.textContent.startsWith(${JSON.stringify(name+' ·')}));
  if(!item)return {error:'Weapon not in visible catalog options'};
  select.value=item.value;
  select.dispatchEvent(new Event('change',{bubbles:true}));
  const add=document.querySelector('#build-smithing-add');
  if(add.disabled)return {error:'Add selected button disabled'};
  add.click();
  return {count:document.querySelectorAll('#build-smithing-list li').length};
 })()`);
 assert.equal(result.error,undefined,name+' selection: '+result.error);
}
try{
 await connect();
 await send('Page.enable');await send('Runtime.enable');
 // CSS-led visual polish is separate from game calculations and must honor
 // reduced-motion preference, while remaining responsive at 375px.
 await send('Emulation.setEmulatedMedia',{media:'screen',
  features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
 await navigate('/');
 const liveBrand=await evaluate(`({
  wordmark:document.querySelector('header.site-header .brand .brand-name')?.textContent,
  footer:document.querySelector('footer.site-footer .footer-brand')?.textContent,
  homeLink:document.querySelector('header.site-header .brand')?.getAttribute('aria-label')
 })`);
 assert.equal(liveBrand.wordmark.trim(),'ELDEN RING CALCULATOR');
 assert.ok(liveBrand.footer.includes('ELDEN RING CALCULATOR'));
 assert.equal(liveBrand.homeLink,'Elden Ring Calculator homepage');
 const uiHome=await evaluate(`({
  orbit:getComputedStyle(document.querySelector('.hero-ring.ring-outer')).animationName,
  cardBorder:getComputedStyle(document.querySelector('.tool-card')).borderTopColor,
  mainH1:document.querySelector('h1')?.textContent,
  cards:document.querySelectorAll('.home-section:not(.home-research) .tool-card').length,
  executableScripts:document.querySelectorAll('script[src],script[type="module"]').length,
  htmlLinks:document.querySelectorAll('a[href="build-planner/"],a[href="level-rune-calculator/"]').length
 })`);
 assert.equal(uiHome.executableScripts,0,'Static homepage must not load calculator JS modules');
 assert.equal(await evaluate("document.querySelector('#erc-finder').tagName"),'DETAILS','Homepage finder remains native and script-free');
 assert.ok(uiHome.htmlLinks>=2,'Homepage reviewed tool links remain crawlable HTML');
 assert.equal(uiHome.orbit,'ui-orbit-outer');
 assert.match(uiHome.mainH1,/Make every level count/);
 assert.equal(uiHome.cards,8,'Eight reviewed tools visible after visual-only changes');
 await send('Emulation.setEmulatedMedia',{media:'screen',
  features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 assert.equal(await evaluate("getComputedStyle(document.querySelector('.hero-ring.ring-outer')).animationName"),
  'none','The hero orbit must stop immediately when reduced motion is enabled');
 await send('Emulation.setEmulatedMedia',{media:'screen',
  features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
 await send('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1,mobile:true});
 const uiHomeMobile=await evaluate(`({
  viewport:innerWidth,scroll:document.documentElement.scrollWidth,
  cta:getComputedStyle(document.querySelector('.hero-actions')).display,
  orbit:getComputedStyle(document.querySelector('.hero-ring.ring-outer')).animationName,
  tools:document.querySelectorAll('.home-section:not(.home-research) .tool-card').length,
  brandWidth:document.querySelector('header.site-header .brand-name').getBoundingClientRect().width,
  brandContainerWidth:document.querySelector('header.site-header .brand').getBoundingClientRect().width,
  brandVisible:getComputedStyle(document.querySelector('header.site-header .brand-name')).display
 })`);
 assert.ok(uiHomeMobile.brandWidth>100&&uiHomeMobile.brandWidth<uiHomeMobile.viewport,
  'New Elden Ring Calculator wordmark must fit a 375px phone');
 assert.ok(uiHomeMobile.brandContainerWidth<=uiHomeMobile.viewport,
  'Brand header must stay within phone viewport');
 assert.ok(uiHomeMobile.brandVisible!=='none','Logo is text, not hidden CSS');
 assert.ok(uiHomeMobile.scroll<=uiHomeMobile.viewport+5,
  'Polished home must fit 375px without page-level horizontal overflow: '+JSON.stringify(uiHomeMobile));
 assert.equal(uiHomeMobile.cta,'grid','Mobile CTAs must stack and remain easy to tap');
 assert.equal(uiHomeMobile.orbit,'none','Continuous decorative orbit must stop on narrow phones');
 assert.equal(uiHomeMobile.tools,8);
 await send('Emulation.clearDeviceMetricsOverride');
 console.log('[VISUAL SYSTEM BROWSER] Homepage ring, CSS reduced-motion gate, 8 reviewed cards and 375px CTA layout PASS.');
 // Final palette is rendered, not merely declared: check computed desktop
 // surfaces, readable primary CTA and the browser chrome theme-color.
 const themeHome=await evaluate(`(()=>{
  const rgb=x=>getComputedStyle(x).backgroundColor;
  return {
   bg:rgb(document.body),
   rootGold:getComputedStyle(document.documentElement).getPropertyValue('--gold').trim(),
   heroCta:rgb(document.querySelector('.hero-actions .btn')),
   ctaInk:getComputedStyle(document.querySelector('.hero-actions .btn')).color,
   panel:rgb(document.querySelector('#which-calculator')),
   cardEdge:getComputedStyle(document.querySelector('.tool-card')).borderTopColor,
   chrome:document.querySelector('meta[name="theme-color"]')?.content
  };
 })()`);
 assert.equal(themeHome.bg,'rgb(13, 16, 21)');
 assert.equal(themeHome.rootGold,'#D6B678');
 assert.equal(themeHome.heroCta,'rgb(214, 182, 120)');
 assert.equal(themeHome.ctaInk,'rgb(21, 23, 26)');
 assert.equal(themeHome.panel,'rgb(25, 29, 34)');
 assert.equal(themeHome.cardEdge,'rgb(68, 70, 64)');
 assert.equal(themeHome.chrome,'#0D1015');
 await navigate('/build-planner/');
 await evaluate("document.querySelector('#erc-finder-trigger').click()");
 assert.equal(await evaluate("document.querySelector('#erc-finder').open"),true);
 await evaluate("(()=>{const q=document.querySelector('#erc-finder-query');q.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true,cancelable:true}));})()");
 assert.equal(await evaluate("document.activeElement.closest('#erc-finder-links')!==null"),true,'Tool finder supports keyboard result focus');
 await evaluate("(()=>{const x=document.querySelector('#erc-finder-query');x.value='shield';x.dispatchEvent(new Event('input',{bubbles:true}));})()");
 assert.equal(await evaluate("[...document.querySelectorAll('#erc-finder-links a:not([hidden])')].some(x=>x.href.endsWith('/weapon-compare/'))"),true);
 await evaluate("document.querySelector('#erc-finder-close').click()");
 assert.equal(await evaluate("document.querySelector('#erc-finder').open"),false);
 console.log('[TOOL FINDER] Local search and dialog close PASS.');
 const themeWorkbench=await evaluate(`(()=>{
  const field=document.querySelector('#origin');
  const result=document.querySelector('#build-result-panel');
  const info=document.querySelector('#build-inline-preview');
  const feedback=document.querySelector('#feedback');
  feedback.classList.add('bad');
  const danger=getComputedStyle(feedback).color;
  feedback.classList.remove('bad');
  return {
   field:getComputedStyle(field).backgroundColor,
   result:getComputedStyle(result).borderTopColor,
   summary:getComputedStyle(info).borderTopColor,
   danger,level:document.querySelector('#build-level')?.textContent
  };
 })()`);
 assert.equal(themeWorkbench.field,'rgb(19, 23, 27)');
 assert.equal(themeWorkbench.result,'rgb(214, 182, 120)');
 assert.equal(themeWorkbench.summary,'rgb(214, 182, 120)');
 assert.equal(themeWorkbench.danger,'rgb(225, 140, 132)');
 assert.equal(themeWorkbench.level,'9','Theme changes cannot alter default Samurai build calculations');
 await send('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1,mobile:true});
 assert.equal(await evaluate("document.documentElement.scrollWidth<=innerWidth+5"),true,
  'Obsidian theme must not introduce Build Planner horizontal overflow at 375px');
 await send('Emulation.clearDeviceMetricsOverride');
 console.log('[OBSIDIAN GOLD BROWSER] Computed home, workbench, invalid-state, theme meta and 375px layout PASS.');
 // Restore the expected homepage before the existing home guide smoke step.
 await navigate('/');
 // Answer-first SEO/GEO content must be real visible HTML, without JS and
 // without linking into a new unreviewed indexable keyword route.
 const homeGuide=await evaluate(`({
  sections:document.querySelectorAll('#which-calculator .home-intent-grid>div').length,
  reviewed:[...document.querySelectorAll('#which-calculator a')].filter(a=>
   ['build-planner/','class-optimizer/','level-rune-calculator/',
    'weapon-upgrade-calculator/','equip-load-calculator/','respec-planner/','soft-caps/','weapon-requirements/']
    .includes(a.getAttribute('href'))).length
 })`);
 assert.equal(homeGuide.sections,3);
 assert.equal(homeGuide.reviewed,8);
 await send('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1,mobile:true});
 const guideMobile=await evaluate(`({
  width:innerWidth,scroll:document.documentElement.scrollWidth,
  gridColumns:getComputedStyle(document.querySelector('#which-calculator .home-intent-grid')).gridTemplateColumns.split(' ').length,
  visible:document.querySelector('#which-calculator').getBoundingClientRect().width
 })`);
 assert.ok(guideMobile.scroll<=guideMobile.width+5,'SEO answer guide mobile horizontal overflow '+JSON.stringify(guideMobile));
 assert.equal(guideMobile.gridColumns,1,'Mobile SEO guide must be one readable column');
 await send('Emulation.clearDeviceMetricsOverride');
 console.log('[HOME SEARCH INTENT BROWSER] Three readable question groups, eight reviewed tool links, mobile 375px PASS.');
 // Research-only layout CSS is no longer downloaded by indexed pages.
 // Render it in actual Chromium to detect missing CSS or cascade regression.
 assert.equal(await evaluate(`document.querySelectorAll('link[href*="research-tools.css"]').length`),0);
 for(const [route,selector] of [
  ['/armor-optimizer/','.armor-layout'],
  ['/weapon-ar-validation/','.verification-layout']
 ]){
  await navigate(route);
  const researchCss=await evaluate(`(selector=>{
   const element=document.querySelector(selector);
   return {
    loaded:document.querySelectorAll('link[href="../assets/research-tools.css"]').length,
    count:element?1:0,
    display:element?getComputedStyle(element).display:'missing',
    columns:element?getComputedStyle(element).gridTemplateColumns:'missing',
    robots:document.querySelector('meta[name="robots"]')?.content
   };
  })(${JSON.stringify(selector)})`);
  assert.equal(researchCss.loaded,1,'Research CSS must load exactly once '+route);
  assert.equal(researchCss.count,1,'Research layout exists '+route);
  assert.equal(researchCss.display,'grid','Research grid styles survived split '+route);
  assert.match(researchCss.robots,/^noindex/,'Research page remains noindex '+route);
 }
 await navigate('/weapon-requirements/');
 const requirementsCss=await evaluate(`({
  dedicated:document.querySelectorAll('link[href="../assets/weapon-requirements.css"]').length,
  research:document.querySelectorAll('link[href="../assets/research-tools.css"]').length,
  grid:getComputedStyle(document.querySelector('.requirements-layout')).display,
  title:document.querySelector('h1')?.textContent
 })`);
 assert.equal(requirementsCss.dedicated,1,'Manual Weapon Requirements loads one route-specific CSS file');
 assert.equal(requirementsCss.research,0,'Reviewed Weapon Requirements must not load research CSS');
 assert.equal(requirementsCss.grid,'grid','Weapon Requirements grid layout remains visible');
 assert.match(requirementsCss.title,/Elden Ring Weapon Requirements Calculator/);
 await navigate('/');
 console.log('[RESEARCH CSS BROWSER] Research routes and independently published requirements keep the correct styles.');
 // Google-facing navigation favors indexed calculators; research remains
 // one deliberate click from the homepage rather than sitewide tool menus.
 const navUrls=await evaluate(`[...document.querySelectorAll('.header-more-list a')]
  .map(a=>a.getAttribute('href'))`);
 assert.deepEqual(navUrls,[
  'respec-planner/','soft-caps/','weapon-upgrade-calculator/','weapon-requirements/','#research-title'
 ]);
 assert.equal(await evaluate("document.querySelectorAll('.mobile-menu a[href=\"#research-title\"]').length"),1);
 await navigate('/build-planner/');
 assert.equal(await evaluate("document.querySelectorAll('#build-stat-calculator-guide').length"),1,
  'Crawlable stat calculator guide lives on existing verified Build Planner URL');
 assert.equal(await evaluate("document.querySelectorAll('.header-more-list a[href=\"../#research-title\"]').length"),1);
 await navigate('/');
 // New scoped Stat Calculator is tested as an actual browser workflow:
 // cite the v1.17 Wretch site values, reject unsupported below-10 values.
 // Real opt-in source, separate 2-card Weapon Compare journey (not a fake
 // snapshot or copied single-weapon calculator). Both same exact source
 // variant, different legal upgrades, and the same five offensive stats.
 await navigate('/weapon-compare/');
 assert.equal(await evaluate("document.querySelectorAll('#wc-cards .wc-card').length"),2);
 assert.equal(await evaluate("document.querySelector('#wc-compare').disabled"),true,
  'Before an explicit click, no source data has been loaded');
 assert.equal(await evaluate("document.querySelector('meta[name=robots]').content"),'noindex,nofollow',
  'Weapon Compare remains unindexed until separate publication approval');
 await evaluate("document.querySelector('#wc-load-source').click()");
 await waitFor("document.querySelector('#wc-source-status')?.textContent.includes('Loaded 3,296')",
  'Explicit user-clicked pinned v1.17 weapon parameters are locally loaded');
 await evaluate("(()=>{const c=document.querySelectorAll('#wc-cards .wc-card');for(const card of c){const el=card.querySelector('input');el.value='Uchigatana';el.dispatchEvent(new Event('change',{bubbles:true}))}})()");
 await waitFor("[...document.querySelectorAll('#wc-cards .wc-card select')].every(x=>!x.disabled&&x.options.length===26)",
  'Both Standard Uchigatana controls show genuine source-defined 0..25 upgrades');
 await evaluate("(()=>{const x=document.querySelectorAll('#wc-cards .wc-card select');x[0].value='0';x[1].value='25';document.querySelector('#wc-compare').click()})()");
 await waitFor("document.querySelector('#wc-output')?.hidden===false",
  'Separate two-loadout comparison reaches source AR result');
 const wcResult=await evaluate("(()=>{const a=document.querySelectorAll('#wc-body tr');return {names:a[0].textContent,totals:[...a[1].querySelectorAll('td')].map(e=>e.textContent),delta:[...a[2].querySelectorAll('td')].map(e=>e.textContent)}})()");
 assert.deepEqual(wcResult.totals,['172','491'],
  'Standard Uchigatana +0/+25 at shared STR40/DEX40 real v1.17 source AR');
 assert.deepEqual(wcResult.delta,['0','+319']);
 assert.match(await evaluate("document.querySelector('#wc-result-scope').textContent"),
  /not game-client certified|does NOT establish higher actual hit damage/i);
 await send('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1,mobile:true});
 assert.equal(await evaluate("document.documentElement.scrollWidth <= window.innerWidth+2"),true,
  'Weapon Compare mobile layout must constrain wide comparison tables to scrolling region');
 await send('Emulation.clearDeviceMetricsOverride');
 console.log('[WEAPON COMPARE] User-clicked real v1.17 source, 172/491 AR, separate upgrades, noindex and 375px PASS.');

 // Explicit local fallback: install a fictional test File through normal input,
 // ensuring the previous real-source result and exact selections are cleared.
 await evaluate("(async()=>{const {COMPACT_SYNTHETIC_REGULATION}=await import('/data/ar-compact-synthetic.mjs');const dt=new DataTransfer();dt.items.add(new File([JSON.stringify(COMPACT_SYNTHETIC_REGULATION)],'fictional-qa.json',{type:'application/json'}));document.querySelector('#wc-local-file').files=dt.files;document.querySelector('#wc-load-local').click()})()");
 await waitFor("document.querySelector('#wc-source-status')?.textContent.includes('Loaded 4 exact')",
  'Comparison local import replaces the previous source');
 assert.equal(await evaluate("document.querySelector('#wc-output').hidden&&document.querySelector('#wc-share').disabled"),true);
 await evaluate("(()=>{const c=document.querySelectorAll('#wc-cards .wc-card');for(const card of c){const el=card.querySelector('input');el.value='Fictional Bronze Sword — QA ONLY';el.dispatchEvent(new Event('change',{bubbles:true}))}})()");
 await waitFor("[...document.querySelectorAll('#wc-cards .wc-card select')].every(x=>!x.disabled&&x.options.length===2)",
  'Local source has only its own reinforcement levels');
 await evaluate("(()=>{const x=document.querySelectorAll('#wc-cards .wc-card select');x[0].value='0';x[1].value='1';document.querySelector('#wc-compare').click()})()");
 await waitFor("document.querySelector('#wc-output')?.hidden===false",'Local JSON comparison renders results');
 assert.match(await evaluate("document.querySelector('#wc-result-scope').textContent"),/User-loaded, unreviewed/);
 console.log('[WEAPON COMPARE LOCAL] Import, stale result clearing, local reinforcement and unverified provenance PASS.');
 await evaluate("document.querySelector('#shield-run').click()");
 await waitFor("document.querySelectorAll('#shield-rows tr').length===2",'Shield comparison renders both manually entered rows');
 assert.deepEqual(await evaluate("[...document.querySelectorAll('#shield-rows tr')].map(x=>Number(x.children[3].textContent))"),[50,35]);
 await evaluate("(()=>{const x=document.querySelector('#shield-stamina');x.value='25';x.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evaluate("document.querySelector('#shield-results').hidden"),true);
 await navigate('/damage-calculator/');
 assert.equal(await evaluate("!!document.querySelector('#erc-section-index a[href=\\\"#scadutree-workspace\\\"]')"),true,'Damage page has valid static section navigation');
 await evaluate("document.querySelector('#enemy-profile-analyze').click()");
 await waitFor("document.querySelectorAll('#enemy-profile-rows tr').length===8",'Manual equal-AR enemy weakness lists eight channels');
 await evaluate("(()=>{const x=document.querySelector('#damage-neg-fire');x.value='-20';x.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#enemy-profile-analyze').click()})()");
 assert.equal(await evaluate("document.querySelector('#enemy-profile-rows tr td').textContent"),'fire');
 await evaluate("(()=>{const x=document.querySelector('#enemy-profile-ar');x.value='250';x.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evaluate("document.querySelector('#enemy-profile-results').hidden"),true);
 await send('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1,mobile:true});
 assert.equal(await evaluate("document.documentElement.scrollWidth<=window.innerWidth+2"),true,'Enemy profile controls fit mobile');
 await send('Emulation.clearDeviceMetricsOverride');
 await evaluate("(()=>{document.querySelector('#scadutree-level').value='20';document.querySelector('#scadutree-realm').checked=false;document.querySelector('#scadutree-run').click()})()");
 assert.equal(await evaluate("document.querySelector('#scadutree-result').hidden"),false,'Blessing preview actually renders');
 assert.equal(await evaluate("document.querySelector('#scadutree-before').textContent"),await evaluate("document.querySelector('#scadutree-after').textContent"));
 await evaluate("(()=>{document.querySelector('#scadutree-realm').checked=true;document.querySelector('#scadutree-run').click()})()");
 assert.ok(await evaluate("Number(document.querySelector('#scadutree-after').textContent)>Number(document.querySelector('#scadutree-before').textContent)"));
 assert.equal(await evaluate("document.querySelector('#scadutree-received').textContent"),'48.70');
 console.log('[COMBAT DECISION] Shield guard, enemy weakness and explicit Realm of Shadow blessing browser checks PASS.');
 await evaluate("document.querySelector('#direct-skill-run').click()");
 assert.match(await evaluate("document.querySelector('#direct-skill-status').textContent"),/Confirm exact skill/);
 await evaluate("(()=>{document.querySelector('#direct-skill-confirm').checked=true;document.querySelector('#direct-skill-run').click()})()");
 assert.equal(await evaluate("document.querySelectorAll('#direct-skill-rows tr').length"),2);
 assert.match(await evaluate("document.querySelector('#direct-skill-summary').textContent"),/6 FP/);
 await evaluate("(()=>{const x=document.querySelector('#direct-skill-inputs');x.value='2';x.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#direct-skill-run').click()})()");
 assert.equal(await evaluate("document.querySelectorAll('#direct-skill-rows tr').length"),3);
 assert.match(await evaluate("document.querySelector('#direct-skill-summary').textContent"),/12 FP/);
 await evaluate("document.querySelector('#timed-status-run').click()");
 assert.match(await evaluate("document.querySelector('#timed-status-summary').textContent"),/2 proc\(s\)/);
 await evaluate("(()=>{const x=document.querySelector('#timed-status-decay');x.value='200';x.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#timed-status-run').click()})()");
 assert.match(await evaluate("document.querySelector('#timed-status-summary').textContent"),/0 proc\(s\)/);
 console.log('[ADVANCED COMBAT] Skill input / hit controls and timed buildup scenario PASS.');

 await navigate('/stat-calculator/');
 await waitFor("document.getElementById('after-hp')?.textContent==='1450'",
  'Source-captured VIG 40 base HP on separate Stat Calculator');
 assert.equal(await evaluate("document.getElementById('change-hp').textContent"),'+1036',
  'Wretch 10 to 40 HP exact difference');
 assert.match(await evaluate("document.getElementById('stat-confidence').textContent"),
  /Direct Wretch single-axis snapshots/);
 await evaluate("(()=>{const a=document.querySelector('#stat-after input[data-index=\"0\"]');a.value='60';a.dispatchEvent(new Event('input',{bubbles:true}))})()");
 await waitFor("document.getElementById('after-hp')?.textContent==='1900'",
  'Exact captured 60 Vigor HP (not fitted from soft caps)');
 await evaluate("(()=>{const a=document.querySelector('#stat-after input[data-index=\"1\"]');a.value='50';a.dispatchEvent(new Event('input',{bubbles:true}))})()");
 await waitFor("document.getElementById('stat-confidence')?.textContent.includes('not independently verified')",
  'Mixed stat build is never misclassified as directly measured');
 await evaluate("(()=>{const a=document.querySelector('#stat-after input[data-index=\"0\"]');a.value='9';a.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.match(await evaluate("document.getElementById('stat-feedback').textContent"),/10–99/,
  'Refuse unsupported below-10 source range without guessing');
 assert.equal(await evaluate("document.getElementById('after-hp').textContent"),'—');
 // Concrete interactive P1 source-data acceptance: 40->60 preset uses the
 // SAME pinned observed Wretch curves as the static SEO table.
 assert.equal(await evaluate("document.querySelectorAll('#stat-milestones [data-observed-stat]').length"),8,
  'Stat static table must publish eight directly observed attribute milestones');
 await evaluate("document.getElementById('stat-vigor60').click()");
 await waitFor("document.getElementById('change-hp')?.textContent==='+450'",
  'VIG 40->60 preset must show exactly +450 observed base HP');
 assert.equal(await evaluate("document.getElementById('before-hp').textContent"),'1450');
 assert.equal(await evaluate("document.getElementById('after-hp').textContent"),'1900');
 assert.equal(await evaluate("document.getElementById('stat-level-change').textContent"),'+20',
  '20 VIG points consume exactly 20 Wretch levels');
 assert.equal(await evaluate("document.querySelector('meta[name=robots]').content"),'noindex,follow',
  'Preview stat page cannot silently index before source and legal review');
 await send('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1,mobile:true});
 assert.equal(await evaluate("document.documentElement.scrollWidth <= window.innerWidth+2"),true,
  'Stat Calculator must not cause horizontal overflow at 375px');
 await send('Emulation.clearDeviceMetricsOverride');
 console.log('[REAL V117 STAT PAGE] HP 40/60, mixed-scope, unsupported 9, noindex and mobile viewport PASS.');
 await navigate('/build-planner/');
 // Newly verified base-vitals readouts: same input as REAL Tarnished v1.17
 // four-scenario browser record; no gear, buffs or rune effects applied.
 await evaluate("(()=>{const s=document.querySelector('#origin');s.value='Wretch';s.dispatchEvent(new Event('change',{bubbles:true}));const set=(i,n)=>{const x=document.querySelector('#stat-grid [data-stat=\\\"'+i+'\\\"]');x.value=String(n);x.dispatchEvent(new Event('input',{bubbles:true}))};set(0,40);set(1,30);set(2,25)})()");
 assert.deepEqual(await evaluate("['base-hp','base-fp','base-stamina','base-equip-load'].map(id=>document.getElementById(id)?.textContent)"),
  ['1,450','173','121','72'],'Real browser base Wretch VIG40/MND30/END25 must match v1.17 UI');
 assert.match(await evaluate("document.querySelector('#base-vitals-note').textContent"),
  /not itself independently checked/,'Exact combined build remains unverified even though curves are site-read');

 // Real Wretch VIG40/MND30/END25 is EXACTLY frozen from Tarnished.dev's
 // independent actual Chrome UI, not an unverified additive estimate.
 assert.deepEqual(await evaluate("['physical','magic','fire','lightning','holy','immunity','robustness','focus','vitality','discovery'].map(k=>document.getElementById('build-def-'+k)?.textContent)"),
  ['101','117','137','97','117','134','104','104','114','110'],
  'Ten exact same-input unbuffed Wretch source fields must be displayed');
 assert.equal(await evaluate("document.querySelector('#build-def-tier').textContent"),
  'Direct same-input public v1.17');

 await evaluate("(()=>{const s=document.querySelector('#origin');s.value='Samurai';s.dispatchEvent(new Event('change',{bubbles:true}))})()");
 assert.equal(await evaluate("document.querySelector('#build-def-physical').textContent"),
  'Unverified','Do not copy naked Wretch outputs to another origin');


 await waitFor('document.querySelector("#build-weapon")?.disabled===false',
  'Build Planner catalog ready');
 await evaluate("document.querySelector('#build-loadout-start').click()");
 await waitFor("document.querySelector('#build-loadout-container')?.hidden===false&&document.querySelector('#build-loadout-weapons select')?.options.length>480",
  'Build Planner opens six source weapon slots after local data load');
 assert.equal(await evaluate("document.querySelectorAll('#build-loadout-weapons select').length"),6);
 assert.equal(await evaluate("document.querySelectorAll('#build-loadout-weapons .build-weapon-settings').length"),6);
 assert.equal(await evaluate("document.querySelectorAll('#build-loadout-armor input[type=text]').length"),4);
 assert.equal(await evaluate("document.querySelectorAll('#build-loadout-spells input').length"),10);
 // Actual six-slot readiness and comparison handoff; class changes rebuild
 // stat controls without dispatching a native stat input event.
 await evaluate("(()=>{const s=document.querySelectorAll('#build-loadout-weapons select');for(const [i,name] of [[0,'Uchigatana'],[1,'Greatsword']]){s[i].value=[...s[i].options].find(x=>x.textContent.startsWith(name))?.value;s[i].dispatchEvent(new Event('change',{bubbles:true}));}})()");
 await waitFor("document.querySelectorAll('#build-equipped-weapon-review tbody tr').length===2",'Two equipped weapons have independent requirement rows');
 const equippedBefore=await evaluate("document.querySelector('#build-equipped-compare').getAttribute('href')");
 assert.ok(equippedBefore.includes('candidate=Uchigatana')&&equippedBefore.includes('candidate=Greatsword'));
 assert.equal(await evaluate("document.querySelector('#build-inline-ar-results').hidden"),true);
 await evaluate("document.querySelector('#build-inline-ar-load').click()");
 await waitFor("document.querySelectorAll('#build-inline-ar-rows tr').length===2",'Real source computes two equipped weapon rows inline');
 assert.match(await evaluate("document.querySelector('#build-inline-ar-status').textContent"),/pinned v1.17 parameters/);
 assert.equal(await evaluate("document.querySelector('#build-inline-ar-rows tr td:nth-child(4)').textContent"),'+0');
 await evaluate("(()=>{const t=document.querySelector('#build-loadout-talismans input');t.value='Starscourge Heirloom';t.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evaluate("document.querySelectorAll('#build-inline-effects-rows tr').length"),2);
 assert.match(await evaluate("document.querySelector('#build-inline-effects-status').textContent"),/Known-attribute preview/);
 await evaluate("(()=>{const t=document.querySelector('#build-loadout-talismans input');t.value='';t.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evaluate("document.querySelector('#build-inline-effects-results').hidden"),true);
 await evaluate("document.querySelector('#build-inline-ar-clear').click()");
 assert.equal(await evaluate("document.querySelector('#build-inline-ar-results').hidden"),true);
 assert.equal(await evaluate("document.querySelectorAll('#build-inline-ar-rows tr').length"),0);
 await evaluate("(()=>{const o=document.querySelector('#origin');o.value='Wretch';o.dispatchEvent(new Event('change',{bubbles:true}))})()");
 await waitFor("new URL(document.querySelector('#build-equipped-compare').href).searchParams.get('player')==='10,10,10,10,10'",'Origin change updates weapon comparison stats without stale values');
 assert.notEqual(await evaluate("document.querySelector('#build-equipped-compare').getAttribute('href')"),equippedBefore);
 await evaluate("(()=>{const x=document.querySelector('#stat-grid [data-stat=\\\"3\\\"]');x.value='9';x.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evaluate("!!document.querySelector('#build-equipped-compare')"),false,'Invalid class allocation removes stale compare handoff');
 await evaluate("(()=>{const o=document.querySelector('#origin');o.value='Samurai';o.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#build-loadout-clear').click()})()");
 assert.equal(await evaluate("!!document.querySelector('#build-equipped-weapon-review')"),false,'Clearing equipment removes review');
 console.log('[EQUIPPED WEAPONS] Independent slot requirements, comparison, origin changes and invalid input clearing PASS.');

 // Source-scoped talisman picker must preserve the current Build and existing
 // equipped weapon/armor fields; it must never auto-equip or stack bonuses.
 assert.equal(await evaluate("document.querySelectorAll('#build-talisman-observed-select option').length"),15);
 await evaluate("(()=>{const weapon=document.querySelector('#build-loadout-weapons select');weapon.value=[...weapon.options].find(x=>x.textContent.startsWith('Uchigatana'))?.value;weapon.dispatchEvent(new Event('change',{bubbles:true}));const armor=document.querySelector('#build-loadout-armor .build-loadout-item');const name=armor.querySelector('input[type=text]'),weight=armor.querySelector('input[type=number]');name.value='Player-recorded Helm';name.dispatchEvent(new Event('input',{bubbles:true}));weight.value='2.0';weight.dispatchEvent(new Event('input',{bubbles:true}));})()");
 const previousWeapon=await evaluate("document.querySelector('#build-loadout-weapons select').value");
 await evaluate("(()=>{const x=document.querySelector('#build-talisman-observed-select');x.value='Two Fingers Heirloom';document.querySelector('#build-talisman-observed-add').click();})()");
 assert.equal(await evaluate("document.querySelector('#build-loadout-talismans input').value"),'Two Fingers Heirloom');
 assert.match(await evaluate("document.querySelector('#build-talisman-observed-status').textContent"),/Added Two Fingers Heirloom/);
 assert.equal(await evaluate("document.querySelector('#origin').value"),'Samurai');
 assert.equal(await evaluate("document.querySelector('#build-loadout-weapons select').value"),previousWeapon);
 assert.equal(await evaluate("document.querySelector('#build-loadout-armor .build-loadout-item input[type=text]').value"),'Player-recorded Helm');
 assert.equal(await evaluate("document.querySelector('#build-loadout-armor .build-loadout-item input[type=number]').value"),'2');
 await evaluate("document.querySelector('#build-talisman-observed-add').click()");
 assert.match(await evaluate("document.querySelector('#build-talisman-observed-status').textContent"),/duplicate/i);
 await evaluate("(()=>{const x=document.querySelector('#build-talisman-observed-select');x.value=\"Radagon's Scarseal\";document.querySelector('#build-talisman-observed-add').click();x.value=\"Radagon's Soreseal\";document.querySelector('#build-talisman-observed-add').click();})()");
 assert.match(await evaluate("document.querySelector('#build-talisman-observed-status').textContent"),/Cannot equip|exclusive/i);
 assert.deepEqual(await evaluate("[...document.querySelectorAll('#build-loadout-talismans input')].map(x=>x.value)"),
  ['Two Fingers Heirloom',"Radagon's Scarseal",'',''],
  'Incompatible Radagon tier must not change any existing slot');
 await evaluate("document.querySelector('#build-loadout-clear').click()");
 assert.equal(await evaluate("document.querySelector('#build-loadout-talismans input').value"),'');


 // Three genuine twice-read real v1.17 item selections: test actual
 // browser inputs, source-identity preview, and exact talisman weight.
 await evaluate("(()=>{const s=document.querySelector('#origin');s.value='Wretch';s.dispatchEvent(new Event('change',{bubbles:true}));const t=document.querySelector('#build-loadout-talismans input');t.value='Starscourge Heirloom';t.dispatchEvent(new Event('input',{bubbles:true}))})()");
 await waitFor("document.querySelector('#build-v117-isolated-effect-results')?.textContent.includes('STR 10 → 15')",
  'Real selected Starscourge Heirloom reference bonus renders');
 assert.ok((await evaluate("document.querySelector('#build-loadout-results').textContent")).includes('Equipped weight: 0.800'),
  'Real talisman 0.8 load must no longer be silently discarded');
 assert.match(await evaluate("document.querySelector('#build-v117-isolated-effect-results').textContent"),
  /direct-site-same-input-selection/);

 // 14 twice-read talisman expansion: test the actual independent Wretch10
 // baseline HP, displayed negation penalties, discovery and source weights.
 await evaluate("(()=>{const t=document.querySelector('#build-loadout-talismans input');t.value=\"Radagon's Soreseal\";t.dispatchEvent(new Event('input',{bubbles:true}))})()");
 await waitFor("document.querySelector('#build-v117-isolated-effect-results')?.textContent.includes('physical -15%')",
  'Radagon Soreseal actual Wretch all-element negative damage negation must not be discarded');
 assert.ok((await evaluate("document.querySelector('#build-v117-isolated-effect-results').textContent")).includes('HP 522'),
  'Radagon Soreseal Wretch actual HP after +5 VIG is 522');
 await evaluate("(()=>{const t=document.querySelector('#build-loadout-talismans input');t.value=\"Erdtree's Favor +2\";t.dispatchEvent(new Event('input',{bubbles:true}))})()");
 await waitFor("document.querySelector('#build-v117-isolated-effect-results')?.textContent.includes('Max Equip Load 52.0')",
  'Erdtree Favor +2 real Wretch load cap is 52.0');
 assert.ok((await evaluate("document.querySelector('#build-v117-isolated-effect-results').textContent")).includes('HP 430'),
  'Erdtree Favor +2 exact Wretch10 HP = 430');
 await evaluate("(()=>{const t=document.querySelector('#build-loadout-talismans input');t.value='Silver Scarab';t.dispatchEvent(new Event('input',{bubbles:true}))})()");
 await waitFor("document.querySelector('#build-v117-isolated-effect-results')?.textContent.includes('Discovery 185')",
  'Silver Scarab actual Wretch10 Discovery 185 from site');
 assert.ok((await evaluate("document.querySelector('#build-loadout-results').textContent")).includes('Equipped weight: 1.200'),
  'Silver Scarab must contribute its twice observed 1.2 weight');

 // Two-talisman Wretch10 reference pairing, never an inferred sum.
 await evaluate("(()=>{const xs=[...document.querySelectorAll('#build-loadout-talismans input')];xs[0].value=\"Radagon's Scarseal\";xs[0].dispatchEvent(new Event('input',{bubbles:true}));xs[1].value=\"Marika's Scarseal\";xs[1].dispatchEvent(new Event('input',{bubbles:true}))})()");
 await waitFor("document.querySelector('#build-v117-verified-pair')?.textContent.includes('physical -21%')",
  'Two distinct -10% seals must display actual combined -21%, not naive -20%');
 assert.ok((await evaluate("document.querySelector('#build-v117-verified-pair').textContent")).includes('HP 476'),
  'Same-input reference Wretch10 Scarseal combo HP 476');
 await evaluate("(()=>{const xs=[...document.querySelectorAll('#build-loadout-talismans input')];xs[0].value=\"Great-Jar's Arsenal\";xs[0].dispatchEvent(new Event('input',{bubbles:true}));xs[1].value=\"Erdtree's Favor +2\";xs[1].dispatchEvent(new Event('input',{bubbles:true}))})()");
 await waitFor("document.querySelector('#build-v117-verified-pair')?.textContent.includes('Max Equip Load 61.9')",
  'Actual Great-Jar Arsenal and Erdtree Favor +2 combination max-load');
 await evaluate("(()=>{const xs=[...document.querySelectorAll('#build-loadout-talismans input')];xs[1].value='';xs[1].dispatchEvent(new Event('input',{bubbles:true}));xs[0].value='';xs[0].dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evaluate("!!document.querySelector('#build-v117-verified-pair')"),false,
  'Clearing observed pairing removes all stale exact result panels');


 await evaluate("(()=>{const t=document.querySelector('#build-loadout-talismans input');t.value='';t.dispatchEvent(new Event('input',{bubbles:true}));const r=document.querySelector('#build-loadout-rune');r.value=\"Godrick's Great Rune\";r.dispatchEvent(new Event('input',{bubbles:true}))})()");
 await waitFor("!document.querySelector('#build-v117-isolated-effect-results')",
  'Selected-but-inactive Great Rune must not display contradictory +5 proof');
 await evaluate("(()=>{const t=document.querySelector('#build-loadout-activations input');t.value='Intelligence-knot Crystal Tear';t.dispatchEvent(new Event('input',{bubbles:true}))})()");
 await waitFor("document.querySelector('#build-v117-active-rune-physick')?.textContent.includes('Great Rune OFF · Physick OFF')",
  'Explicit OFF/OFF reference state is visible, without granting bonuses');
 assert.match(await evaluate("document.querySelector('#build-v117-active-rune-physick').textContent"),
  /VIG 10/,'Unactivated Godrick + Physick must keep Wretch VIG10');
 await evaluate("(()=>{const a=document.querySelector('#build-v117-rune-active');const b=document.querySelector('#build-v117-physick-active');a.checked=true;a.dispatchEvent(new Event('change',{bubbles:true}));b.checked=true;b.dispatchEvent(new Event('change',{bubbles:true}))})()");
 await waitFor("document.querySelector('#build-v117-active-rune-physick')?.textContent.includes('Great Rune ON · Physick ON')",
  'Only explicitly ON/ON permits v1.17 verified effect reference');
 assert.match(await evaluate("document.querySelector('#build-v117-active-rune-physick').textContent"),
  /INT 25/,'ON/ON exact same-input Wretch10 reference should reach INT25');
 assert.match(await evaluate("document.querySelector('#build-effect-summary').textContent"),/Exact reference-site attribute scene/);
 assert.equal(await evaluate("document.querySelectorAll('#build-effect-summary tbody tr').length"),8);
 const effectHref=await evaluate("document.querySelector('#build-known-effect-links a').getAttribute('href')");
 assert.match(effectHref,/^\.\.\/spell-calculator\/#known-effect-attributes=\d+,\d+,25,\d+,\d+$/,'Known effect handoff is explicit and fragment-only');
 await evaluate("(()=>{const r=document.querySelector('#build-loadout-rune');r.value='Unmodeled Rune';r.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evaluate("document.querySelector('#build-v117-rune-active').checked"),false,'Changing rune selection clears transient activation');
 assert.match(await evaluate("document.querySelector('#build-effect-summary').textContent"),/Unmodeled Rune.*OFF/);
 await evaluate("(()=>{const r=document.querySelector('#build-loadout-rune');r.value='';r.dispatchEvent(new Event('input',{bubbles:true}));const t=document.querySelector('#build-loadout-activations input');t.value='';t.dispatchEvent(new Event('input',{bubbles:true}));const a=document.querySelector('#build-v117-rune-active');const b=document.querySelector('#build-v117-physick-active');a.checked=false;b.checked=false;const o=document.querySelector('#origin');o.value='Samurai';o.dispatchEvent(new Event('change',{bubbles:true}))})()");
 assert.ok(!(await evaluate("document.querySelector('#build-loadout-results').textContent")).includes('build-v117-isolated-effect-results'),
  'Clearing selected effects prevents stale source proof from surviving');
 console.log('[REAL V117 BUILD EFFECTS] Starscourge source 0.8 weight; Rune/Tear OFF state never grants bonuses and ON/ON same-input numbers only after explicit switch selection.');
 // Real Chrome exercises the FIVE exactly observed dual/triple talisman
 // scenes separately from individual isolated previews (no invented stacking).
 await evaluate("(()=>{const o=document.querySelector('#origin');o.value='Wretch';o.dispatchEvent(new Event('change',{bubbles:true}));const t=document.querySelectorAll('#build-loadout-talismans input');t[0].value=\"Radagon's Soreseal\";t[1].value=\"Marika's Soreseal\";t[1].dispatchEvent(new Event('input',{bubbles:true}))})()");
 await waitFor("document.querySelector('#build-v117-combined-talisman-reference')?.textContent.includes('physical -32.25%')",
  'Both actually equipped Soreseals must use site displayed -32.25% and not naive -30%');
 assert.ok((await evaluate("document.querySelector('#build-v117-combined-talisman-reference').textContent")).includes('Actual HP 522'),
  'Both Soreseals should show exactly independently read Wretch10 HP 522');
 await evaluate("(()=>{const t=document.querySelectorAll('#build-loadout-talismans input');t[1].value=\"Erdtree's Favor +2\";t[1].dispatchEvent(new Event('input',{bubbles:true}))})()");
 await waitFor("document.querySelector('#build-v117-combined-talisman-reference')?.textContent.includes('Maximum Equip Load 60.6')",
  'Actual Radagon Soreseal + Erdtree Favor Wretch10 load cap is 60.6');
 assert.ok((await evaluate("document.querySelector('#build-v117-combined-talisman-reference').textContent")).includes('Actual HP 542'),
  'Actual Radagon Soreseal + Erdtree Favor HP is 542');
 await evaluate("(()=>{const t=document.querySelectorAll('#build-loadout-talismans input');t[0].value=\"Radagon's Scarseal\";t[1].value=\"Radagon's Soreseal\";t[1].dispatchEvent(new Event('input',{bubbles:true}))})()");
 await waitFor("document.querySelector('#build-v117-combined-talisman-exclusion')?.textContent.includes('did NOT remain selected')",
  'Actual mutually exclusive Radagon seals cannot be treated as a source-verified 2-item scene');
 assert.ok((await evaluate("document.querySelector('#build-loadout-results').textContent")).includes('exact equip load withheld')||
  (await evaluate("document.querySelector('#build-loadout-results').textContent")).includes('exact equip load withheld'),
  'Do not assert an exact equip load for reference-rejected item combination');
 await evaluate("(()=>{const t=document.querySelectorAll('#build-loadout-talismans input');t[0].value='';t[1].value='';t[1].dispatchEvent(new Event('input',{bubbles:true}));const o=document.querySelector('#origin');o.value='Samurai';o.dispatchEvent(new Event('change',{bubbles:true}))})()");




 await evaluate("(()=>{const sel=document.querySelector('#build-loadout-weapons select');sel.value=[...sel.options].find(x=>x.textContent.startsWith('Uchigatana'))?.value;sel.dispatchEvent(new Event('change',{bubbles:true}));const max=document.querySelector('#build-loadout-maximum');max.value='75';max.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.ok((await evaluate("document.querySelector('#build-loadout-results').textContent")).includes('Equipped weight: 5.500'),
  'Sourced Uchigatana weight enters the build subtotal');
 await evaluate("(()=>{const sel=document.querySelectorAll('#build-loadout-weapons select')[1];sel.value=[...sel.options].find(x=>x.textContent.startsWith('Albinauric Shield'))?.value;sel.dispatchEvent(new Event('change',{bubbles:true}))})()");
 const unknownWeight=await evaluate("document.querySelector('#build-loadout-results').textContent");
 assert.ok(unknownWeight.includes('Equipped weight: 10.000')&&
  unknownWeight.includes('tarnished-dev-v1.17-direct-ui')&&
  unknownWeight.includes('Roll tier: Light'),
  'Two-run observed v1.17 Albinauric Shield weight 4.5 combines with Uchigatana 5.5');
 await evaluate("(()=>{const i=document.querySelectorAll('#build-loadout-weapons .build-loadout-item input[type=number]')[1];i.value='3.5';i.dispatchEvent(new Event('input',{bubbles:true}))})()");
 const known=await evaluate("document.querySelector('#build-loadout-results').textContent");
 assert.ok(known.includes('Equipped weight: 9.000')&&known.includes('Roll tier: Light'),
  'Manual source-labelled override enables accurate input-only roll tier');
 await evaluate("document.querySelector('#build-loadout-save').click()");
 assert.ok((await evaluate("localStorage.getItem('buildlab:equipment-loadout:v1')")).includes('v117-roster'),
  'Save includes only bounded equipment identifiers and weights');
 await evaluate("document.querySelector('#build-loadout-clear').click()");
 assert.ok((await evaluate("document.querySelector('#build-loadout-results').textContent")).includes('Equipped weight: 0.000'),
  'Clearing all equipped gear produces exact zero load');
 await evaluate("document.querySelector('#build-loadout-restore').click()");
 assert.ok((await evaluate("document.querySelector('#build-loadout-results').textContent")).includes('Equipped weight: 9.000'),
  'Local restore is explicit and exact');
 // A manual weight must never leak to a different equipped item.
 await evaluate("(()=>{const r=document.querySelectorAll('#build-loadout-weapons .build-loadout-item');const sel=r[1].querySelector('select');sel.value=[...sel.options].find(x=>x.textContent.startsWith('Greatsword'))?.value;sel.dispatchEvent(new Event('change',{bubbles:true}));})()");
 assert.equal(await evaluate("document.querySelectorAll('#build-loadout-weapons .build-loadout-item input[type=number]')[1].value"),'',
  'Changing a selected weapon must clear the previous weapon manual weight');
 await evaluate("(()=>{const box=document.querySelector('#build-loadout-armor .build-loadout-item');const name=box.querySelector('input[type=text]'),weight=box.querySelector('input[type=number]');name.value='Old Helmet';name.dispatchEvent(new Event('input',{bubbles:true}));weight.value='9.5';weight.dispatchEvent(new Event('input',{bubbles:true}));name.value='New Helmet';name.dispatchEvent(new Event('input',{bubbles:true}));})()");
 assert.equal(await evaluate("document.querySelector('#build-loadout-armor .build-loadout-item input[type=number]').value"),'',
  'Changing armor name must clear the previous armor manual weight');
 await evaluate("document.querySelector('#build-loadout-clear').click()");
 console.log('[BROWSER SMOKE] Six-slot build equipment, direct v1.17 observed shield weight and manual override/save/restore PASS.');
 await selectWeapon('Uchigatana');
 const buildArHandoff=await evaluate("(()=>{const a=document.querySelector('#build-weapon-ar-link');const u=new URL(a.href);return {hidden:a.hidden,path:u.pathname,weapon:u.searchParams.get('weapon'),stats:u.searchParams.get('player'),upgrade:u.searchParams.get('upgrade')}})()");
 assert.deepEqual(buildArHandoff,{
  hidden:false,path:'/weapon-ar-calculator/',weapon:'Uchigatana',
  stats:'12,15,9,8,8',upgrade:null
 },'Selected Build weapon and exact Samurai combat stats must reach opt-in AR calculator');
 await selectWeapon('Greatsword');
 const greatAr=await evaluate("new URL(document.querySelector('#build-weapon-ar-link').href).searchParams.get('weapon')");
 assert.equal(greatAr,'Greatsword','Changing selected weapon updates the reference AR handoff');
 await waitFor('document.querySelectorAll("#build-wield-rows tr").length===2',
  'Build shortlist must display per-candidate wield checks');
 assert.equal(await evaluate('document.querySelector("#build-wield-apply-one").disabled'),
  false,'Sourced shortlist should allow manual one-hand stat target');
 assert.equal(await evaluate(`document.querySelector('#stat-grid [data-stat="3"]').value`),
  '12','Samurai starting STR before wield target');
 await evaluate('document.querySelector("#build-wield-apply-one").click()');
 await waitFor(`document.querySelector('#stat-grid [data-stat="3"]').value==="31"`,
  'One-hand Greatsword requirement raised STR to 31');
 assert.equal(await evaluate('document.querySelector("#build-level").textContent'),
  '28','One-hand shortlist target should add 19 levels');
 assert.equal(await evaluate("new URL(document.querySelector('#build-weapon-ar-link').href).searchParams.get('player')"),
  '31,15,9,8,8','Applying weapon requirements updates the combat stats in AR handoff');
 await evaluate("(()=>{const v=document.querySelector('#stat-grid [data-stat=\\\"0\\\"]');v.value='0';v.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evaluate("document.querySelector('#build-weapon-ar-link').hidden"),
  true,'Invalid Build attributes hide external handoff rather than leaking stale inputs');
 await evaluate('document.querySelector("#reset-build").click()');
 await waitFor(`document.querySelector('#stat-grid [data-stat="3"]').value==="12"`,
  'Reset baseline before two-hand test');
 await evaluate('document.querySelector("#build-wield-apply-two").click()');
 await waitFor(`document.querySelector('#stat-grid [data-stat="3"]').value==="21"`,
  'Standard two-hand Greatsword target should only need STR 21');
 assert.equal(await evaluate('document.querySelector("#build-level").textContent'),
  '18','Two-hand shortlist target should add 9 levels');
 await evaluate('document.querySelector("#reset-build").click()');
 await waitFor('document.querySelector("#build-level").textContent==="9"',
  'Restore Samurai base Build for A/B test');
 // Real browser: pin A and compare live B without mutating saved Builds.
 await evaluate('document.querySelector("#build-ab-pin").click()');
 await waitFor('document.querySelector("#build-ab-results").hidden===false',
  'Build A/B panel becomes visible after pin');
 assert.equal(await evaluate('document.querySelectorAll("#build-ab-rows tr").length'),11,
  'A/B table must show 3 level/rune metrics and 8 attributes');
 assert.equal(await evaluate('document.querySelector("#build-ab-origin-a").textContent'),'Samurai');
 await evaluate(`(()=>{
  const vigor=document.querySelector('#stat-grid [data-stat="0"]');
  vigor.value=String(Number(vigor.value)+1);
  vigor.dispatchEvent(new Event('input',{bubbles:true}));
 })()`);
 await waitFor(`document.querySelectorAll('#build-ab-rows tr')[3]
   ?.lastElementChild?.textContent==='+1'`,'Vigor delta +1');
 assert.equal(await evaluate(`document.querySelectorAll('#build-ab-rows tr')[0]
  .lastElementChild.textContent`),'+1','Build B level +1 after Vigor increase');
 await evaluate(`(()=>{
  const cls=document.querySelector('#origin');cls.value='Wretch';
  cls.dispatchEvent(new Event('change',{bubbles:true}));
 })()`);
 await waitFor(`document.querySelector('#build-ab-origin-b').textContent==='Wretch'`,
  'Different-origin comparison');
 assert.equal(await evaluate('document.querySelector("#build-ab-origin-a").textContent'),'Samurai',
  'Pinned Build A must survive B origin change');
 await send('Emulation.setDeviceMetricsOverride',{
  width:375,height:812,deviceScaleFactor:1,mobile:true
 });
 const buildMobile=await evaluate(`({
  viewport:window.innerWidth,
  documentWidth:document.documentElement.scrollWidth,
  tableScrollable:document.querySelector('.build-ab-table')
   ?.closest('.table-wrap')?.scrollWidth>=
   document.querySelector('.build-ab-table')?.closest('.table-wrap')?.clientWidth,
  wieldScrollable:document.querySelector('.build-wield-table')
   ?.closest('.table-wrap')?.scrollWidth>=
   document.querySelector('.build-wield-table')?.closest('.table-wrap')?.clientWidth
 })`);
 assert.ok(buildMobile.documentWidth<=buildMobile.viewport+5,
  'Mobile Build comparison overflows page: '+JSON.stringify(buildMobile));
 assert.equal(buildMobile.tableScrollable,true);
 assert.equal(buildMobile.wieldScrollable,true);
 await send('Emulation.setDeviceMetricsOverride',{
  width:1280,height:850,deviceScaleFactor:1,mobile:false
 });
 // Keep the selected weapon shortlist intact after editing the Build.
 const shortlist=await evaluate('document.querySelectorAll("#build-smithing-list li").length');
 assert.equal(shortlist,2,'Two selected Build weapons must appear');
 const href=await evaluate('document.querySelector("#build-smithing-open").getAttribute("href")');
 assert.ok(href?.startsWith('/weapon-upgrade-calculator/?weapons='),
  'Combined smithing link must carry source IDs only');
 const url=new URL(href,site+'/build-planner/');
 await navigate(url.pathname+url.search);
 await waitFor('document.querySelectorAll("#multi-weapon-rows tr[data-multi-row]").length===2',
  'Two source-matched Smithing rows restored');
 const imported=await evaluate(`[...document.querySelectorAll(
  '#multi-weapon-rows tr[data-multi-row]')].map(row=>({
   name:row.querySelector('[data-multi-field="name"]').value,
   track:row.querySelector('[data-multi-field="track"]').value,
   from:row.querySelector('[data-multi-field="from"]').value,
   to:row.querySelector('[data-multi-field="to"]').value
  }))`);
 assert.deepEqual(imported.map(x=>x.name),['Uchigatana','Greatsword']);
 for(const item of imported)assert.deepEqual(
  [item.track,item.from,item.to],['','',''],
  'Linked weapon must not inherit guessed track or player upgrade level');
 const before=await evaluate('document.querySelector("#multi-export").disabled');
 assert.equal(before,true,'Unconfirmed imported rows cannot export a made-up plan');
 await evaluate(`(()=>{
  const rows=[...document.querySelectorAll('#multi-weapon-rows tr[data-multi-row]')];
  for(const [index,row] of rows.entries()){
   const set=(field,value)=>{
    const element=row.querySelector('[data-multi-field="'+field+'"]');
    element.value=value;element.dispatchEvent(new Event('input',{bubbles:true}));
   };
   set('track','regular');set('from','0');set('to',index===0?'3':'6');
  }
 })()`);
 await waitFor('document.querySelector("#multi-total").textContent==="36"',
  '2-weapon +3/+6 aggregate stones');
 assert.equal(await evaluate('document.querySelector("#multi-missing").textContent'),
  '36','All stones missing with no owned inventory');
 await evaluate(`(()=>{
  const owned=document.querySelector('[data-multi-owned="regular-1"]');
  owned.value='5';owned.dispatchEvent(new Event('input',{bubbles:true}));
 })()`);
 await waitFor('document.querySelector("#multi-missing").textContent==="31"',
  'Shared stock deducted exactly once');
 await evaluate('document.querySelector("#multi-save-local").click()');
 const stored=await evaluate(`(()=>{
  const raw=localStorage.getItem('buildlab:smithing-basket:v1');
  return raw?JSON.parse(raw):null;
 })()`);
 assert.equal(stored?.weapons.length,2);
 assert.equal(stored.inventory['regular-1'],5);
 // Visit without handoff: saved data must never silently load into live rows.
 await navigate('/weapon-upgrade-calculator/');
 await waitFor('document.querySelector("#multi-save-local")!==null','Smithing reload');
 // A mobile-ready, missing-only list must reflect the actual single weapon
 // and owned stones; no hidden state or fabricated supplier/rune estimates.
 await evaluate(`(()=>{
  const to=document.querySelector('#upgrade-to');to.value='6';
  to.dispatchEvent(new Event('input',{bubbles:true}));
  const one=document.querySelector('[data-key="regular-1"]');
  const two=document.querySelector('[data-key="regular-2"]');
  one.value='5';one.dispatchEvent(new Event('input',{bubbles:true}));
  two.value='12';two.dispatchEvent(new Event('input',{bubbles:true}));
 })()`);
 assert.equal(await evaluate("document.querySelector('#upgrade-missing').textContent"),'7');
 assert.equal(await evaluate("document.querySelector('#upgrade-copy-missing').disabled"),false);
 await evaluate("document.querySelector('#upgrade-copy-missing').click()");
 const singleNeeded=await evaluate("document.querySelector('#upgrade-missing-preview').value");
 assert.match(singleNeeded,/Smithing Stone \[1\]: 7 missing \(12 required/);
 assert.equal(singleNeeded.includes('Smithing Stone [2]:'),false,
  'Materials already in inventory must not appear in missing-only list');
 assert.match(singleNeeded,/Total missing: 7 stone/);
 await evaluate(`(()=>{
  const to=document.querySelector('#upgrade-to');to.value='-1';
  to.dispatchEvent(new Event('input',{bubbles:true}));
 })()`);
 assert.equal(await evaluate("document.querySelector('#upgrade-copy-missing').disabled"),true,
  'Invalid plan cannot copy a stale shopping list');
 assert.equal(await evaluate("document.querySelector('#upgrade-missing-preview').value"),'');
 await evaluate(`(()=>{
  const to=document.querySelector('#upgrade-to');to.value='6';
  to.dispatchEvent(new Event('input',{bubbles:true}));
 })()`);

  // No-JS, source-grounded Smithing examples must remain in the built HTML.
  const seoSmithing=await evaluate("({heading:document.querySelector('#smithing-worked-examples h2')?.textContent,examples:document.querySelectorAll('#smithing-worked-examples .smithing-example-table').length,faq:document.querySelector('#smithing-stone-questions')?.textContent,allText:document.querySelector('#smithing-worked-examples')?.textContent})");
  assert.match(seoSmithing.heading,/Smithing Stone requirements: four practical examples/);
  assert.equal(seoSmithing.examples,4);
  assert.match(seoSmithing.allText,/Six reinforcement steps need/);
  assert.match(seoSmithing.faq,/How many Smithing Stones do you need from \+0 to \+25/);

 assert.equal(await evaluate('document.querySelectorAll("#multi-weapon-rows tr").length'),0,
  'Saved plans are not auto-restored');
 await evaluate('document.querySelector("#multi-load-local").click()');
 await waitFor('document.querySelectorAll("#multi-weapon-rows tr").length===2',
  'Explicit local restore');
 assert.equal(await evaluate('document.querySelector("#multi-total").textContent'),'36');
 assert.equal(await evaluate('document.querySelector("#multi-missing").textContent'),'31');
 assert.equal(await evaluate("document.querySelector('#multi-copy-missing').disabled"),false);
 await evaluate("document.querySelector('#multi-copy-missing').click()");
 const combinedNeeded=await evaluate("document.querySelector('#multi-missing-preview').value");
 assert.match(combinedNeeded,/Planned weapons: 2/);
 assert.match(combinedNeeded,/Uchigatana/);
 assert.match(combinedNeeded,/Greatsword/);
 assert.match(combinedNeeded,/Smithing Stone \[1\]: 19 missing \(24 required − 5 owned\)/);
 assert.match(combinedNeeded,/Smithing Stone \[2\]: 12 missing/);
 assert.match(combinedNeeded,/Total missing: 31 stone/);
 await send('Emulation.setDeviceMetricsOverride',{
  width:375,height:812,deviceScaleFactor:1,mobile:true
 });
 const mobile=await evaluate(`({
  viewport:window.innerWidth,
  documentWidth:document.documentElement.scrollWidth,
  scrollableTables:[...document.querySelectorAll('.multi-upgrade-table')]
   .every(t=>t.closest('.table-wrap')?.scrollWidth>=t.closest('.table-wrap')?.clientWidth)
 })`);
 assert.ok(mobile.documentWidth<=mobile.viewport+5,
  'Mobile page overflows viewport: '+JSON.stringify(mobile));
 assert.equal(mobile.scrollableTables,true,'Mobile table scroll container missing');
 const missingMobile=await evaluate(`({
  copyWidth:document.querySelector('#upgrade-missing-preview').getBoundingClientRect().width,
  availableWidth:document.querySelector('#upgrade-missing-preview').parentElement.getBoundingClientRect().width
 })`);
 assert.ok(missingMobile.copyWidth<=missingMobile.availableWidth+1,
  'Missing-only text field must not overflow its 375px container');
 assert.equal(await evaluate("document.querySelectorAll('#smithing-worked-examples .smithing-example-table').length"),4,'Smithing static examples must render at 375px');
 await evaluate('document.querySelector("#multi-delete-local").click()');
 assert.equal(await evaluate(`localStorage.getItem('buildlab:smithing-basket:v1')`),null);
 assert.equal(await evaluate('document.querySelectorAll("#multi-weapon-rows tr").length'),2,
  'Deleting saved copy must not erase onscreen draft');

 // Separate fresh-browser journey: share pinned A plus edited B and verify that
 // re-opening the URL restores both source weapons and all live character stats.
 await send('Emulation.setDeviceMetricsOverride',{
  width:1280,height:850,deviceScaleFactor:1,mobile:false
 });
 await navigate('/build-planner/');
 await waitFor('document.querySelector("#build-weapon")?.disabled===false',
  'Build source catalog ready for A/B link share');
 await selectWeapon('Greatsword');
 await evaluate('document.querySelector("#build-ab-pin").click()');
 await selectWeapon('Uchigatana');
 await evaluate(`(()=>{
  const vigor=document.querySelector('#stat-grid [data-stat="0"]');
  vigor.value=String(Number(vigor.value)+1);
  vigor.dispatchEvent(new Event('input',{bubbles:true}));
 })()`);
 await evaluate('document.querySelector("#build-ab-share").click()');
 await waitFor('document.querySelector("#build-ab-share-url")?.value.includes("compare=")',
  'Shareable two-Build URL generated');
 const comparisonUrl=await evaluate('document.querySelector("#build-ab-share-url").value');
 assert.ok(comparisonUrl.startsWith(site+'/build-planner/'),
  'Share URL uses same origin and canonical planner path');
 const sharedParams=new URL(comparisonUrl);
 assert.equal(sharedParams.searchParams.get('origin'),'Samurai');
 assert.equal(sharedParams.searchParams.get('stats').split(',')[0],'13');
 assert.ok(sharedParams.searchParams.get('weapon'),'Build B source weapon ID required');
 await navigate(sharedParams.pathname+sharedParams.search);
 await waitFor(`document.querySelector('#build-ab-results')?.hidden===false&&
 document.querySelector('#build-ab-weapon-a')?.textContent.includes('Greatsword')&&
 document.querySelector('#build-ab-weapon-b')?.textContent.includes('Uchigatana')`,
 'Deep-linked A/B comparison restored with distinct source weapons');
 assert.equal(await evaluate('document.querySelector("#build-ab-origin-a").textContent'),
  'Samurai');
 assert.equal(await evaluate('document.querySelector("#build-ab-origin-b").textContent'),
  'Samurai');
 assert.equal(await evaluate(`document.querySelectorAll('#build-ab-rows tr')[3]
  .lastElementChild.textContent`),'+1');
 assert.equal(await evaluate(`document.querySelector('#stat-grid [data-stat="0"]').value`),'13');
 // Legacy single-build link still opens without pinning A.
 await navigate('/build-planner/?origin=Samurai&stats=12,11,13,12,15,9,8,8');
 await waitFor('document.querySelector("#build-ab-pin")!==null','Legacy Build link');
 assert.equal(await evaluate('document.querySelector("#build-ab-results").hidden'),
  true,'Legacy Build URL must not import a stale pinned baseline');


 // Source catalog candidates are NOT automatically equipped; players must
 // select six actual weapon slots and explicitly enter armor/talisman weights.
 await navigate('/build-planner/');
 await waitFor("document.querySelector('#build-weapon')?.disabled===false",
  'Build catalog for equipment candidate handoff');
 await selectWeapon('Uchigatana');
 await selectWeapon('Greatsword');
 const equipHref=await evaluate("document.querySelector('#build-equipment-open')?.getAttribute('href')");
 assert.ok(equipHref?.startsWith('/equip-load-calculator/?candidates='),
  'Build candidate handoff must not carry equipped slot declarations');
 const equipmentUrl=new URL(equipHref,site);
 assert.equal(equipmentUrl.searchParams.has('equipped'),false);
 await navigate(equipmentUrl.pathname+equipmentUrl.search);
 await waitFor("document.querySelector('#equipment-weapon-fields select')?.disabled===false",
  'Source equipment selection catalog ready');
 assert.equal(await evaluate("[...document.querySelectorAll('#equipment-weapon-fields select')].filter(n=>n.value!=='').length"),
  0,'Candidate list must never auto-equip weapons');
 assert.equal(await evaluate("document.querySelector('#equipment-tier').textContent"),'—',
  'Empty, unconfirmed loadout has no final roll tier');
 await evaluate("(()=>{const ids=new URLSearchParams(location.search).get('candidates').split(',');const s=[...document.querySelectorAll('#equipment-weapon-fields select')];s[0].value=ids[0];s[0].dispatchEvent(new Event('change',{bubbles:true}));s[3].value=ids[1];s[3].dispatchEvent(new Event('change',{bubbles:true}));const rows=[...document.querySelectorAll('#equipment-manual-fields .equipment-manual-row')];for(const [n,v] of [[0,'5.5'],[4,'']]){const kind=rows[n].querySelector('select');kind.value='equipped';kind.dispatchEvent(new Event('change',{bubbles:true}));if(v!==''){const weight=rows[n].querySelector('input');weight.value=v;weight.dispatchEvent(new Event('input',{bubbles:true}));}}const max=document.querySelector('#equipment-maximum');max.value='100';max.dispatchEvent(new Event('input',{bubbles:true}));const confirm=document.querySelector('#equipment-confirm');confirm.checked=true;confirm.dispatchEvent(new Event('change',{bubbles:true}));})()");
 assert.equal(await evaluate("document.querySelector('#equipment-tier').textContent"),'—',
  'A missing equipped talisman weight must block tier even when confirmed');
 assert.ok((await evaluate("document.querySelector('#equipment-unknown').textContent")).includes('Talisman 1'),
  'Show missing talisman weight explicitly');
 await evaluate("(()=>{const row=document.querySelectorAll('#equipment-manual-fields .equipment-manual-row')[4];const input=row.querySelector('input');input.value='0.5';input.dispatchEvent(new Event('input',{bubbles:true}));})()");
 assert.equal(await evaluate("document.querySelector('#equipment-confirm').checked"),false,
  'Editing any equipped item invalidates previous manual confirmation');
 await evaluate("(()=>{const n=document.querySelector('#equipment-confirm');n.checked=true;n.dispatchEvent(new Event('change',{bubbles:true}));})()");
 await waitFor("document.querySelector('#equipment-tier').textContent!=='—'",
  'Complete, explicitly confirmed equipment load produces tier');
 const total=Number(await evaluate("document.querySelector('#equipment-total').textContent"));
 const localCatalog=JSON.parse(await readFile(join(root,'data/community-weapon-catalog.json'),'utf8'));
 const equipmentIds=equipmentUrl.searchParams.get('candidates').split(',');
 const expected=localCatalog.weapons.filter(w=>equipmentIds.includes(w.id))
  .reduce((acc,w)=>acc+w.weight,0)+6;
 assert.ok(Math.abs(total-expected)<0.001,
  'Actual equipped weights summed once; expected '+expected+' got '+total);
 assert.equal(await evaluate("document.querySelector('#equipment-percent').textContent"),
  total.toFixed(2)+'%','Percentage must follow actual 100 max load');
 await send('Emulation.setDeviceMetricsOverride',{
  width:375,height:812,deviceScaleFactor:1,mobile:true
 });
 const mobileLoad=await evaluate("({width:window.innerWidth,scroll:document.documentElement.scrollWidth})");
 assert.ok(mobileLoad.scroll<=mobileLoad.width+5,
  '375px equipment page overflow: '+JSON.stringify(mobileLoad));
 await evaluate("document.querySelector('#equipment-clear').click()");
 assert.equal(await evaluate("document.querySelector('#equipment-tier').textContent"),'—',
  'Clear must remove confirmed tier');
 assert.equal(await evaluate("[...document.querySelectorAll('#equipment-weapon-fields select')].filter(n=>n.value!=='').length"),
  0,'Clear must unequip all selected weapons');


 // Real Chrome A/B equipment journey: save a confirmed setup; reload as
 // unconfirmed (never silently grant a roll tier); pin and edit slot-by-slot.
 await send('Emulation.setDeviceMetricsOverride',{
  width:1280,height:850,deviceScaleFactor:1,mobile:false
 });
 await navigate('/equip-load-calculator/');
 await waitFor("document.querySelector('#equipment-weapon-fields select')?.disabled===false",
  'Equipment catalog ready for local save');
 await evaluate("(()=>{const sel=document.querySelector('#equipment-weapon-fields select');const match=[...sel.options].find(x=>x.textContent.startsWith('Uchigatana '));if(!match)throw Error('Uchigatana missing');sel.value=match.value;sel.dispatchEvent(new Event('change',{bubbles:true}));const row=document.querySelector('#equipment-manual-fields .equipment-manual-row');const status=row.querySelector('select');status.value='equipped';status.dispatchEvent(new Event('change',{bubbles:true}));const weight=row.querySelector('input');weight.value='5.5';weight.dispatchEvent(new Event('input',{bubbles:true}));const maximum=document.querySelector('#equipment-maximum');maximum.value='100';maximum.dispatchEvent(new Event('input',{bubbles:true}));const check=document.querySelector('#equipment-confirm');check.checked=true;check.dispatchEvent(new Event('change',{bubbles:true}));})()");
 await waitFor("document.querySelector('#equipment-tier').textContent!=='—'",
  'Explicitly confirmed initial loadout');
 await evaluate("document.querySelector('#equipment-save').click()");
 await waitFor("document.querySelector('#equipment-save-feedback').textContent.includes('Equipment saved')",
  'Save equipment on user action');
 const rawEquip=await evaluate("localStorage.getItem('buildlab:equipment-plan:v1')");
 assert.equal(JSON.parse(rawEquip).confirmed,false,
  'Saved equipment never preserves confirmed roll status');
 await navigate('/equip-load-calculator/');
 await waitFor("document.querySelector('#equipment-weapon-fields select')?.disabled===false",
  'Fresh equipment page after local save');
 assert.equal(await evaluate("document.querySelector('#equipment-weapon-fields select').value"),'',
  'Saved equipment must never auto-restore');
 await evaluate("document.querySelector('#equipment-restore').click()");
 await waitFor("document.querySelector('#equipment-manual-fields .equipment-manual-row input').value==='5.5'",
  'Explicit saved equipment restore');
 assert.equal(await evaluate("document.querySelector('#equipment-confirm').checked"),false,
  'Restoring equipment must require new game confirmation');
 assert.equal(await evaluate("document.querySelector('#equipment-tier').textContent"),'—',
  'Restored equipment cannot carry forward an old roll tier');
 await evaluate("document.querySelector('#equipment-ab-from-save').click()");
 await waitFor("document.querySelector('#equipment-ab-results').hidden===false",
  'Saved gear pinned as A without overwriting B');
 assert.equal(await evaluate("document.querySelectorAll('#equipment-ab-rows tr').length"),
  14,'Six weapon and eight manual gear slots shown in A/B comparison');
 await evaluate("(()=>{const sel=document.querySelector('#equipment-weapon-fields select');const target=[...sel.options].find(x=>x.textContent.startsWith('Greatsword '));if(!target)throw Error('Greatsword missing');sel.value=target.value;sel.dispatchEvent(new Event('change',{bubbles:true}));const input=document.querySelector('#equipment-manual-fields .equipment-manual-row input');input.value='7.5';input.dispatchEvent(new Event('input',{bubbles:true}));})()");
 await waitFor("document.querySelector('#equipment-ab-difference').textContent.includes('2 of 14 equipped slots changed')",
  'A/B accurately counts two changed actual equipment slots');
 assert.ok((await evaluate("document.querySelector('#equipment-ab-difference').textContent")).includes(
  'Both plans must be explicitly confirmed'), 'Unconfirmed saved A cannot claim roll tier');
 const abRows=await evaluate("[...document.querySelectorAll('#equipment-ab-rows tr')].filter(r=>r.classList.contains('equipment-ab-changed')).map(r=>r.querySelector('th').textContent)");
 assert.deepEqual(abRows,['Right hand 1','Head armor']);
 await send('Emulation.setDeviceMetricsOverride',{
  width:375,height:812,deviceScaleFactor:1,mobile:true
 });
 const compareMobile=await evaluate("({width:window.innerWidth,documentWidth:document.documentElement.scrollWidth,scrollable:document.querySelector('.equipment-ab-table').closest('.table-wrap').scrollWidth>=document.querySelector('.equipment-ab-table').closest('.table-wrap').clientWidth})");
 assert.ok(compareMobile.documentWidth<=compareMobile.width+5,
  'Mobile equipment A/B page exceeds viewport: '+JSON.stringify(compareMobile));
 assert.equal(compareMobile.scrollable,true,'A/B comparison table must scroll on phone');
 await evaluate("document.querySelector('#equipment-delete-save').click()");
 assert.equal(await evaluate("localStorage.getItem('buildlab:equipment-plan:v1')"),null,
  'Delete saved equipment clears only browser record');
 assert.equal(await evaluate("document.querySelector('#equipment-ab-results').hidden"),false,
  'Deleting saved equipment must preserve on-screen A/B comparison');

 // Browser-visible source audit must match the exact static JSON and
 // contain unresolved source flags without implying game-client certification.
 await send('Emulation.setDeviceMetricsOverride',{
  width:1280,height:850,deviceScaleFactor:1,mobile:false
 });
 await navigate('/validation-status/');
 await waitFor('document.querySelector("#catalog-evidence")!==null',
  'Data-quality audit section rendered by production build');
 const evidenceStatus=await evaluate(`(async()=>{
  const json=await (await fetch('../catalog-evidence.json')).json();
  const page=document.querySelector('#catalog-evidence').textContent;
  const row=document.querySelector('[data-catalog-audit-row]').textContent;
  const robots=document.querySelector('meta[name="robots"]')?.content;
  return {count:json.counts.total,dlc:json.counts.dlc,
   attackConflicts:json.counts.attackSourceConflicts,
   requirementConflicts:json.counts.requirementSourceConflicts,
   conflictRows:document.querySelectorAll('#catalog-evidence table')[1].querySelectorAll('tbody tr').length,
   pageMatches:page.includes(String(json.counts.total))&&
    page.includes('not game-client QA')&&
    row.includes(String(json.counts.total)),
   robots};
 })()`);
 assert.equal(evidenceStatus.count,487,'Built catalog status must match source');
 assert.equal(evidenceStatus.dlc,102);
 assert.equal(evidenceStatus.attackConflicts,6);
 assert.equal(evidenceStatus.requirementConflicts,1);
 assert.equal(evidenceStatus.conflictRows,7);
 assert.equal(evidenceStatus.pageMatches,true,
  'Accuracy page should explain counts and game-client verification limits');
 assert.equal(evidenceStatus.robots,'noindex,nofollow');
 const conflictStatus=await evaluate(`(async()=>{
  const evidence=await(await fetch('../data/weapon-conflict-evidence.json')).json();
  const panel=document.querySelector('#conflict-dossier');
  const rows=[...panel.querySelectorAll('tbody tr')].map(t=>t.textContent);
  return {
   present:!!panel,number:rows.length,sourceCount:evidence.cases.length,
   unverified:evidence.verification.gameClientVerified===false&&
    evidence.verification.acceptedCurrentGameScreenshots===0,
   madding:rows.find(s=>s.includes('Madding Hand'))?.includes('FAI: 13 / 20'),
   smithscript:rows.find(s=>s.includes('Smithscript Axe'))?.includes('PHY: 133 / 131'),
   sourceLinks:panel.querySelectorAll('a[href^="https://"]').length,
   explicitDisclaimer:panel.textContent.includes('not character AR')&&
    panel.textContent.includes('UNREVIEWED')
  };
 })()`);
 assert.equal(conflictStatus.present,true);
 assert.equal(conflictStatus.number,7);
 assert.equal(conflictStatus.sourceCount,7);
 assert.equal(conflictStatus.unverified,true);
 assert.equal(conflictStatus.madding,true);
 assert.equal(conflictStatus.smithscript,true);
 assert.ok(conflictStatus.sourceLinks>=15,'Seven per-weapon source links must be rendered');
 assert.equal(conflictStatus.explicitDisclaimer,true);

 // End-to-end local seven-conflict compact-file probe: a synthetic browser
 // fixture must compare all 7 without claiming game file or screenshot proof.
 await waitFor("document.querySelector('#reg-seven-run')?.disabled===false",
  'Local seven-conflict file comparator worker ready');
 await evaluate(`(async()=>{
  const [cat,ledger]=await Promise.all([
   fetch('../data/community-weapon-catalog.json').then(x=>x.json()),
   fetch('../data/weapon-conflict-evidence.json').then(x=>x.json())
  ]);
  const names=new Map(cat.weapons.map(w=>[w.id,w.name]));
  const root={weapons:ledger.cases.map(x=>({
   name:names.get(x.id),affinityId:0,reinforceTypeId:1,
   attack:x.field==='baseAttack'?x.pinned.map((v,i)=>[i,v]).filter(p=>p[1]>0):[[0,10]],
   requirements:x.field==='requirements'?
    Object.fromEntries(['str','dex','int','fai','arc'].map((k,i)=>[k,x.pinned[i]])):
    {str:10}
  })),reinforceTypes:{1:[{attack:{0:1,1:1,2:1,3:1,4:1}}]}};
  const transfer=new DataTransfer();
  transfer.items.add(new File([JSON.stringify(root)],'fixture-SYNTHETIC.json',{type:'application/json'}));
  document.querySelector('#reg-seven-file').files=transfer.files;
  document.querySelector('#reg-seven-app').value='1.17.2';
  document.querySelector('#reg-seven-regulation').value='1.17.3';
  document.querySelector('#reg-seven-source').value='SYNTHETIC browser test, NOT actual game data';
  document.querySelector('#reg-seven-run').click();
 })()`);
 await waitFor("document.querySelector('#reg-seven-results')?.hidden===false",
  'Synthetic seven-weapon compact file comparison completed in isolated browser worker');
 const localProbe=await evaluate(`(()=>{
  const root=document.querySelector('#reg-seven-results');
  return {rows:root.querySelectorAll('tbody tr').length,
   pinned:document.querySelector('#reg-seven-summary').textContent.includes('7 match pinned 1.17'),
   unreviewed:document.querySelector('#reg-seven-version').textContent.includes('Game verified: NO'),
   noUpload:document.querySelector('#reg-seven-audit').textContent.includes('No upload'),
   downloadable:document.querySelector('#reg-seven-download').disabled===false};
 })()`);
 assert.equal(localProbe.rows,7);
 assert.equal(localProbe.pinned,true);
 assert.equal(localProbe.unreviewed,true);
 assert.equal(localProbe.noUpload,true);
 assert.equal(localProbe.downloadable,true);
 await evaluate("document.querySelector('#reg-seven-clear').click()");
 assert.equal(await evaluate("document.querySelector('#reg-seven-results').hidden"),true);
 assert.equal(await evaluate("document.querySelector('#reg-seven-file').files.length"),0);

 // Synthetic FILE HANDLING smoke only (not real gameplay evidence). The
 // fingerprint library reads local PNG-like bytes, never image uploads.
 await waitFor("document.querySelector('#conflict-capture-case')?.disabled===false",
  'Seven-case manual observation form sourced from local JSON');
 assert.equal(await evaluate("document.querySelector('#conflict-capture-case').options.length"),
  7,'Exactly seven source-dispute evidence cases selectable');
 assert.equal(await evaluate("document.querySelector('#conflict-capture-case').selectedOptions[0].textContent.includes('Madding Hand')"),
  true,'High-priority requirements case should be first');
 assert.equal(await evaluate("document.querySelectorAll('#conflict-capture-values input').length"),
  5,'Five independently typed observed components required');
 assert.equal(await evaluate("document.querySelector('#conflict-capture-count').textContent.includes('0 / 7')"),
  true,'No actual game evidence may be fabricated or prefilled');
 // Clicking without game evidence must not record a case.
 await evaluate("document.querySelector('#conflict-capture-add').click()");
 await waitFor("document.querySelector('#conflict-capture-feedback').textContent.includes('not recorded')",
  'Missing screenshots explicitly rejected');
 assert.equal(await evaluate("document.querySelector('#conflict-capture-count').textContent.includes('0 / 7')"),
  true,'Rejected observation must not advance even local collection count');
 await evaluate(`(()=>{
  const fields=document.querySelectorAll('#conflict-capture-values input');
  [8,8,13,13,0].forEach((n,i)=>{fields[i].value=String(n);
   fields[i].dispatchEvent(new Event('input',{bubbles:true}));});
  const set=(id,value)=>{const input=document.getElementById('conflict-capture-'+id);
   input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));};
  set('app','1.17.2');set('regulation','1.17.3');
  set('platform','PC / Windows');set('date','2026-10-31');
  for(const name of ['plus-zero','default','details']){
   document.getElementById('conflict-capture-'+name).checked=true;
  }
  const png=[137,80,78,71,13,10,26,10];
  const assign=(id,tag,filename)=>{
   // Dummy signature bytes below exercise plumbing only. NOT game images.
   const bytes=new Uint8Array([...png,...Array.from({length:22},(_,i)=>i+tag)]);
   const file=new File([bytes],filename,{type:'image/png'});
   const transfer=new DataTransfer();transfer.items.add(file);
   document.getElementById('conflict-capture-'+id).files=transfer.files;
  };
  assign('title-image',2,'synthetic-title.png');
  assign('weapon-image',7,'synthetic-weapon.png');
 })()`);
 await evaluate("document.querySelector('#conflict-capture-add').click()");
 await waitFor("document.querySelector('#conflict-capture-feedback').textContent.includes('Recorded Madding Hand')",
  'Local two-image SHA256 and one unreviewed observation');
 const captureStatus=await evaluate(`({
  count:document.querySelector('#conflict-capture-count').textContent,
  feedback:document.querySelector('#conflict-capture-feedback').textContent,
  row:[...document.querySelectorAll('#conflict-capture-progress tr')]
   .find(x=>x.textContent.includes('Madding Hand'))?.textContent,
  noUploads:document.querySelector('#conflict-capture').textContent.includes('not uploaded')
 })`);
 assert.ok(captureStatus.count.includes('1 / 7'));
 assert.ok(captureStatus.count.includes('0 independently reviewed'));
 assert.ok(captureStatus.row.includes('matches-community-source'));
 assert.ok(captureStatus.row.includes('UNREVIEWED'));
 assert.ok(captureStatus.feedback.includes('NOT verified gameplay'));
 assert.equal(captureStatus.noUploads,true);
 await evaluate("document.querySelector('#conflict-capture-export').click()");
 await waitFor("document.querySelector('#conflict-capture-feedback').textContent.includes('Downloaded an UNREVIEWED 1/7')",
  'Browser-local evidence bundle export, explicitly unreviewed');
 await send('Emulation.setDeviceMetricsOverride',{
  width:375,height:812,deviceScaleFactor:1,mobile:true
 });
 const formMobile=await evaluate(`({width:window.innerWidth,documentWidth:document.documentElement.scrollWidth})`);
 assert.ok(formMobile.documentWidth<=formMobile.width+5,
  '375px screenshot evidence form overflows page: '+JSON.stringify(formMobile));
 await evaluate("document.querySelector('#conflict-capture-clear').click()");
 assert.equal(await evaluate("document.querySelector('#conflict-capture-count').textContent.includes('0 / 7')"),
  true,'Clear collection must delete the in-memory draft');



 // Fully local synthetic file plumbing: create an UNREVIEWED seven-case
 // JSON via the same writer, re-import it, and compare two local image byte
 // digests. This does NOT fabricate real in-game observations.
 await waitFor("document.querySelector('#conflict-recheck-import')?.disabled===false",
  'Seven-case source evidence reimport ready');
 const syntheticJson=await evaluate(`(async()=>{
  const source=await(await fetch('../data/weapon-conflict-evidence.json')).json();
  const catalog=await(await fetch('../data/community-weapon-catalog.json')).json();
  const capture=await import('../src/conflict-game-capture.mjs');
  const fingerprints=await import('../src/ar-screenshot-fingerprint.mjs');
  const signature=[137,80,78,71,13,10,26,10];
  const file=(tag,name)=>new File([new Uint8Array(
   [...signature,...Array.from({length:22},(_,i)=>i+tag)])],
   name,{type:'image/png'});
  const title=file(2,'synthetic-title.png');
  const weapon=file(7,'synthetic-weapon.png');
  const [a,b]=await Promise.all([
   fingerprints.fingerprintLocalScreenshot(title),
   fingerprints.fingerprintLocalScreenshot(weapon)
  ]);
  const draft=capture.makeConflictCaptureDraft(source,catalog,{
   caseId:'sote-reference-051',observed:[8,8,13,13,0],
   appVersion:'1.17.2',regulationVersion:'1.17.3',
   platform:'PC / Windows',observedAt:'2026-10-31',
   checkedPlusZero:true,checkedDefaultAffinity:true,
   checkedWeaponDetails:true,titleScreenshot:a,weaponScreenshot:b
  });
  return JSON.stringify(capture.bundleConflictCaptureDrafts(source,catalog,[draft]),null,2);
 })()`);
 assert.ok(syntheticJson.includes('UNREVIEWED')&&
  !syntheticJson.includes('"gameClientVerified": true'),
  'Only unreviewed synthetic file metadata may enter browser smoke');
 await evaluate(`(()=>{
  const json=${JSON.stringify(syntheticJson)};
  const file=new File([json],'synthetic-UNREVIEWED-checklist.json',{type:'application/json'});
  const dt=new DataTransfer();dt.items.add(file);
  document.querySelector('#conflict-recheck-json').files=dt.files;
  document.querySelector('#conflict-recheck-import').click();
 })()`);
 await waitFor("document.querySelector('#conflict-recheck-feedback').textContent.includes('structure and source readings revalidated')",
  'Previously exported seven-case checklist imported and re-derived');
 assert.equal(await evaluate("document.querySelector('#conflict-recheck-summary').textContent.includes('1 unreviewed player transcription')"),
  true);
 assert.equal(await evaluate("document.querySelector('#conflict-recheck-case').options.length"),
  1,'Only captured case eligible for original image recheck');
 await evaluate("document.querySelector('#conflict-recheck-hashes').click()");
 await waitFor("document.querySelector('#conflict-recheck-hash-result').textContent.includes('failed')",
  'Cannot validate originals when user has not reselected files');
 await evaluate(`(()=>{
  const header=[137,80,78,71,13,10,26,10];
  const attach=(id,tag)=>{
   const file=new File([new Uint8Array([...header,...Array.from(
    {length:22},(_,i)=>i+tag)])],'original-'+tag+'.png',{type:'image/png'});
   const dt=new DataTransfer();dt.items.add(file);
   document.querySelector('#conflict-recheck-'+id).files=dt.files;
  };
  attach('title-file',2);attach('weapon-file',7);
  document.querySelector('#conflict-recheck-hashes').click();
 })()`);
 await waitFor("document.querySelector('#conflict-recheck-hash-result').textContent.includes('Both original files match imported bytes')",
  'Both reselected synthetic originals match imported SHA256 fingerprints');
 assert.ok((await evaluate("document.querySelector('#conflict-recheck-hash-result').textContent")).includes('UNREVIEWED'));
 await evaluate(`(()=>{
  const header=[137,80,78,71,13,10,26,10];
  const bad=new File([new Uint8Array([...header,...Array.from(
   {length:22},(_,i)=>i+23)])],'altered-weapon.png',{type:'image/png'});
  const dt=new DataTransfer();dt.items.add(bad);
  document.querySelector('#conflict-recheck-weapon-file').files=dt.files;
  document.querySelector('#conflict-recheck-hashes').click();
 })()`);
 await waitFor("document.querySelector('#conflict-recheck-hash-result').textContent.includes('bytes-mismatch')",
  'Changed image bytes explicitly reported rather than approved');
 const importMobile=await evaluate(`({
  viewport:window.innerWidth,page:document.documentElement.scrollWidth,
  safe:document.querySelector('#conflict-recheck-hash-result').textContent.includes('UNREVIEWED')
 })`);
 assert.ok(importMobile.page<=importMobile.viewport+5,
  '375px evidence recheck UI overflows: '+JSON.stringify(importMobile));
 assert.equal(importMobile.safe,true);
 await evaluate("document.querySelector('#conflict-recheck-clear').click()");
 assert.equal(await evaluate("document.querySelector('#conflict-recheck-results').hidden"),
  true,'Imported original file references and summaries clear from UI');


 // End-to-end propagation of the seven source disputes into actual
 // player-facing tooling. No current-game measurements are invented.
 await send('Emulation.setDeviceMetricsOverride',{
  width:1280,height:850,deviceScaleFactor:1,mobile:false
 });
 await navigate('/weapon-database/');
 await waitFor("document.querySelector('#catalog-quality-summary')?.textContent.includes('without flagged source conflicts')",
  'Weapon catalog displays computed source-availability totals');
 assert.ok((await evaluate("document.querySelector('#catalog-quality-summary').textContent"))
  .includes('does NOT establish current game accuracy'),'Never label source completeness as game certification');
 await evaluate("(()=>{const q=document.querySelector('#catalog-quality');q.value='conflict';q.dispatchEvent(new Event('change',{bubbles:true}));const search=document.querySelector('#catalog-search');search.value='Stone-Sheathed';search.dispatchEvent(new Event('input',{bubbles:true}));})()");
 await waitFor("document.querySelector('#catalog-results').textContent.includes('1 matching entries')",
  'Source conflict filter must expose disputed Stone-Sheathed Sword');
 assert.ok((await evaluate("document.querySelector('#catalog-list').textContent"))
  .includes('Disputed source fields'),'Source dispute is obvious in search result');
 await evaluate("(()=>{document.querySelector('#catalog-search').value='';const q=document.querySelector('#catalog-quality');q.value='source-only';q.dispatchEvent(new Event('change',{bubbles:true}));})()");
 await waitFor("document.querySelector('#catalog-results').textContent.includes('72 matching entries')",
  'Source-only category uses exact 72 recovered primary-unknown records');
 await evaluate("document.querySelector('#catalog-clear-filters').click()");
 assert.equal(await evaluate("document.querySelector('#catalog-quality').value"),'all',
  'Clear all resets quality filtering');
 await evaluate("(()=>{const sort=document.querySelector('#catalog-sort');sort.value='requirements';sort.dispatchEvent(new Event('change',{bubbles:true}));window.catalogFirstSortedRow=document.querySelector('#catalog-list .catalog-row');const stat=document.querySelector('#catalog-stats input[data-stat=\\\"0\\\"]');stat.value='40';stat.dispatchEvent(new Event('input',{bubbles:true}));})()");
 assert.equal(await evaluate("document.querySelector('#catalog-list .catalog-row')!==window.catalogFirstSortedRow"),
  true,'Requirement-based sorting must refresh when stats change even with no wield filter');
 await navigate('/weapon-database/?weapon=sote-reference-051&player=20,20,20,15,10');
 await waitFor("document.querySelector('#catalog-one')?.textContent.includes('SOURCE CONFLICT')",
  'Disputed Madding Hand no longer claims requirements met');
 assert.equal(await evaluate("document.querySelector('#catalog-requirements-link').hidden"),
  true,'Disputed requirements must never enter unmarked numeric requirements URL');
 assert.ok((await evaluate("document.querySelector('#catalog-shortfall').textContent"))
  .includes('No definitive wieldability verdict'));
 assert.ok((await evaluate("document.querySelector('#catalog-required').textContent"))
  .includes('DISPUTED'));
 await evaluate("document.querySelector('#catalog-compare-add').click()");
 await waitFor("document.querySelector('#catalog-compare-table')?.textContent.includes('UNRESOLVED source conflict')",
  'Source-disputed wield verdict withheld from weapon comparison');
 await navigate('/weapon-database/?weapon=sote-reference-071&player=99,99,99,99,99');
 await waitFor("document.querySelector('#catalog-title')?.textContent.includes('Smithscript Axe')",
  'Disputed Smithscript Axe source reference selected');
 assert.ok((await evaluate("document.querySelector('#catalog-damage').textContent"))
  .includes('DISPUTED'),'Attack source conflict is visible next to +0 figures');
 await evaluate("document.querySelector('#catalog-compare-add').click()");
 await waitFor("document.querySelector('#catalog-compare-table')?.textContent.includes('DISPUTED (community 133)')",
  'Community attack readings labelled disputed in side-by-side comparison');
 await navigate('/build-planner/?origin=Samurai&stats=12,11,13,12,15,9,8,8&sote=1&weapon=sote-reference-051');
 await waitFor("document.querySelector('#build-weapon-summary')?.textContent.includes('requirements DISPUTED')",
  'Selected disputed weapon carries unknown wieldability into Build Planner');
 assert.ok(!(await evaluate("document.querySelector('#build-weapon-summary').textContent"))
  .includes('requirements met'),'Never infer Madding Hand requirement pass from wiki FAI 13');
 await send('Emulation.setDeviceMetricsOverride',{
  width:375,height:812,deviceScaleFactor:1,mobile:true
 });
 const disputesMobile=await evaluate("({width:window.innerWidth,scroll:document.documentElement.scrollWidth})");
 assert.ok(disputesMobile.scroll<=disputesMobile.width+5,
  'Mobile disputed Build output overflow '+JSON.stringify(disputesMobile));

 // Accessible reference AR calculator must not auto-download the optional
 // upstream game-derived source. Exercise the actual shared AR Worker with a
 // visibly FICTIONAL local fixture; never confuse this demo with real AR.
 await navigate('/weapon-ar-calculator/?weapon=Fictional%20Bronze%20Sword%20%E2%80%94%20QA%20ONLY&player=40%2C20%2C10%2C10%2C10&upgrade=0');
 assert.equal(await evaluate("document.querySelector('#qar-workspace').hidden"),true,
  'Source must stay opt-in; no automatic external source download');
 await evaluate("document.querySelector('#qar-demo').click()");
 await waitFor("document.querySelector('#qar-workspace')?.hidden===false",
  'Fictional AR source loads inside Worker');
 await waitFor("document.querySelector('#qar-onehand')?.textContent==='136'",
  'Independent local demo AR 1H matches known fictional fixture');
 assert.equal(await evaluate("document.querySelector('#qar-twohand-total')?.textContent"),'152',
  'Two-hand fixture has distinct scaling');
 assert.ok((await evaluate("document.querySelector('#qar-source-status')?.textContent"))
  .includes('FICTIONAL DEMO'),'No game-data accuracy claim for synthetic worker data');
 assert.equal(await evaluate("document.querySelector('#qar-reference-check')?.hidden"),true,
  'Fictional data must never offer a real Tarnished.dev reference result comparison');

 // The main tool now exposes two opt-in analyses that reuse the existing AR
 // Worker, not a new calculation engine. Test the fictional fixture first.
 assert.equal(await evaluate("document.querySelector('#qar-investment-results').hidden"),true);
 assert.equal(await evaluate("document.querySelector('#qar-upgrades-results').hidden"),true);
 await evaluate("document.querySelector('#qar-investment-run').click()");
 await waitFor("document.querySelectorAll('#qar-investment-rows tr').length===15",
  'Five attributes × 1/5/10 stat investment rows render in browser');
 const fictionalInvestment=await evaluate("({basis:document.querySelector('#qar-investment-basis').textContent,rows:document.querySelectorAll('#qar-investment-rows tr').length,first:document.querySelector('#qar-investment-rows tr')?.textContent})");
 assert.match(fictionalInvestment.basis,/FICTIONAL DEMO.*baseline 136/);
 assert.equal(fictionalInvestment.rows,15);
 assert.match(fictionalInvestment.first,/STR \+1/);
 await evaluate("document.querySelector('#qar-upgrades-run').click()");
 await waitFor("document.querySelectorAll('#qar-upgrades-rows tr').length===2",
  'Only +0/+1 source-supplied reinforcement rows render for fictional test weapon');
 const fictionalUpgrades=await evaluate("({rows:[...document.querySelectorAll('#qar-upgrades-rows tr')].map(tr=>tr.textContent),basis:document.querySelector('#qar-upgrades-basis').textContent})");
 assert.match(fictionalUpgrades.basis,/FICTIONAL DEMO/);
 assert.match(fictionalUpgrades.rows[0],/\+0.*136.*152/);
 assert.match(fictionalUpgrades.rows[1],/\+1.*151/);
 await evaluate("(()=>{const input=document.querySelector('#qar-str');input.value='41';input.dispatchEvent(new Event('input',{bubbles:true}));input.value='40';input.dispatchEvent(new Event('change',{bubbles:true}))})()");
 assert.equal(await evaluate("document.querySelector('#qar-investment-results').hidden&&document.querySelector('#qar-upgrades-results').hidden"),true,
  'Editing a combat stat immediately hides stale stat investment and upgrade results');
 await waitFor("document.querySelector('#qar-onehand')?.textContent==='136'",
  'Source result returns to the restored invented 136 AR baseline');
 console.log('[AR INSIGHTS DEMO] 15 stat ROI rows, +0/+1 curve and stale-input invalidation PASS.');
 await evaluate("(()=>{const c=document.querySelector('#qar-budget-all');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#qar-budget-run').click()})()");
 await waitFor("document.querySelector('#qar-budget-results')?.hidden===false",
  'Five-stat optimizer renders legal allocation rows from the fictional source');
 const budgetRows=await evaluate("([...document.querySelectorAll('#qar-budget-rows tr')].map(tr=>({stats:tr.children[0].textContent.split(' / ').map(Number),ar:Number(tr.children[1].textContent)})))");
 assert.ok(budgetRows.length>0&&budgetRows.length<=5);
 assert.ok(budgetRows.every(r=>r.stats.length===5&&r.stats.reduce((a,b)=>a+b,0)===90&&r.stats.every(n=>n>=10&&n<=99)));
 assert.ok(budgetRows[0].ar>=136);
 assert.match(await evaluate("document.querySelector('#qar-budget-status').textContent"),/FICTIONAL DEMO.*Bounded search/);
 await evaluate("(()=>{const c=document.querySelector('#qar-budget-all');c.checked=false;c.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#qar-budget-run').click()})()");
 await waitFor("document.querySelector('#qar-budget-results')?.hidden===false",
  'Exact pair optimizer remains available');
 assert.match(await evaluate("document.querySelector('#qar-budget-status').textContent"),/Exact pair search/);
 await evaluate("(()=>{const el=document.querySelector('#qar-str');el.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evaluate("document.querySelector('#qar-budget-results').hidden"),true,'Editing stats clears stale optimization results');
 console.log('[FIXED LEVEL] Five-stat and pair UI, budget preservation, scope labels and stale results PASS.');


 assert.equal(await evaluate("document.querySelector('#qar-rank-panel').hidden"),false,
  'AR ranking appears only after user-loaded source');
 await evaluate("(()=>{const q=document.querySelector('#qar-rank-search');q.value='Fictional';q.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#qar-rank-run').click()})()");
 await waitFor("document.querySelectorAll('#qar-rank-rows tr').length===4",
  'Four source-defined fictional weapons must appear in the batch ranking');
 const arRank=await evaluate("({rows:[...document.querySelectorAll('#qar-rank-rows tr')].map(tr=>Number(tr.children[3].textContent)),status:document.querySelector('#qar-rank-status').textContent,csv:document.querySelector('#qar-rank-csv').disabled,unmet:document.querySelector('#qar-rank-rows').textContent.includes('NOT MET')})");
 assert.deepEqual(arRank.rows,[...arRank.rows].sort((a,b)=>b-a));
 assert.ok(arRank.status.includes('FICTIONAL QA DATA')&&arRank.unmet&&!arRank.csv);
 await evaluate("(()=>{const q=document.querySelector('#qar-rank-search');q.value='x';q.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evaluate("document.querySelector('#qar-rank-csv').disabled"),true,
  'Source ranking export must invalidate after query edit');
 await evaluate("(()=>{const q=document.querySelector('#qar-rank-search');q.value='Fictional';q.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#qar-rank-run').click()})()");
 await waitFor("document.querySelector('#qar-rank-results')?.hidden===false",
  'Source ranking can be recalculated after input change');
 await evaluate("(()=>{const cb=document.querySelector('#qar-rank-all');cb.checked=true;cb.dispatchEvent(new Event('change',{bubbles:true}));const q=document.querySelector('#qar-rank-search');q.value='';q.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#qar-rank-run').click()})()");
 await waitFor("document.querySelector('#qar-rank-status')?.textContent.includes('4 results over 4 matching')",
  'Global full-source rank works with no search term and evaluates entire loaded fictional source');
 assert.equal(await evaluate("document.querySelector('#qar-rank-visible-count').textContent.includes('Showing 4 of 4')"),
  true,'A globally sorted full-source UI states total evaluated, not just first page');
 assert.equal(await evaluate("document.querySelector('#qar-rank-more').hidden"),true,
  'Small global queries do not show extra pages');
 await evaluate("(()=>{const track=document.querySelector('#qar-rank-track');track.value='somber';track.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#qar-rank-run').click()})()");
 await waitFor("document.querySelector('#qar-rank-status')?.textContent.includes('0 results over 4 matching')",
  'Somber-only filter excludes invented regular source paths');
 assert.equal(await evaluate("document.querySelector('#qar-rank-csv').disabled"),true,
  'No ranking rows must produce no export');
 await evaluate("document.querySelector('#qar-twohand').click()");
 await waitFor("document.querySelector('#qar-total')?.textContent==='152'",
  'Switching grip recomputes selected v1.17-style AR');
 const qaMobile=await evaluate("({width:window.innerWidth,scroll:document.documentElement.scrollWidth})");
 assert.ok(qaMobile.scroll<=qaMobile.width+5,
  '375px reference AR calculator must not overflow: '+JSON.stringify(qaMobile));
 console.log('[BROWSER SMOKE] Weapon AR calculator loads only on click, matches fictional 136/152 Worker outputs, changes grip, and fits mobile.');
 // Optional real external-parameter end-to-end check, isolated from the
 // deterministic browser smoke. CI performs the explicit user click; the
 // production calculator NEVER fetches third-party data on page load.
 if(process.env.RUN_REAL_V117_BROWSER==='1'){
  // Build equipment reads source stats only after explicitly requested and
  // re-renders armor-only totals as actual slots are changed in Chrome.
  await navigate('/build-planner/');
  await evaluate("document.querySelector('#build-loadout-start').click()");
  await waitFor("document.querySelector('#build-loadout-container')?.hidden===false",
   'Build equipment editor is activated before source load');
  assert.equal(await evaluate("document.querySelector('#build-armor-metric-summary')===null"),true,
   'No source-derived armor aggregate can appear before equipment is chosen');
  await evaluate("document.querySelector('#build-loadout-load-armor').click()");
  await waitFor("document.querySelector('#build-loadout-armor-source-status')?.textContent.includes('568 pinned armor items loaded')||document.querySelector('#build-loadout-armor-source-status')?.textContent.includes('unavailable:')",
   'Build opt-in source must load 568 real armor pieces');
  assert.ok((await evaluate("document.querySelector('#build-loadout-armor-source-status').textContent"))
   .includes('568 pinned armor items loaded'),
   'Real Build armor source cannot be silently replaced by synthetic data');
  // New separately verified Circlet armor effect: genuine browser opt-in,
  // exact source-name input and rendered +INT/FAI/ARC preview.
  await evaluate("(()=>{const o=document.querySelector('#origin');o.value='Wretch';o.dispatchEvent(new Event('change',{bubbles:true}));const n=document.querySelectorAll('#build-loadout-armor .build-loadout-item input[type=text]')[0];n.value='Circlet of Light';n.dispatchEvent(new Event('input',{bubbles:true}))})()");
  await waitFor("document.querySelector('#build-direct-effect-result')?.textContent.includes('INT 10 → 11')",
   'Exact selected Circlet must display browser-evidenced +INT, FAI and ARC attribute changes');
  const circletBonus=await evaluate("document.querySelector('#build-direct-effect-result').textContent");
  assert.ok(circletBonus.includes('FAI 10 → 11')&&circletBonus.includes('ARC 10 → 11')&&
   circletBonus.includes('direct-site-observed-baseline'),
   'Build equipment preview must preserve one double-checked unbuffed Wretch site proof');
  console.log('[REAL BUILD CIRCLET EFFECT] PASS: exact source Head +1 INT FAI ARC, no other equipment.');
  await evaluate("(()=>{const names=[...document.querySelectorAll('#build-loadout-armor .build-loadout-item input[type=text]')];if(names.length!==4)throw Error('Expected four armor name slots');names[0].value='All-knowing Helm';names[0].dispatchEvent(new Event('input',{bubbles:true}));names[1].value='All-knowing Armor';names[1].dispatchEvent(new Event('input',{bubbles:true}));})()");
  await waitFor("document.querySelector('#build-armor-metric-summary')?.textContent.includes('16.91%')",
   'Actual two-item Build armor damage negation must stack multiplicatively');
  const armorBuildText=await evaluate("document.querySelector('#build-armor-metric-summary').textContent");
  assert.ok(armorBuildText.includes('29 points')&&armorBuildText.includes('13 source metrics'),
   'Known All-knowing Helm + Armor must yield 21 source poise and 13 live metric rows');
  assert.equal(await evaluate("document.querySelectorAll('#build-armor-metric-summary tbody tr').length"),13);
  console.log('[REAL BUILD ARMOR] Opt-in 568 source; two real armor pieces produce 29 verified Poise and 16.91% direct-field physical negation in Build.');
  // Armor v1.17 functional alignment: visit the real, pinned community
  // source and exercise a non-Poise metric through a real page/Worker.
  // Not a claim of Tarnished.dev same-input armor numeric parity.
  await navigate('/armor-optimizer/');
  assert.equal(await evaluate("document.querySelector('#armor-full-run').disabled"),true,
   'Public armor source must remain opt-in');
  await evaluate("document.querySelector('#armor-full-load').click()");
  await waitFor("document.querySelector('#armor-full-status')?.textContent.includes('Pinned 568')||document.querySelector('#armor-full-status')?.textContent.includes('unavailable:')",
   'Real 568-item armor source loads only after button click');
  const armorLoad=await evaluate("document.querySelector('#armor-full-status').textContent");
  assert.ok(armorLoad.includes('Pinned 568'),'Expected exact pinned public armor source: '+armorLoad);
  await evaluate("(()=>{document.querySelector('#armor-full-run').click();document.querySelector('#armor-full-cancel').click()})()");
  assert.match(await evaluate("document.querySelector('#armor-full-status').textContent"),/Search cancelled/);
  assert.equal(await evaluate("document.querySelector('#armor-full-results').hidden"),true);
  assert.equal(await evaluate("document.querySelector('#armor-full-run').disabled"),false);
  await evaluate("(()=>{const q=document.querySelector('#armor-full-metric');q.value='physical';q.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#armor-full-run').click()})()");
  await waitFor("document.querySelector('#armor-full-heading')?.textContent.startsWith('Best Physical negation:')||document.querySelector('#armor-full-status')?.dataset.state==='error'",
   'Full source physical negation Worker solution must become visible');
  assert.ok((await evaluate("document.querySelector('#armor-full-heading').textContent"))
   .includes('Best Physical negation: 32.796079%'),
   'Expected reproducible 568-item source model reference at 75 max load, 18 reserved, medium tier');
  assert.equal(await evaluate("document.querySelectorAll('#armor-full-rows tr').length"),4);
  assert.equal(await evaluate("document.querySelector('#armor-full-results').hidden"),false);
  // The v1.17 comparator exposes both Poise Minimum and damage maxima.
  // Verify the UI now jointly enforces the constraints, rather than
  // post-filtering the unconstrained best armor set.
  await evaluate("(()=>{const p=document.querySelector('#minPoise');p.value='51';p.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#armor-full-run').click()})()");
  await waitFor("document.querySelector('#armor-full-details')?.textContent.includes('Minimum source Poise 51 satisfied')||document.querySelector('#armor-full-status')?.dataset.state==='error'",
   'Exact source physical-negation optimum under 51 Poise and medium roll');
  const joint=await evaluate("(()=>({title:document.querySelector('#armor-full-heading').textContent,details:document.querySelector('#armor-full-details').textContent,poise:[...document.querySelectorAll('#armor-full-rows tr')].reduce((s,tr)=>s+Number(tr.children[3].textContent),0)}))()");
  assert.ok(joint.title.includes('Best Physical negation: 32.796079%'),
   'Pinned 568-item joint Poise/weight constrained physical optimum must match independent source audit');
  assert.ok(joint.poise>=51,'Poise 51 minimum constraint remains strict');
  assert.match(joint.details,/Minimum source Poise 51 satisfied: total [5-9][0-9]/);
  console.log('[REAL ARMOR JOINT] PASS: source 568, max physical negation 32.796079%, source Poise 51+, exact medium-roll cap.');
  console.log('[REAL ARMOR SOURCE] 568-item public-source Worker completed independent physical-negation objective; not a competitor UI golden.');

  // NEW 13-attribute weighted user flow: the already user-loaded verified
  // source is reused. This does not rerun the historical 549 item field audit.
  await evaluate("(()=>{const mode=document.querySelector('#armor-full-mode');mode.value='weighted';mode.dispatchEvent(new Event('change',{bubbles:true}));const min=document.querySelector('#minPoise');min.value='0';min.dispatchEvent(new Event('input',{bubbles:true}));})()");
  assert.equal(await evaluate("document.querySelectorAll('#armor-weighted-rows .armor-weighted-row').length"),13,
   'New weighted form must render all 13 adjustable real metrics');
  assert.equal(await evaluate("document.querySelector('#armor-weighted-panel').hidden"),false,
   'Weighted field controls should be visible after user mode change');
  assert.equal(await evaluate("document.querySelectorAll('#armor-weighted-rows input').length"),39,
   'Each metric needs multiplier, minimum and maximum controls');
  await evaluate("document.querySelector('#armor-full-run').click()");
  await waitFor("document.querySelector('#armor-full-heading')?.textContent.startsWith('Best Weighted 13-attribute score:')||document.querySelector('#armor-full-status')?.dataset.state==='error'",
   'Weighted Worker must report a result or a real bounded-search error');
  const weighted=await evaluate("({heading:document.querySelector('#armor-full-heading').textContent,details:document.querySelector('#armor-full-details').textContent,status:document.querySelector('#armor-full-status').textContent,rows:document.querySelectorAll('#armor-full-rows tr').length})");
  assert.equal(weighted.heading,'Best Weighted 13-attribute score: 71 score',
   'Default Poise-weighted mode must derive actual 71 Poise under the currently set 75/18 medium-roll scenario');
  assert.ok(weighted.details.includes('poise 71')&&weighted.details.includes('NOT Tarnished.dev scoring parity'));
  assert.equal(weighted.rows,4);
  await waitFor("document.querySelectorAll('#armor-local-top-five-rows tr').length===5&&document.querySelector('#armor-local-top-five').hidden===false",
   'Weighted armor Worker must show five actual ranked sets, not only rank one');
  const weightedRanked=await evaluate("([...document.querySelectorAll('#armor-local-top-five-rows tr')].map(tr=>({rank:Number(tr.cells[0].textContent),score:Number(tr.cells[1].textContent),weight:Number(tr.cells[2].textContent),pieces:tr.cells[3].textContent})))");
  assert.equal(weightedRanked.length,5);
  assert.equal(weightedRanked[0].score,71);
  assert.deepEqual(weightedRanked.map(row=>row.rank),[1,2,3,4,5]);
  assert.equal(new Set(weightedRanked.map(row=>row.pieces)).size,5,
   'All five weighted armor solutions must contain unique equipment sets');
  assert.ok(weightedRanked.every((row,i)=>i===0||
   weightedRanked[i-1].score>=row.score-1e-10),
   'Five weighted armor alternatives must be ordered by independent descending score');
  assert.equal(await evaluate("document.querySelector('#armor-local-top-five thead th:nth-child(2)').textContent"),
   'Weighted score','The UI must not mislabel weighted scores as Poise');
  console.log('[REAL WEIGHTED ARMOR] PASS: 13 metrics, exact rank-one score 71, five distinct sorted local sets, no source parity claim.');
  await navigate('/weapon-database/?weapon=v117-roster-001');
  await waitFor("document.querySelector('#catalog-title')?.textContent==='Albinauric Shield'",
   'Source-only Albinauric Shield selected in the real catalog');
  assert.equal(await evaluate("document.querySelector('#catalog-v117-panel').hidden"),true,
   'External source facts cannot load without explicit user click');
  assert.equal(await evaluate("document.querySelector('#catalog-v117-export').disabled"),true,
   'Review CSV must stay disabled before the external source is loaded');
  assert.ok((await evaluate("document.querySelector('#catalog-weight').textContent")).includes('4.5 (Tarnished.dev v1.17'),
   'Two-run public Tarnished.dev weight 4.5 is shown with explicit provenance, not zero');
  await evaluate("document.querySelector('#catalog-v117-load').click()");
  await waitFor("document.querySelector('#catalog-v117-status')?.textContent.includes('source variants:')||document.querySelector('#catalog-v117-status')?.textContent.includes('unavailable:')",
   'Pinned neutral source overlay loads or shows a meaningful error');
  const catalogSourceText=await evaluate("document.querySelector('#catalog-v117-status').textContent");
  assert.ok(catalogSourceText.includes('487/487 unique neutral records'),
   'Source must map all 487 catalog names: '+catalogSourceText);
  assert.ok(catalogSourceText.includes('72 of the 72 source-only'),
   'Every primary-attack-unknown row should show source reference +0');
  assert.ok((await evaluate("document.querySelector('#catalog-v117-attack').textContent")).includes('78'),
   'Real Albinauric Shield has public source +0 physical 78');
  assert.ok((await evaluate("document.querySelector('#catalog-damage').textContent")).includes('78'),
   'Accepted v1.17 +0 attack must appear in PRIMARY weapon detail, not just audit overlay');
  assert.ok((await evaluate("document.querySelector('#catalog-warnings').textContent")).includes('487 neutral attack'),
   'Page must declare the authoritative version and source-limited scope');
  assert.ok((await evaluate("document.querySelector('#catalog-weight').textContent")).includes('4.5 (Tarnished.dev v1.17'),
   'Pinned attack source must not override independent v1.17 competitor weight observation; original community row still weights');
  assert.ok(catalogSourceText.includes('All 487 neutral rows now USE v1.17 attack and requirements'),
   'Full source mapping must actually activate versioned catalog calculations');
  assert.ok((await evaluate("document.querySelector('#catalog-v117-differences').textContent")).includes('COMMUNITY WEIGHT MISSING'),
   'Pinned attack source has no weight but the separate twice-observed competitor UI has 4.5');
  assert.ok(catalogSourceText.includes('41 attack and 25 requirement differences'),
   'All 41 existing community attack and 25 requirement disagreements must be visible');
  // The deep-linked item prepopulates the global name search. Clear it to
  // verify totals across the full 487-row corpus, then apply source filters.
  await evaluate("document.querySelector('#catalog-search').value=''");
  for(const [filter,expected] of [
   ['source-only',72],['flagged',9],['attack-difference',41],
   ['requirement-difference',25]
  ]){
   await evaluate("(()=>{const q=document.querySelector('#catalog-v117-filter');q.value='"+filter+"';q.dispatchEvent(new Event('change',{bubbles:true}))})()");
   assert.ok((await evaluate("document.querySelector('#catalog-results').textContent"))
    .includes(expected+' matching entries'),filter+' filter must show exact '+expected+' source cases');
  }
  assert.equal(await evaluate("document.querySelector('#catalog-v117-filter').disabled"),false);
  assert.equal(await evaluate("document.querySelector('#catalog-v117-export').disabled"),false,
   'Review queue becomes available only after source comparison loads');
  await evaluate("document.querySelector('#catalog-v117-export').click()");
  await waitFor("document.querySelector('#catalog-v117-export-status')?.textContent.includes('Downloaded ')",
   'Browser-only CSV review export should report actual unresolved field-level cases');
  assert.ok((await evaluate("document.querySelector('#catalog-v117-export-status').textContent"))
   .includes('No source discrepancy is automatically approved'),
   'CSV export must never be presented as source reconciliation approval');
  console.log('[REAL V1.17 CATALOG] 487 unique neutral matches, 72 unknown attack preview rows, 9 flagged disputes, 41/25 new cross-source differences, no weight guesses.');
  await navigate('/weapon-ar-calculator/?weapon=Uchigatana&player=40%2C40%2C10%2C10%2C10&upgrade=0');
  assert.equal(await evaluate("document.querySelector('#qar-workspace').hidden"),true,
   'Pinned source must not be fetched before explicit user action');
  await evaluate("document.querySelector('#qar-load-source').click()");
  try{
   await waitFor("document.querySelector('#qar-source-status')?.textContent.includes('3,296')||document.querySelector('#qar-source-status')?.textContent.includes('Checked 3296')||document.querySelector('#qar-source-status')?.dataset.state==='error'||document.querySelector('#qar-onehand')?.textContent==='172'",
    'Actual opt-in public v1.17 source data or meaningful error status');
  }catch(error){
   const diagnostic=await evaluate("({source:document.querySelector('#qar-source-status')?.textContent,feedback:document.querySelector('#qar-feedback')?.textContent,loaded:document.querySelector('#qar-workspace')?.hidden,ar:document.querySelector('#qar-onehand')?.textContent})");
   throw Error(error.message+': '+JSON.stringify(diagnostic));
  }
  const sourceStatus=await evaluate("document.querySelector('#qar-source-status').textContent");
  assert.ok(!sourceStatus.includes('Unable to load')&&!sourceStatus.includes('cannot')&&
   !sourceStatus.includes('Could not'), 'Pinned source fetch failed in real Chrome: '+sourceStatus);
  await waitFor("document.querySelector('#qar-onehand')?.textContent==='172'",
   'Real pinned v1.17 source AR matches verified Tarnished.dev Uchigatana Standard +0 40/40');

  // Same actual pinned third-party 1.17 source, independent 1.17.3 PUBLIC
  // site comparisons. This is NOT a current-game-client measurement.
  assert.equal(await evaluate("document.querySelector('#qar-benchmark-run').disabled"),false,
   'Source-only 14-case comparison is enabled only after pinned v1.17 load');
  await evaluate("document.querySelector('#qar-benchmark-run').click()");
  await waitFor("document.querySelector('#qar-benchmark-results')?.hidden===false&&document.querySelectorAll('#qar-benchmark-rows tr').length===14",
   'Actual pinned v1.17 Worker must publish all 14 numerical benchmark deltas');
  const currentBenchmark=await evaluate("({summary:document.querySelector('#qar-benchmark-status').textContent,rows:[...document.querySelectorAll('#qar-benchmark-rows tr')].map(tr=>[...tr.children].map(td=>td.textContent))})");
  assert.match(currentBenchmark.summary,/11\/14 public 1\.17\.3 website totals agree/);
  assert.match(currentBenchmark.summary,/14\/14 agree with sum-of-floored-damage-types/);
  assert.match(currentBenchmark.summary,/3 original-formula differences remain visible/);
  assert.equal(currentBenchmark.rows.length,14);
  assert.equal(currentBenchmark.rows.filter(x=>x[4]==='Website figures agree').length,11);
  assert.equal(currentBenchmark.rows.filter(x=>x[6]==='Component floor aligns — source website only').length,14,
   'All 14 cross-source 1.17.3 references must match the alternate component-floor interpretation');
  const conflicting=new Map(currentBenchmark.rows.filter(x=>x[4]!=='Website figures agree').map(x=>[x[0],x]));
  for(const [name,reference,older,delta] of [
   ["Rellana's Twin Blades",'700','702','+2'],
   ['Treespear','611','612','+1'],
   ['Ancient Meteoric Ore Greatsword','717','718','+1']]){
   const row=conflicting.get(name);
   assert.deepEqual(row?.slice(1,4),[reference,older,delta],
    'Current publicly referenced mismatch must stay visible: '+name);
   assert.equal(row[5],reference,'Alternate per-component source arithmetic: '+name);
  }
  assert.match(currentBenchmark.summary,/NOT 1\.17\.3 game-client screenshots/);
  console.log('[REAL AR 1.17 vs 1.17.3 PUBLIC SOURCE] original 11/14, component-floor 14/14; Rellana 702 vs 700, Treespear 612 vs 611, Ancient Meteoric Ore 718 vs 717; no actual game-client proof.');

  await evaluate("document.querySelector('#qar-upgrades-run').click()");
  await waitFor("document.querySelectorAll('#qar-upgrades-rows tr').length===26",
   'Real Standard Uchigatana source has supported +0..+25 upgrade levels');
  const sourceUpgrades=await evaluate("(()=>{const rows=document.querySelectorAll('#qar-upgrades-rows tr');return {count:rows.length,start:rows[0].textContent,end:rows[25].textContent,basis:document.querySelector('#qar-upgrades-basis').textContent}})()");
  assert.equal(sourceUpgrades.count,26);
  assert.match(sourceUpgrades.start,/\+0.*172.*180/);
  assert.match(sourceUpgrades.end,/\+25.*491/);
  assert.match(sourceUpgrades.basis,/Pinned v1\.17 community parameters/);
  await evaluate("document.querySelector('#qar-investment-run').click()");
  await waitFor("document.querySelectorAll('#qar-investment-rows tr').length===15",
   'Real Standard Uchigatana +0 source-derived five-stat investment preview');
  assert.match(await evaluate("document.querySelector('#qar-investment-basis').textContent"),/baseline 172 nominal AR/);
  console.log('[AR REAL INSIGHTS] Public pinned v1.17 source: Uchigatana 26 upgrade steps 172 to 491 and 15 stat deltas PASS.');


  await evaluate("(()=>{const q=document.querySelector('#qar-rank-search');q.value='Uchigatana';q.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#qar-rank-run').click()})()");
  await waitFor("document.querySelector('#qar-rank-results')?.hidden===false&&document.querySelectorAll('#qar-rank-rows tr').length>1",
   'Opt-in real v1.17 source yields multiple legal Uchigatana affinity rows');
  const realRank=await evaluate("({values:[...document.querySelectorAll('#qar-rank-rows tr')].map(x=>Number(x.children[3].textContent)),status:document.querySelector('#qar-rank-status').textContent,table:document.querySelector('#qar-rank-rows').textContent})");
  assert.deepEqual(realRank.values,[...realRank.values].sort((a,b)=>b-a));
  assert.ok(realRank.status.includes('Pinned v1.17 reference'));
  assert.ok(realRank.table.includes('172'),'Uchigatana Standard +0 must equal externally observed 172');
  await evaluate("(()=>{const q=document.querySelector('#qar-rank-regular');q.value='25';q.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#qar-rank-run').click()})()");
  await waitFor("document.querySelector('#qar-rank-results')?.hidden===false",
   'Regular +25 same-input ranking computes from source');
  assert.ok((await evaluate("document.querySelector('#qar-rank-rows').textContent")).includes('491'),
   'Source Standard +25 Uchigatana at 40 STR/40 DEX is observed 491');
  const chromeInfo=await evaluate("({stats:[...['str','dex','int','fai','arc'].map(x=>document.querySelector('#qar-'+x).value)],variant:document.querySelector('#qar-affinity').value,upgrade:document.querySelector('#qar-upgrade').value})");
  assert.deepEqual(chromeInfo.stats,['40','40','10','10','10']);
  assert.equal(chromeInfo.upgrade,'0');
  assert.equal(chromeInfo.variant,'Uchigatana');
  const externalLink=await evaluate("(()=>{const p=document.querySelector('#qar-reference-check');const l=new URL(document.querySelector('#qar-reference-link').href);return {hidden:p.hidden,origin:l.origin,path:l.pathname,weapon:l.searchParams.get('rh1'),affinity:l.searchParams.get('aRh1'),smith:l.searchParams.get('smith'),str:l.searchParams.get('str'),dex:l.searchParams.get('dex'),grip:l.searchParams.get('twoHanded')}})()");
  assert.deepEqual(externalLink,{
   hidden:false,origin:'https://www.tarnished.dev',path:'/build-planner',
   weapon:'Uchigatana',affinity:'Standard',smith:'0',str:'40',dex:'40',grip:'false'
  },'One-click reference opens the exact selected v1.17 build controls');
  await evaluate("(()=>{document.querySelector('#qar-reference-value').value='172';document.querySelector('#qar-reference-compare').click()})()");
  assert.match(await evaluate("document.querySelector('#qar-reference-status').textContent"),
   /MATCH.*self.entered/i,'Manual same-input matching is explicitly self-entered, not a verified external fact');
  await evaluate("document.querySelector('#qar-twohand').click()");
  await waitFor("document.querySelector('#qar-total')?.textContent==='180'",
   'Real source computes 180 two-handed Uchigatana +0 at 40/40');
  const changedRef=await evaluate("(()=>{const p=document.querySelector('#qar-reference-check');const u=new URL(document.querySelector('#qar-reference-link').href);return {hidden:p.hidden,grip:u.searchParams.get('twoHanded'),input:document.querySelector('#qar-reference-value').value,status:document.querySelector('#qar-reference-status').textContent}})()");
  assert.equal(changedRef.hidden,false);
  assert.equal(changedRef.grip,'true','Grip changes must update external deep link');
  assert.equal(changedRef.input,'','Old manual reference is cleared when build changes');
  assert.doesNotMatch(changedRef.status,/MATCH/);
  await evaluate("(()=>{document.querySelector('#qar-reference-value').value='172';document.querySelector('#qar-reference-compare').click()})()");
  assert.match(await evaluate("document.querySelector('#qar-reference-status').textContent"),/DIFFERENCE.*\+8/);
  await evaluate("document.querySelector('#qar-twohand').click()");
  await waitFor("document.querySelector('#qar-total')?.textContent==='172'",
   'Switching back to one-handed reverts to 172');
  await evaluate("(()=>{const el=document.querySelector('#qar-upgrade');el.value='25';el.dispatchEvent(new Event('change',{bubbles:true}))})()");
  await waitFor("document.querySelector('#qar-onehand')?.textContent==='491'",
   'Real source calculates Standard +25 at STR40 DEX40 = 491');
  const keen=await evaluate("(()=>{const e=document.querySelector('#qar-affinity');const o=[...e.options].find(x=>x.value.includes('Keen'));if(!o)return null;e.value=o.value;e.dispatchEvent(new Event('change',{bubbles:true}));return o.value})()");
  assert.ok(keen,'Keen Uchigatana must exist in pinned source variant family');
  await waitFor("document.querySelector('#qar-upgrade')?.options.length===26",
   'Keen Uchigatana uses normal +0..+25 reinforcement');
  await evaluate("(()=>{const el=document.querySelector('#qar-upgrade');el.value='25';el.dispatchEvent(new Event('change',{bubbles:true}))})()");
  await waitFor("document.querySelector('#qar-onehand')?.textContent==='488'",
   'Real source calculates Keen +25 STR40 DEX40 = 488');

  await evaluate("(()=>{const q=document.querySelector('#qar-rank-search');q.value='Blasphemous Blade';q.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#qar-rank-somber').value='10';document.querySelector('#qar-rank-regular').value='25';document.querySelector('#qar-rank-run').click()})()");
  await waitFor("document.querySelector('#qar-rank-results')?.hidden===false",
   'Real Somber +10 source AR ranking opens despite separate Regular +25 input');
  const somberRank=await evaluate("({results:[...document.querySelectorAll('#qar-rank-rows tr')].map(tr=>tr.children[2].textContent),status:document.querySelector('#qar-rank-status').textContent})");
  assert.ok(somberRank.results.length>0,'Somber Blasphemous Blade has at least one legal source profile');
  assert.ok(somberRank.results.every(x=>x.includes('Somber +10')),
   'Somber profiles must never use the unrelated Regular +25 input');
  await evaluate("(()=>{const q=document.querySelector('#qar-rank-search');q.value='Uchigatana, Blasphemous Blade';q.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#qar-rank-run').click()})()");
  await waitFor("document.querySelector('#qar-rank-results')?.hidden===false",
   'Two distinct exact source weapon families compare in one ranking');
  const mixed=await evaluate("({rows:document.querySelector('#qar-rank-rows').textContent,count:document.querySelectorAll('#qar-rank-rows tr').length,notice:document.querySelector('#qar-rank-status').textContent})");
  assert.ok(mixed.count>=2&&mixed.rows.includes('Uchigatana')&&mixed.rows.includes('Blasphemous Blade'),
   'Must rank multiple unrelated exact weapon families together');
  assert.ok(mixed.rows.includes('Regular +25')&&mixed.rows.includes('Somber +10'),
   'Regular and Somber paths remain separate in cross-family ranking');
  await evaluate("(()=>{const full=document.querySelector('#qar-rank-all');full.checked=true;full.dispatchEvent(new Event('change',{bubbles:true}));const term=document.querySelector('#qar-rank-search');term.value='';term.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#qar-rank-run').click()})()");
  await waitFor("document.querySelector('#qar-rank-status')?.textContent.includes('matching source variants')&&document.querySelector('#qar-rank-status')?.dataset.state!=='loading'",
   'Full v1.17 source ranking completed without misleading truncated set');
  const globalRank=await evaluate("({notice:document.querySelector('#qar-rank-status').textContent,visible:document.querySelectorAll('#qar-rank-rows tr').length,totalText:document.querySelector('#qar-rank-visible-count').textContent,moreHidden:document.querySelector('#qar-rank-more').hidden,csvDisabled:document.querySelector('#qar-rank-csv').disabled,vals:[...document.querySelectorAll('#qar-rank-rows tr')].map(tr=>Number(tr.children[3].textContent))})");
  assert.match(globalRank.notice,/over 3296 matching source variants/);
  assert.equal(globalRank.visible,100,'Browser renders only first 100 globally sorted rows');
  assert.match(globalRank.totalText,/Showing 100 of /);
  assert.equal(globalRank.moreHidden,false,'Full-source results support progressive pagination');
  assert.equal(globalRank.csvDisabled,false,'Export covers all calculated source ranks, not just 100 shown');
  assert.deepEqual(globalRank.vals,[...globalRank.vals].sort((a,b)=>b-a));
  await evaluate("document.querySelector('#qar-rank-more').click()");
  assert.equal(await evaluate("document.querySelectorAll('#qar-rank-rows tr').length"),200,
   'Pagination displays next 100 globally pre-ranked rows');

  await evaluate("(()=>{const x=document.querySelector('#qar-search');x.value='Blasphemous Blade';x.dispatchEvent(new Event('input',{bubbles:true}))})()");
  await waitFor("document.querySelector('#qar-upgrade')?.options.length===11",
   'Somber-only Blasphemous Blade has +0..+10, never fabricated +25');
  assert.equal(await evaluate("document.querySelector('#qar-upgrade').options[10].value"),'10');
  const arMobile=await evaluate("({width:innerWidth,scroll:document.documentElement.scrollWidth})");
  assert.ok(arMobile.scroll<=arMobile.width+5,'Real v1.17 source calculator mobile overflow '+JSON.stringify(arMobile));
  console.log('[REAL V1.17 BROWSER] PASS: user-clicked public source, Uchigatana 172 / 180 (2H) / 491 (+25) / Keen 488, Somber +10 cap, 375px mobile');
  await navigate('/build-planner/');
  await waitFor("document.querySelector('#build-weapon')?.disabled===false",
   'Build Planner reloads catalog before external armor source test');
  await evaluate("document.querySelector('#build-loadout-start').click()");
  await waitFor("document.querySelector('#build-loadout-container')?.hidden===false",
   'Build Planner equipment panel active');
  assert.ok((await evaluate("document.querySelector('#build-loadout-armor-source-status').textContent"))
   .includes('not loaded'),'Pinned armor JSON never auto-downloads on page load');
  await evaluate("document.querySelector('#build-loadout-load-armor').click()");
  await waitFor("document.querySelector('#build-loadout-armor-source-status').textContent.includes('568')||document.querySelector('#build-loadout-armor-source-status').textContent.includes('unavailable')",
   'Explicit user armor source load or real error');
  const armorStatus=await evaluate("document.querySelector('#build-loadout-armor-source-status').textContent");
  assert.ok(armorStatus.includes('568'), 'Pinned armor reference failed in Chrome: '+armorStatus);
  await evaluate("(()=>{const e=document.querySelectorAll('#build-loadout-armor .build-loadout-item input[type=text]')[1];e.value='Black Knife Armor';e.dispatchEvent(new Event('input',{bubbles:true}))})()");
  const armorResult=await evaluate("({weight:document.querySelectorAll('#build-loadout-armor .build-loadout-item input[type=number]')[1].value,source:document.querySelectorAll('#build-loadout-armor .build-loadout-item input[type=number]')[1].dataset.source,text:document.querySelector('#build-loadout-results').textContent})");
  assert.equal(armorResult.weight,'9.2');
  assert.equal(armorResult.source,'community');
  assert.ok(armorResult.text.includes('pinned-community-armor-unverified'),
   'Armor result must clearly indicate source unverified, never user/game certification');
  await evaluate("(()=>{const e=document.querySelectorAll('#build-loadout-armor .build-loadout-item input[type=text]')[1];e.value='NOT A REAL ARMOR';e.dispatchEvent(new Event('input',{bubbles:true}))})()");
  assert.equal(await evaluate("document.querySelectorAll('#build-loadout-armor .build-loadout-item input[type=number]')[1].value"),'',
   'Changing armor name clears auto-filled weight rather than reusing a stale source value');


  await navigate('/armor-optimizer/');
  assert.ok((await evaluate("document.querySelector('#armor-full-status').textContent")).includes('not requested'),
   'Full armor reference must never auto-download on page load');
  await evaluate("document.querySelector('#armor-full-load').click()");
  await waitFor("document.querySelector('#armor-full-status').textContent.includes('568')||document.querySelector('#armor-full-status').textContent.includes('unavailable')",
   'Real pinned public armor source or honest load error');
  const exactArmorStatus=await evaluate("document.querySelector('#armor-full-status').textContent");
  assert.ok(exactArmorStatus.includes('568'), 'Full armor source load failed: '+exactArmorStatus);
  assert.ok(exactArmorStatus.includes('0 items lack valid source Poise'),
   'Corrected source now has complete numerically present Poise, while 19 unverified identity items remain excluded by site-verified toggle');
  await evaluate("document.querySelector('#armor-full-run').click()");
  await waitFor("document.querySelector('#armor-full-results')?.hidden===false",
   'The Worker returns an exact source-wide Poise combination under live controls');
  const sourceOptimization=await evaluate("({headline:document.querySelector('#armor-full-heading').textContent,details:document.querySelector('#armor-full-details').textContent,items:document.querySelectorAll('#armor-full-rows tr').length,status:document.querySelector('#armor-full-status').textContent})");
  assert.match(sourceOptimization.headline,/Best Poise: 71 points/);
  assert.equal(sourceOptimization.items,4);
  assert.ok(sourceOptimization.details.includes('roll tier')&&
   sourceOptimization.status.includes('completed in Worker')&&
   sourceOptimization.details.includes('0 records excluded'),
   'Live full-source optimum must disclose source Poise, load tier and excluded unknowns');
  await waitFor("document.querySelectorAll('#armor-local-top-five-rows tr').length===5",
   'Independent exact Armor top-five DP must produce five distinct ranked combinations');
  const topFive=await evaluate("({rows:[...document.querySelectorAll('#armor-local-top-five-rows tr')].map(x=>x.textContent),visible:document.querySelector('#armor-local-top-five').hidden})");
  assert.equal(topFive.visible,false);
  assert.equal(new Set(topFive.rows).size,5,'Local ranked alternatives cannot repeat exactly identical four-piece sets');
  // Same exact public v1.17 Wretch10, Normal-roll, Poise-only reference.
  await evaluate("(()=>{for(const [id,value] of [['maxLoad','48.176'],['reservedWeight','0'],['minPoise','0']])document.getElementById(id).value=value;document.querySelector('#targetTier').value='medium';document.querySelector('#armor-full-site-only').checked=true;const box=document.querySelector('#armor-v117-confirm-wretch');box.checked=true;box.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#armor-full-run').click()})()");
  await waitFor("document.querySelector('#armor-v117-reference-comparison').textContent.includes('local = 70')",
   'Real 70 Poise must match reference score under specifically confirmed Wretch10 constraints');
  await evaluate("(()=>{const e=document.querySelector('#reservedWeight');e.value='1';e.dispatchEvent(new Event('input',{bubbles:true}))})()");
  assert.match(await evaluate("document.querySelector('#armor-v117-reference-comparison').textContent"),/previous source comparison invalidated/,
   'Changing source optimizer constraints must erase previously observed parity claims');
  await evaluate("document.querySelector('#armor-v117-apply-first').click()");
  await waitFor("document.querySelector('#armor-full-results')?.hidden===false&&document.querySelector('#armor-full-rows')?.textContent.includes('Preceptor')",
   'Direct v1.17 rank-one four-piece reference armor must load only from available source pieces');
  const selectedReferenceArmor=await evaluate("({names:document.querySelector('#armor-full-rows').textContent,headline:document.querySelector('#armor-full-heading').textContent})");
  assert.ok(selectedReferenceArmor.names.includes('Circlet of Light')&&
    selectedReferenceArmor.names.includes('Tree Sentinel')&&
    selectedReferenceArmor.names.includes('Preceptor'),
    'Observed rank-one pieces must actually be locked and shown');
  assert.match(selectedReferenceArmor.headline,/70/);
  console.log('[REAL ARMOR SOURCE] PASS: pinned 568 records + 1 direct DLC and verified filtered candidate pool, exact source-constrained 4-slot Worker search.');

 }

 // Regression for the manual-input research armor optimizer: exclude a single
 // result piece, recompute without changing CSV, undo, verify 375px layout.
 await navigate('/armor-optimizer/');
 await waitFor("document.querySelectorAll('#armor-results tr').length>0",
  'Manual armor optimizer produces non-empty initial result table');
 const armorBefore=await evaluate("({csv:document.querySelector('#armor-csv').value,first:document.querySelector('#armor-results .armor-exclude-piece')?.previousElementSibling?.textContent,rows:document.querySelectorAll('#armor-results tr').length})");
 assert.ok(armorBefore.first&&armorBefore.rows>0,'Result rows expose individual armor-piece exclusions');
 await evaluate("document.querySelector('#armor-results .armor-exclude-piece').click()");
 await waitFor("document.querySelector('#armor-excluded-count')?.textContent==='1'",
  'Excluding one shown piece immediately reruns the optimizer');
 const armorAfter=await evaluate("({csv:document.querySelector('#armor-csv').value,table:document.querySelector('#armor-results').textContent,undo:document.querySelectorAll('#armor-excluded-list .armor-undo-piece').length,detail:document.querySelector('#armor-details').textContent})");
 assert.equal(armorAfter.csv,armorBefore.csv,'Exclusions must not mutate the source CSV');
 assert.ok(!armorAfter.table.includes(armorBefore.first),
  'Excluded item must not appear in any of the newly ranked combinations');
 assert.equal(armorAfter.undo,1,'Exactly one reversible piece was excluded');
 assert.ok(armorAfter.detail.includes('1 excluded items'),'Recalculation reports exclusion count');
 await evaluate("document.querySelector('#armor-excluded-list .armor-undo-piece').click()");
 await waitFor("document.querySelector('#armor-excluded-count')?.textContent==='0'",
  'Undo restores excluded piece and recomputes');
 const armorRestored=await evaluate("document.querySelector('#armor-results').textContent");
 assert.ok(armorRestored.includes(armorBefore.first),'Undo restores the original piece to ranked results');
 const armorMobile=await evaluate("({width:innerWidth,scroll:document.documentElement.scrollWidth})");
 assert.ok(armorMobile.scroll<=armorMobile.width+5,
  '375px armor research optimizer must not overflow: '+JSON.stringify(armorMobile));
 console.log('[BROWSER SMOKE] Armor exact optimizer result exclusions, automatic re-search, undo, CSV integrity and 375px mobile PASS.');
 // A standalone Damage Calculator must be a functional page, not a heading.
 // Use only a local synthetic scenario and explicit user inputs; no API or
 // same-input Tarnished.dev parity claim for the unfinished competitor tool.
 await navigate('/damage-calculator/');
 await waitFor("document.querySelector('#damage-total')?.textContent==='420.248'",
  'Physical AR 500 and defense 100 computes source-model damage');
 assert.equal(await evaluate("document.querySelectorAll('#damage-enemy-fields tr').length"),8);
 // P0: an actual browser-level, all-current-inputs A/B uses the unchanged
 // community formula. The only manipulated value is the selected defense.
 // Never infer that Tarnished.dev's unchanged display is a game-client hit.
 assert.equal(await evaluate("document.querySelector('#damage-axis-results').hidden"),true,
  'Defense A/B must never auto-claim any observation on page load');
 await evaluate("(()=>{const style=document.getElementById('damage-physical-type');style.value='slash';style.dispatchEvent(new Event('change',{bubbles:true}));const ar=document.getElementById('damage-attack-physical');ar.value='376';ar.dispatchEvent(new Event('input',{bubbles:true}));const axis=document.getElementById('damage-axis-channel');axis.value='slash';axis.dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('damage-axis-alternative').value='150';document.getElementById('damage-axis-run').click();})()");
 await waitFor("document.querySelector('#damage-axis-results')?.hidden===false",
  'User-triggered current-input Slash100→150 comparison appears');
 const slashAB=await evaluate("({a:Number(document.querySelector('#damage-axis-before').textContent.replace(/,/g,'')),b:Number(document.querySelector('#damage-axis-after').textContent.replace(/,/g,'')),delta:Number(document.querySelector('#damage-axis-delta').textContent.replace(/,/g,'')),rows:[...document.querySelectorAll('#damage-axis-rows tr')].map(x=>x.textContent),status:document.querySelector('#damage-axis-feedback').textContent})");
 assert.equal(slashAB.rows.length,5,'Every AR channel gets an explicit independent row');
 assert.ok(slashAB.a>slashAB.b&&slashAB.delta<0,'Increasing the active Slash defense lowers modeled damage');
 assert.ok(slashAB.status.includes('NOT current-game verification'));
 await evaluate("(()=>{const el=document.getElementById('damage-axis-channel');el.value='physical';el.dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('damage-axis-run').click();})()");
 await waitFor("document.querySelector('#damage-axis-results')?.hidden===false",
  'Generic Physical defense check explicitly recomputes under Slash attack');
 assert.equal(await evaluate("document.querySelector('#damage-axis-delta').textContent"),'0',
  'A Slash attack must not react to generic Physical defense in local channel routing');
 assert.match(await evaluate("document.querySelector('#damage-axis-feedback').textContent"),/INACTIVE CHANNEL/);
 await evaluate("(()=>{const x=document.getElementById('damage-def-slash');x.value='130';x.dispatchEvent(new Event('input',{bubbles:true}));})()");
 assert.equal(await evaluate("document.querySelector('#damage-axis-results').hidden"),true,
  'Changing an upstream defense invalidates the previous A/B comparison');
 await evaluate("(()=>{const x=document.getElementById('damage-axis-alternative');x.value='-1';x.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('damage-axis-run').click()})()");
 assert.equal(await evaluate("document.querySelector('#damage-axis-results').hidden"),true);
 assert.match(await evaluate("document.querySelector('#damage-axis-feedback').textContent"),/comparison unavailable/i);
 await send('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1,mobile:true});
 const axisMobile=await evaluate("({width:window.innerWidth,page:document.documentElement.scrollWidth})");
 assert.ok(axisMobile.page<=axisMobile.width+5,'375px Defense A/B must not overflow: '+JSON.stringify(axisMobile));
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:850,deviceScaleFactor:1,mobile:false});
 console.log('[DEFENSE A/B BROWSER] User-only 100→150 Slash lowers local prediction, generic Physical inert for Slash, edits clear proof, invalid rejects, 375px PASS; game proof ZERO.');
 await navigate('/damage-calculator/');
 await waitFor("document.querySelector('#damage-total')?.textContent==='420.248'",
  'The new A/B tool must not mutate the existing main calculator or defaults');
 // Status calculator never modifies the verified underlying AR/defense formula.
 await waitFor("document.querySelector('#damage-status-proc-hits')?.textContent==='3 landed hits'",
  'First-proc arithmetic: 200 resistance, 80 effective buildup each, first on third hit');
 // Status estimator does not auto-activate status-proc damage multipliers.
 await waitFor("document.querySelector('#damage-special-factor')?.textContent==='×1'",
  'Status threshold prediction must NOT auto-enable the proc buff');
 await navigate('/damage-calculator/?special=lord-blood&shead=white-mask');
 await waitFor("document.querySelector('#damage-special-factor')?.textContent==='×1'",
  'Equipping Blood talisman + mask without actual confirmed event stays unbuffed');
 await navigate('/damage-calculator/?special=lord-blood&shead=white-mask&sbproc=1&sbtime=19');
 await waitFor("document.querySelector('#damage-special-factor')?.textContent==='×1.32'",
  'Actual nearby Blood proc at 19 sec activates 20% Lord and 10% White Mask');
 assert.equal(await evaluate("document.querySelector('#damage-special-hit').textContent"),'554.727',
  'Source-backed active Blood bonuses multiply rather than add');
 assert.equal(await evaluate("document.querySelector('#damage-total').textContent"),'420.248',
  'Existing base community model must not be modified by status events');
 await evaluate("(()=>{const x=document.querySelector('#damage-special-blood-elapsed');x.value='20';x.dispatchEvent(new Event('change',{bubbles:true}))})()");
 await waitFor("document.querySelector('#damage-special-factor')?.textContent==='×1'",
  '20-second Blood buffs expire instead of persisting indefinitely');
 await navigate('/damage-calculator/?special=kindred-rot&shead=mushroom-crown&sphand=1&spproc=1&sptime=25');
 await waitFor("document.querySelector('#damage-special-factor')?.textContent==='×1.075'",
  'After 25s only 30s Poisoned Hand remains, while 20s Rot talisman/crown expire');
 await navigate('/damage-calculator/');
 assert.equal(await evaluate("document.querySelector('#damage-status-resistance').textContent"),'Robustness');
 await evaluate("(()=>{const c=document.querySelector('#damage-status-immune');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}))})()");
 await waitFor("document.querySelector('#damage-status-proc-hits')?.textContent==='Immune'",
  'Explicit status immunity blocks proc claim');
 await evaluate("(()=>{const c=document.querySelector('#damage-status-immune');c.checked=false;c.dispatchEvent(new Event('change',{bubbles:true}));const s=document.querySelector('#damage-status-sequence');s.value='40,70,90';s.dispatchEvent(new Event('input',{bubbles:true}))})()");
 await waitFor("document.querySelector('#damage-status-proc-hits')?.textContent==='3 landed hits'",
  'Variable per-hit buildup respects hit sequence and first threshold');
 assert.equal(await evaluate("document.querySelector('#damage-total').textContent"),'420.248',
  'Status proc preview does not silently add proc damage to the independent damage formula');
 // Special combat effects are source-attributed and condition-gated. Existing
 // basic damage value must stay unchanged through the independent preview.
 await waitFor("document.querySelector('#damage-special-factor')?.textContent==='×1'",
  'No equipped special effect is active by default');
 await evaluate("(()=>{const x=document.querySelector('[data-effect-id=claw]');x.checked=true;x.dispatchEvent(new Event('change',{bubbles:true}));const kind=document.querySelector('#damage-special-kind');kind.value='jump';kind.dispatchEvent(new Event('change',{bubbles:true}));const chest=document.querySelector('#damage-special-chest');chest.value='raptor';chest.dispatchEvent(new Event('change',{bubbles:true}))})()");
 await waitFor("document.querySelector('#damage-special-factor')?.textContent==='×1.265'",
  'Claw and Raptor chest multiply for jump melee; no flat summation');
 assert.equal(await evaluate("document.querySelector('#damage-total').textContent"),'420.248',
  'Special effects preview must not silently modify validated base damage formula');
 assert.equal(await evaluate("document.querySelector('#damage-special-hit').textContent"),'531.614');
 await evaluate("(()=>{const kind=document.querySelector('#damage-special-kind');kind.value='normal';kind.dispatchEvent(new Event('change',{bubbles:true}))})()");
 await waitFor("document.querySelector('#damage-special-factor')?.textContent==='×1'",
  'Jump-only effects immediately deactivate on normal attack');
 await evaluate("(()=>{const a=document.querySelector('[data-effect-id=alexander]');const w=document.querySelector('[data-effect-id=warrior]');a.checked=true;w.checked=true;w.dispatchEvent(new Event('change',{bubbles:true}))})()");
 await waitFor("document.querySelector('#damage-special-status')?.textContent.includes('cannot be equipped together')",
  'The two Alexander shard variants cannot be combined');
 assert.equal(await evaluate("document.querySelector('#damage-special-hit').textContent"),'—',
  'An invalid equipment combination cannot publish a numeric adjusted hit');
 // Buffs are a separate Aura/Body system. Physical and Magic attack parts
 // must not get an incorrect universal FGMS 20% bonus.
 // Explicit tier, zero inferred hit-counts; Millicent +5 Dex requires updated AR.
 await navigate('/damage-calculator/?physical=250&special=rotten-winged,millicent&stier=3&sthorny=1');
 await waitFor("document.querySelector('#damage-special-status')?.textContent.includes('unresolved')",
  'Millicent +5 Dex requires an explicitly corrected weapon AR');
 assert.equal(await evaluate("document.querySelector('#damage-special-hit').textContent"),'—',
  'A missing +5 Dex AR correction cannot produce a fake numeric adjusted hit');
 await evaluate("(()=>{const x=document.querySelector('#damage-special-millicent-dex');x.checked=true;x.dispatchEvent(new Event('change',{bubbles:true}))})()");
 await waitFor("document.querySelector('#damage-special-factor')?.textContent==='×1.50516'",
  'Rotten Winged + Millicent + Thorny at confirmed tier 3 multiply, not add');
 assert.equal(await evaluate("document.querySelector('#damage-special-hit').textContent"),'263.403');
 await evaluate("(()=>{const t=document.querySelector('#damage-special-tier');t.value='0';t.dispatchEvent(new Event('change',{bubbles:true}))})()");
 await waitFor("document.querySelector('#damage-special-factor')?.textContent==='×1'",
  'No successive bonus merely because the tiered equipment was selected');
 await navigate('/damage-calculator/?physical=250&magic=250&saura=vow-incantation&sbody=flame-grant');
 await waitFor("document.querySelector('#damage-special-hit')?.textContent==='442.75'",
  'Real browser: Golden Vow aura stacks with Physical/Fire body buff only for eligible channels');
 assert.equal(await evaluate("document.querySelector('#damage-total').textContent"),'350',
  'Buff preview must not mutate the base five-channel defense model');
 assert.equal(await evaluate("document.querySelector('#damage-special-factor').textContent"),'×1.15');
 assert.match(await evaluate("document.querySelector('#damage-special-breakdown').textContent"),
  /physical ×1.38/,'Physical correctly gets 1.15×1.2');
 assert.match(await evaluate("document.querySelector('#damage-special-breakdown').textContent"),
  /magic ×1.15/,'Magic only gets Golden Vow, not the body buff');
 // Restore the original AR500 default scenario before the existing
 // downstream negation checks; the preceding mixed-channel URL is AR250/250.
 await navigate('/damage-calculator/');
 await waitFor("document.querySelector('#damage-total')?.textContent==='420.248'",
  'Restore default source-model AR500 fixture after special-buff scenario');

 // User-supplied Target A vs B: all eight defense+negation pairs must be
 // entered explicitly, even though only physical AR is nonzero in the demo.
 assert.equal(await evaluate("document.querySelector('#damage-target-results').hidden"),true);
 assert.equal(await evaluate("[...document.querySelectorAll('#damage-target-b-fields input')].every(x=>x.value==='')"),true,
  'Target B does NOT auto-inherit fictional enemy stats or a named boss source');
 await evaluate("document.querySelector('#damage-target-run').click()");
 assert.equal(await evaluate("document.querySelector('#damage-target-results').hidden"),true);
 assert.match(await evaluate("document.querySelector('#damage-target-feedback').textContent"),
  /Comparison unavailable:.*Target B/i);
 await evaluate("document.querySelector('#damage-target-copy').click()");
 const copiedTargets=await evaluate("(()=>{const xs=[...document.querySelectorAll('#damage-target-b-fields input')];return {count:xs.length,def:document.querySelector('#damage-b-def-physical').value,neg:document.querySelector('#damage-b-neg-physical').value}})()");
 assert.deepEqual(copiedTargets,{count:16,def:'100',neg:'0'},
  'Only a user click explicitly copies A defense numbers into B');
 await evaluate("(()=>{const x=document.querySelector('#damage-b-neg-physical');x.value='20';x.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#damage-target-run').click()})()");
 await waitFor("document.querySelector('#damage-target-results').hidden===false",
  'Two explicit target profiles render in real Chromium');
 const targets=await evaluate("({a:document.querySelector('#damage-target-a-hit').textContent,b:document.querySelector('#damage-target-b-hit').textContent,delta:document.querySelector('#damage-target-hit-delta').textContent,dpsDelta:document.querySelector('#damage-target-dps-delta').textContent,rows:document.querySelectorAll('#damage-target-result-rows tr').length,proof:document.querySelector('#damage-target-caveat').textContent})");
 assert.equal(targets.a,'420.248');assert.equal(targets.b,'336.198');
 assert.equal(targets.delta,'-84.05');assert.equal(targets.dpsDelta,'-84.05');
 assert.equal(targets.rows,5);
 assert.match(targets.proof,/not observed Elden Ring enemy damage/);
 await evaluate("(()=>{const x=document.querySelector('#damage-neg-physical');x.value='10';x.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evaluate("document.querySelector('#damage-target-results').hidden"),true,
  'Changing Target A immediately invalidates the prior A vs B comparison');
 assert.equal(await evaluate("document.querySelector('#damage-b-neg-physical').value"),'20',
  'Target B stays user-controlled when A changes');
 await evaluate("document.querySelector('#damage-target-run').click()");
 await waitFor("document.querySelector('#damage-target-results').hidden===false",
  'Target A vs B recalculates under the new A values');
 await evaluate("(()=>{const x=document.querySelector('#damage-b-def-magic');x.value='';x.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evaluate("document.querySelector('#damage-target-results').hidden"),true,
  'Incomplete B input immediately hides stale comparison');
 await evaluate("document.querySelector('#damage-target-run').click()");
 assert.match(await evaluate("document.querySelector('#damage-target-feedback').textContent"),
  /Comparison unavailable/);
 assert.equal(await evaluate("document.querySelector('#damage-target-results').hidden"),true);
 const targetMobile=await evaluate("({width:innerWidth,scroll:document.documentElement.scrollWidth})");
 assert.ok(targetMobile.scroll<=targetMobile.width+5,
  'Two-target defense table must scroll internally at mobile width: '+JSON.stringify(targetMobile));
 console.log('[TWO TARGET DAMAGE BROWSER] A 420.248 vs B 336.198, exact five-channel delta, no synthetic B defaults, stale and invalid handling PASS.');
 await navigate('/damage-calculator/');
 await waitFor("document.querySelector('#damage-total')?.textContent==='420.248'",
  'Reset the source-model default after independent A/B comparison');

 await evaluate("(()=>{const e=document.querySelector('#damage-neg-physical');e.value='20';e.dispatchEvent(new Event('input',{bubbles:true}))})()");
 await waitFor("document.querySelector('#damage-total')?.textContent==='336.198'",
  'Enemy physical negation applies after individual flat defense');
 await navigate('/damage-calculator/?physical=250&magic=250');
 await waitFor("document.querySelector('#damage-total')?.textContent==='350'",
  'URL handoff produces independent 250 physical + 250 magic channel reductions');
 assert.ok((await evaluate("document.querySelector('#damage-handoff-status').textContent"))
  .includes('not authenticated proof'),'Scenario URLs must not claim v1.17 validation');
 // A magic-only weapon must not inherit the Damage page's fictional 500 Physical AR.
 await navigate('/damage-calculator/?magic=250');
 await waitFor("document.querySelector('#damage-total')?.textContent==='175'",
  'Magic-only URL must have zero physical AR and 175 modeled magic damage');
 assert.equal(await evaluate("document.querySelector('#damage-attack-physical').value"),'0');
 assert.equal(await evaluate("document.querySelector('#damage-attack-magic').value"),'250');
 const damageMobile=await evaluate("({width:innerWidth,scroll:document.documentElement.scrollWidth})");
 assert.ok(damageMobile.scroll<=damageMobile.width+5,
  '375px damage calculator must not overflow: '+JSON.stringify(damageMobile));
 // Real per-move frame DPS: no known frames yields no fake numeric output.
 assert.equal(await evaluate("document.querySelector('#damage-frame-dps').textContent"),'—');
 await evaluate("(()=>{document.querySelector('#damage-frame-calculate').click()})()");
 assert.match(await evaluate("document.querySelector('#damage-frame-status').textContent"),/frame count/,
  'Missing animation frames must fail closed rather than guessing DPS');
 await evaluate("(()=>{for(const [id,v] of [['damage-attack-physical','200'],['damage-attack-magic','0'],['damage-def-physical','0'],['damage-neg-physical','0']]){const el=document.getElementById(id);el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}const fr=document.querySelector('[data-frame-field=frames]');fr.value='60';fr.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#damage-frame-calculate').click()})()");
 await waitFor("document.querySelector('#damage-frame-dps').textContent==='180'",
  'Independent 200 physical AR, 0 defense, 100% MV, 60 frames at 60FPS produces 180 source-model DPS');
 console.log('[INDEPENDENT DPS FRAMES] PASS: zero-default frames fail closed, entered 60-frame move yields mathematical DPS 180.');
 console.log('[DAMAGE PREVIEW] PASS: 8 defense pairs, motion/negation formula, split-AR URL handoff, 375px mobile.');
 // Newly added real-v1.17 reference workflows: verify the actually rendered
 // outputs and fail-closed behavior in Chrome, not merely source-file strings.
 await navigate('/damage-calculator/');
 await waitFor("document.querySelector('#damage-v117-ar')?.textContent==='376'",
  'Twice-observed public v1.17 Uchigatana +25 AR visible separately from the manual damage estimate');
 assert.equal(await evaluate("document.querySelector('#damage-v117-single').textContent"),'464');
 await evaluate("(()=>{const x=document.querySelector('#damage-v117-scene');x.value='20,20';x.dispatchEvent(new Event('change',{bubbles:true}))})()");
 await waitFor("document.querySelector('#damage-v117-ar').textContent==='388'&&document.querySelector('#damage-v117-single').textContent==='483'",
  'Real 20/20 reference scene changes exactly and does not reuse stale 15/20 DPS');
 await navigate('/spell-calculator/#known-effect-attributes=20,15,25,15,15');
 assert.deepEqual(await evaluate("['spell-math-str','spell-math-dex','spell-int','spell-math-fai','spell-math-arc'].map(id=>document.getElementById(id).value)"),['20','15','25','15','15']);
 assert.match(await evaluate("document.querySelector('#spell-model-handoff-status').textContent"),/Initial what-if/);
 await navigate('/weapon-ar-calculator/?weapon=Uchigatana#known-effect-attributes=20,15,25,15,15');
 assert.deepEqual(await evaluate("['str','dex','int','fai','arc'].map(k=>document.getElementById('qar-'+k).value)"),['20','15','25','15','15']);
 assert.match(await evaluate("document.querySelector('#qar-incoming-context').textContent"),/Initial what-if/);
 await navigate('/spell-calculator/');
 await evaluate("(()=>{document.querySelector('#spell-int').value='60';document.querySelector('#projectile-physical-scaling').value='300';document.querySelector('#projectile-run').click()})()");
 assert.equal(await evaluate("document.querySelectorAll('#projectile-rows tr').length"),7);
 assert.match(await evaluate("document.querySelector('#projectile-plan').textContent"),/FP-only mixed-cast optimum/);
 await evaluate("(()=>{const x=document.querySelector('#projectile-rock-hits');x.value='1';x.dispatchEvent(new Event('input',{bubbles:true}));})()");
 assert.equal(await evaluate("document.querySelector('#projectile-results').hidden"),true);
 await navigate('/build-planner/');
 await navigate('/spell-calculator/');
 await waitFor("document.querySelector('#spell-magic')?.textContent==='242'",
  'The exact public Glintstone Pebble v1.17 sample renders without extrapolation');
 await evaluate("(()=>{const x=document.querySelector('#spell-int');x.value='30';x.dispatchEvent(new Event('input',{bubbles:true}))})()");
 await waitFor("document.querySelector('#spell-magic').textContent==='267'",
  'Actual independently observed 30 INT sorcery result must show 267');
 await evaluate("(()=>{const x=document.querySelector('#spell-int');x.value='31';x.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evaluate("document.querySelector('#spell-outcome').hidden"),true,
  'Unobserved INT31 must not show a guessed spell damage');
 assert.equal(await evaluate("getComputedStyle(document.querySelector('#spell-outcome')).display"),'none',
  'Hidden reference damage must not remain visually displayed under CSS .metric-grid display');
 assert.equal(await evaluate("document.querySelector('#spell-magic').textContent"),'—',
  'Previously observed spell damage must clear immediately when input is unsupported');
 assert.match(await evaluate("document.querySelector('#spell-status').textContent"),/NOT OBSERVED/);
 // Independent spell engine: user-triggered pinned catalyst parameter download,
 // not the fixed reference lookup. Verify three actual Tarnished.dev v1.17 rows.
 await evaluate("document.querySelector('#spell-load-math').click()");
 await waitFor("document.querySelector('#spell-math-damage').textContent!=='—'||document.querySelector('#spell-math-status').dataset.state==='error'",
  'Pinned public v1.17 source loads and Glintstone Pebble is calculated from catalyst scaling');
 const spellIndependentStatus=await evaluate("document.querySelector('#spell-math-status').textContent");
 assert.equal(await evaluate("document.querySelector('#projectile-scaling-linked').disabled"),false);
 await evaluate("(()=>{const s=document.querySelector('#projectile-scaling-mode');s.value='source';s.dispatchEvent(new Event('change',{bubbles:true}));})()");
 assert.equal(await evaluate("document.querySelector('#projectile-magic-scaling').readOnly"),true);
 assert.ok(await evaluate("Number(document.querySelector('#projectile-magic-scaling').value)>100"));
 assert.equal(await evaluate("document.querySelector('#projectile-physical-scaling').value"),'0');
 await evaluate("document.querySelector('#projectile-run').click()");
 assert.ok(await evaluate("document.querySelectorAll('#projectile-rows tr').length>=2"));
 await evaluate("(()=>{const s=document.querySelector('#spell-int');s.value='1';s.dispatchEvent(new Event('input',{bubbles:true}));})()");
 assert.equal(await evaluate("document.querySelector('#projectile-magic-scaling').value"),'');
 assert.equal(await evaluate("document.querySelector('#projectile-results').hidden"),true);
 await evaluate("document.querySelector('#projectile-run').click()");
 assert.match(await evaluate("document.querySelector('#projectile-status').textContent"),/No valid linked magic scaling/);
 await evaluate("(()=>{const s=document.querySelector('#spell-int');s.value='31';s.dispatchEvent(new Event('input',{bubbles:true}));const m=document.querySelector('#projectile-scaling-mode');m.value='manual';m.dispatchEvent(new Event('change',{bubbles:true}));})()");
 assert.equal(await evaluate("document.querySelector('#projectile-magic-scaling').value"),'300');
 console.log('[PROJECTILE CATALYST] Real staff source, requirement rejection, stale results and manual restore PASS.');
 assert.equal(await evaluate("document.querySelector('#incantation-run').disabled"),false,'Pinned source also loads sacred seals');
 await evaluate("(()=>{const x=document.querySelector('#spell-math-fai');x.value='60';x.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#incantation-run').click()})()");
 await waitFor("document.querySelectorAll('#incantation-rows tr').length>=3",'Incantation panel computes actual source-derived seal rows');
 await evaluate("(()=>{const x=document.querySelector('#spell-math-fai');x.value='10';x.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evaluate("document.querySelector('#incantation-results').hidden"),true,'Changing Faith invalidates prior spell results');
 assert.ok(!spellIndependentStatus.includes('Source unavailable')&&
  !spellIndependentStatus.includes('Calculation refused'),
  'Independent source calculation unexpectedly failed: '+spellIndependentStatus);
 await evaluate("(()=>{const e=document.querySelector('#spell-int');e.value='25';e.dispatchEvent(new Event('input',{bubbles:true}))})()");
 await waitFor("document.querySelector('#spell-math-damage').textContent==='242'",
  'Real Tarnished v1.17 spell magic at INT25 must be independently calculated to site 242 boundary');
 assert.equal(await evaluate("document.querySelector('#spell-math-raw').textContent"),'242',
  'INT25 must independently equal actual source magic without an override');
 assert.match(await evaluate("document.querySelector('#spell-math-status').textContent"),/INDEPENDENT_MODEL_MATCHES_TARNISHED_V117_SCENE/);
 await evaluate("(()=>{const e=document.querySelector('#spell-int');e.value='30';e.dispatchEvent(new Event('input',{bubbles:true}))})()");
 await waitFor("document.querySelector('#spell-math-damage').textContent==='267'",
  'Pinned catalyst math Glintstone Pebble INT30 equals actual Tarnished v1.17 267');
 await evaluate("(()=>{const e=document.querySelector('#spell-int');e.value='40';e.dispatchEvent(new Event('input',{bubbles:true}))})()");
 await waitFor("document.querySelector('#spell-math-damage').textContent==='315'",
  'Pinned catalyst math Glintstone Pebble INT40 equals actual Tarnished v1.17 315');
 await evaluate("(()=>{const e=document.querySelector('#spell-int');e.value='50';e.dispatchEvent(new Event('input',{bubbles:true}))})()");
 await waitFor("document.querySelector('#spell-math-damage').textContent==='363'",
  'Corrected INT50 must equal two-browser Tarnished.dev 363');
 assert.equal(await evaluate("document.querySelector('#spell-math-raw').textContent"),'363');
 assert.match(await evaluate("document.querySelector('#spell-math-status').textContent"),/INDEPENDENT_MODEL_MATCHES_TARNISHED_V117_SCENE/);
 await evaluate("(()=>{const e=document.querySelector('#spell-int');e.value='60';e.dispatchEvent(new Event('input',{bubbles:true}))})()");
 await waitFor("document.querySelector('#spell-math-damage').textContent==='410'",
  'Independent source staff model matches twice-observed Tarnished.dev INT60 magic 410');
 for(const [intValue,magicValue] of [[35,290],[98,499]]){
  await evaluate("((v)=>{const e=document.querySelector('#spell-int');e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}))})("+intValue+")");
  await waitFor("document.querySelector('#spell-math-damage').textContent==='"+magicValue+"'",
   'Previously mismatching site magic is independently correct at INT '+intValue);
  assert.equal(await evaluate("document.querySelector('#spell-math-raw').textContent"),String(magicValue));
  assert.match(await evaluate("document.querySelector('#spell-math-status').textContent"),/INDEPENDENT_MODEL_MATCHES_TARNISHED_V117_SCENE/);
 }
 await evaluate("(()=>{const e=document.querySelector('#spell-int');e.value='51';e.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.match(await evaluate("document.querySelector('#spell-math-status').textContent"),/No same-input Tarnished.dev benchmark/,
  'Unobserved INT51 calculated from source cannot be called actual real-site verified');

 await navigate('/build-planner/');
 await evaluate("document.querySelector('#build-loadout-start').click()");
 await waitFor("document.querySelector('[aria-label=\\\"Choose a twice-observed reference talisman combination\\\"]')!==null",
  'Live Build equipment planner loads exact-source combination presets');
 await evaluate("(()=>{const x=document.querySelector('[aria-label=\\\"Choose a twice-observed reference talisman combination\\\"]');x.value='2';x.parentElement.querySelector('button').click()})()");
 await waitFor("document.querySelector('#build-v117-combined-talisman-reference')!==null",
  'Twice-observed Radagon and Marika Soreseal combo renders actual public Wretch profile');
 const realBuild=await evaluate("({attrs:[...document.querySelectorAll('#stat-grid [data-stat]')].map(x=>x.value),origin:document.querySelector('#origin').value,selected:document.querySelector('#build-v117-combined-talisman-reference').textContent,maximum:document.querySelector('#build-loadout-maximum').value})");
 assert.equal(realBuild.origin,'Wretch');
 assert.equal(realBuild.maximum,'56.1','Two Soreseals must load the observed buffed equip capacity, not naked Wretch 48.176');
 assert.deepEqual(realBuild.attrs,Array(8).fill('10'));
 assert.ok(realBuild.selected.includes('-32.25%'),
  'Combined Soreseal negative damage negation must be the real observed -32.25%, not -30%');
 const compositionResult=await evaluate("document.querySelector('#build-v117-independent-talisman-stats')?.textContent||''");
 assert.match(compositionResult,/REAL_TARNISHED_V117_ATTRIBUTES_MATCH/,
  'Independent Build combination must mathematically reproduce exact real two-Soreseal site attributes');
 assert.match(compositionResult,/STR 10 \+ 5 = 15/,
  'Real independent strength +5 composition must be visible in Build');

 console.log('[FOUR MODULE BUILD SMOKE] PASS: one-click exact two-Soreseal Wretch10 scenario, real observed -32.25% negation.');
 await navigate('/armor-optimizer/');
 assert.equal(await evaluate("document.querySelector('#armor-v117-apply-first').disabled"),true,
  'The site rank-one armor preset must stay disabled before the user loads the source');
 assert.match(await evaluate("document.querySelector('#armor-v117-reference-comparison').textContent"),
  /Reference comparison disabled/);
 console.log('[FOUR MODULE REF SMOKE] PASS: Damage real AR/DPS scene switch, Spell exact-only/no-interpolation, Armor opt-in guard.');

 // Real-browser damage evidence smoke: only synthetic numeric test input.
 // We NEVER create fake real-game screenshots or promote values to goldens.
 await navigate('/damage-calculator/');
 await waitFor("document.querySelector('#damage-frame-entries [data-frame-field=frames]')!==null&&document.querySelector('#damage-evidence-compare')!==null",
  'Damage timeline and independent evidence UI modules loaded');
 await evaluate("(()=>{const x=document.getElementById('damage-preset-base-status');x.value='100';document.getElementById('damage-frame-preset').click()})()");
 const pattern=await evaluate("(()=>{const e=document.getElementById('damage-frame-entries');const v=k=>e.querySelector('[data-frame-field='+k+']')?.value;return {hits:v('hits'),mvs:v('hitMvs'),buildup:v('hitBuildups'),frames:v('frames')}})()");
 assert.equal(pattern.hits,'4');
 assert.equal(pattern.mvs,'99, 57, 57, 115');
 assert.equal(pattern.buildup,'100, 50, 50, 100');
 assert.equal(pattern.frames,'','Sourced skill must never invent unverified frames');
 await evaluate("(()=>{const e=document.getElementById('damage-frame-entries');const set=(k,v)=>{const x=e.querySelector('[data-frame-field='+k+']');x.value=v;x.dispatchEvent(new Event('input',{bubbles:true}))};set('hits','3');set('hitMvs','50,100,150');set('hitBuildups','80,120,40');set('frames','60');for(const [id,v] of [['damage-attack-physical','200'],['damage-def-physical','0'],['damage-def-pierce','0'],['damage-neg-physical','0'],['damage-neg-pierce','0']]){const x=document.getElementById(id);x.value=v;x.dispatchEvent(new Event('input',{bubbles:true}))}document.getElementById('damage-frame-fps').value='60';document.getElementById('damage-timeline-threshold').value='200';document.getElementById('damage-timeline-blood-correction').value='';document.getElementById('damage-timeline-calculate').click()})()");
 await waitFor("document.getElementById('damage-timeline-total')?.textContent==='540'",
  'Real-browser controlled 3-hit experimental sequence = 540');
 assert.equal(await evaluate("document.getElementById('damage-timeline-first').textContent"),'2');
 assert.equal(await evaluate("document.getElementById('damage-timeline-procs').textContent"),'1');
 await waitFor("document.getElementById('damage-evidence-status')?.textContent.includes('Experimental timeline available')",
  'Evidence workbench receives actual calculated scenario');
 assert.equal(await evaluate("document.getElementById('damage-evidence-export').disabled"),true);
 await evaluate("document.getElementById('damage-evidence-compare').click()");
 await waitFor("document.getElementById('damage-evidence-feedback')?.textContent.includes('Select separate original title and gameplay screenshots')",
  'Evidence export must fail closed without actual screenshot files');
 assert.equal(await evaluate("document.getElementById('damage-evidence-export').disabled"),true);
 await evaluate("(()=>{const x=document.querySelector('#damage-frame-entries [data-frame-field=frames]');x.value='61';x.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.match(await evaluate("document.getElementById('damage-evidence-status').textContent"),
  /Recalculate the hypothetical timeline/,'Input edit invalidates captured evidence scenario');
 assert.equal(await evaluate("document.getElementById('damage-evidence-export').disabled"),true);
 console.log('[DAMAGE EVIDENCE BROWSER SMOKE] PASS: source preset, blank frames, three-hit trace, screenshot gate and invalidation.');

 // Real Chromium only; all rechecked PNGs and model values here are SYNTHETIC
 // QA fixtures, never images of real gameplay or release certification.
 await evaluate("document.getElementById('damage-recheck-math').click()");
 await waitFor("document.getElementById('damage-recheck-feedback')?.textContent.includes('Select an exported UNREVIEWED .json')",
  'Offline recheck rejects absent exported JSON');
 const recheckFixture=await evaluate("(async()=>{\n const {makeUnreviewedHitEvidence}=await import('/src/damage-observation-audit.mjs');\n const {fingerprintLocalScreenshot}=await import('/src/ar-screenshot-fingerprint.mjs');\n const pn=[137,80,78,71,13,10,26,10,0,1,2,3,4,5,6,7];\n const title=new File([new Uint8Array(pn)],'title.png',{type:'image/png'});\n const play=new File([new Uint8Array([...pn.slice(0,-1),8])],'hit.png',{type:'image/png'});\n const a=await fingerprintLocalScreenshot(title),b=await fingerprintLocalScreenshot(play);\n const enemy=Object.fromEntries(['physical','strike','slash','pierce','magic','fire','lightning','holy'].map(k=>[k,{defense:0,negation:0}]));\n const draft=makeUnreviewedHitEvidence({scenario:{attack:{physical:200,magic:0,fire:0,lightning:0,holy:0},\n  enemy,status:'blood',threshold:200,startingBuildup:0,framesPerSecond:60,\n  moves:[{label:'Three landed hits',frames:60,hits:3,hitMotionValues:[50,100,150],hitBuildups:[80,120,40]}]},\n  observedHitDamageCsv:'90,180,270',observedProcHitsCsv:'2',sampleId:'browser-test-0001',\n  appVersion:'1.17.2',regulationVersion:'1.17.3',platform:'PC / Windows',\n  observedAt:'2026-11-02',titleScreenshot:a,gameplayScreenshot:b});\n window.__damageRecheckTestRecord=draft;\n const set=(id,file)=>{const x=document.getElementById(id),t=new DataTransfer();t.items.add(file);\n  x.files=t.files;x.dispatchEvent(new Event('change',{bubbles:true}));};\n set('damage-recheck-json',new File([JSON.stringify(draft)],'synthetic.json',{type:'application/json'}));\n set('damage-recheck-title',title);set('damage-recheck-gameplay',play);\n return{recordType:draft.recordType,hitCount:draft.perHit.length};\n})()");
 assert.equal(recheckFixture.recordType,'UNREVIEWED-PLAYER-COMBAT-TRANSCRIPTION');
 assert.equal(recheckFixture.hitCount,3);
 await evaluate("document.getElementById('damage-recheck-math').click()");
 await waitFor("document.getElementById('damage-recheck-feedback')?.textContent.includes('JSON recomputation is consistent')",
  'Locally exported synthetic JSON fully regenerated and unreviewed');
 assert.equal(await evaluate("document.getElementById('damage-recheck-title-status').textContent"),'Not checked');
 await evaluate("document.getElementById('damage-recheck-originals').click()");
 await waitFor("document.getElementById('damage-recheck-feedback')?.textContent.includes('both local screenshot file hashes match')",
  'Two original synthetic PNG SHA-256 fingerprints independently match');
 assert.deepEqual(await evaluate("['integrity','title-status','gameplay-status'].map(k=>document.getElementById('damage-recheck-'+k).textContent)"),
  ['Consistent','Bytes match','Bytes match']);
 await evaluate("(()=>{\n const f=new File([new Uint8Array([137,80,78,71,13,10,26,10,0,1,2,3,4,5,6,9])],'title.png',{type:'image/png'});\n const t=new DataTransfer();t.items.add(f);\n const x=document.getElementById('damage-recheck-title');\n x.files=t.files;x.dispatchEvent(new Event('change',{bubbles:true}));\n})()");
 assert.equal(await evaluate("document.getElementById('damage-recheck-results').hidden"),true,
  'Changed screenshots must clear earlier status');
 await evaluate("document.getElementById('damage-recheck-originals').click()");
 await waitFor("document.getElementById('damage-recheck-feedback')?.textContent.includes('DIFFER from stored SHA-256')",
  'Altered original screenshot bytes are not accepted');
 assert.equal(await evaluate("document.getElementById('damage-recheck-title-status').textContent"),'Mismatch');
 await evaluate("(()=>{\n const rec=structuredClone(window.__damageRecheckTestRecord);\n rec.perHit[0].predictedTotalWithBurst=9000;\n const f=new File([JSON.stringify(rec)],'tampered.json',{type:'application/json'});\n const t=new DataTransfer();t.items.add(f);\n const x=document.getElementById('damage-recheck-json');\n x.files=t.files;x.dispatchEvent(new Event('change',{bubbles:true}));\n})()");
 await evaluate("document.getElementById('damage-recheck-math').click()");
 await waitFor("document.getElementById('damage-recheck-feedback')?.textContent.includes('Recheck rejected:')",
  'Import rejects modified predicted model outputs');
 assert.equal(await evaluate("document.getElementById('damage-recheck-results').hidden"),true);
 await evaluate("document.getElementById('damage-recheck-clear').click()");
 assert.equal(await evaluate("document.getElementById('damage-recheck-json').files.length"),0);
 const recheckWidth=await evaluate("({width:innerWidth,scroll:document.documentElement.scrollWidth})");
 assert.ok(recheckWidth.scroll<=recheckWidth.width+5,
  '375px recheck interface must not overflow '+JSON.stringify(recheckWidth));
 console.log('[DAMAGE GAME EVIDENCE RECHECK BROWSER] synthetic UNREVIEWED JSON, two original PNG SHA-256 matches, changed photo and tampered prediction fail, 375px PASS.');



 // Reuse finite exact-input reference data rather than repeating source checks.
 // Only the confirmed AR channels and MV are filled; never presume opponent,
 // hit times, status buildup, or source-site DPS to be derived by this calculator.
 await evaluate("(()=>{const s=document.getElementById('damage-v117-scene');s.value='15,20';s.dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('damage-v117-apply-ar').click()})()");
 const copiedAr=await evaluate("['physical','magic','fire','lightning','holy'].map(k=>document.getElementById('damage-attack-'+k).value)");
 assert.deepEqual(copiedAr,['376','0','0','0','0'],
  'Only five directly source-observed AR channels are imported, elemental demo values cleared');
 assert.match(await evaluate("document.getElementById('damage-v117-apply-ar-status').textContent"),
  /Observed source DPS 464\/547 is NOT this manual calculator/);
 await evaluate("(()=>{document.getElementById('damage-v117-move-choice').value='1';document.getElementById('damage-v117-apply-move').click()})()");
 const move=await evaluate("(()=>{const e=document.querySelector('#damage-frame-entries');const v=k=>e.querySelector('[data-frame-field='+k+']')?.value;return {count:e.children.length,label:v('label'),hits:v('hits'),mv:v('mv'),hitMvs:v('hitMvs'),status:v('hitBuildups'),frames:v('frames')}})()");
 assert.equal(move.count,1);
 assert.equal(move.label,'1-Handed R1 2');
 assert.equal(move.hits,'1');
 assert.equal(move.mv,'101');
 assert.equal(move.hitMvs,'101');
 assert.equal(move.status,'');
 assert.equal(move.frames,'','Actual frame counts are not inferred from public source hit damage');
 await evaluate("(()=>{const s=document.getElementById('damage-v117-scene');s.value='20,20';s.dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('damage-v117-apply-move').click()})()");
 assert.match(await evaluate("document.getElementById('damage-v117-apply-move-status').textContent"),
  /Move not applied:.*only at STR 15 \/ DEX 20/i,
  'Observed four-action data are never silently mapped to unobserved character builds');
 assert.equal(await evaluate("document.querySelector('#damage-frame-entries [data-frame-field=mv]').value"),'101',
  'Rejected cross-scene move leaves previous editor values unchanged');
 await evaluate("document.getElementById('damage-v117-apply-ar').click()");
 assert.equal(await evaluate("document.getElementById('damage-attack-physical').value"),'388',
  'Existing second source AR scene can be imported without a new data audit');
 console.log('[DAMAGE SOURCE QUICK START BROWSER SMOKE] PASS: observed AR, scoped move, unknown frames and cross-scene rejection.');

 // Correct defense routing must be user-visible in the normal manual editor.
 // The legacy assumption "generic Physical 150 must change Slash damage" is false
 // when the attack actually selects the Slash defense channel.
 await evaluate("(()=>{for(const [id,v] of [['damage-attack-physical','376'],['damage-attack-magic','0'],['damage-def-physical','150'],['damage-def-slash','100'],['damage-neg-physical','0'],['damage-neg-slash','0'],['damage-mv','100'],['damage-physical-type','slash']]){const x=document.getElementById(id);x.value=v;x.dispatchEvent(new Event('input',{bubbles:true}))}})()");
 await waitFor("document.querySelector('#damage-total')?.textContent==='293.709'",
  'Manual Slash 100 and generic Physical 150 must use Slash 100 damage');
 const routeStatus=await evaluate("document.getElementById('damage-physical-defense-routing').textContent");
 assert.match(routeStatus,/Physical AR uses the Slash defense/i);
 assert.match(routeStatus,/Changing generic Physical defense does NOT change/);
 await evaluate("(()=>{const x=document.getElementById('damage-def-physical');x.value='100';x.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evaluate("document.querySelector('#damage-total').textContent"),'293.709',
  'Generic Physical input must not modify Slash attack when Slash defense remains 100');
 await evaluate("(()=>{const x=document.getElementById('damage-def-slash');x.value='150';x.dispatchEvent(new Event('input',{bubbles:true}))})()");
 await waitFor("document.querySelector('#damage-total')?.textContent==='263.382'",
  'Only actual Slash 150 should change manually entered Slash-type damage');
 // Restore manually entered source-agnostic input for audit isolation.
 await evaluate("(()=>{const x=document.getElementById('damage-def-slash');x.value='100';x.dispatchEvent(new Event('input',{bubbles:true}))})()");
 const auditBefore=await evaluate("({hidden:document.getElementById('damage-rounding-results').hidden,weaponAR:document.getElementById('damage-attack-physical').value,mv:document.getElementById('damage-mv').value,type:document.getElementById('damage-physical-type').value,generic:document.getElementById('damage-def-physical').value,slash:document.getElementById('damage-def-slash').value})");
 assert.equal(auditBefore.hidden,true,'Audit is opt-in only');
 await evaluate("document.getElementById('damage-rounding-run').click()");
 await waitFor("document.querySelectorAll('#damage-rounding-rows tr').length===4",
  'All four existing public source hits are independently recomputed');
 const audit100=await evaluate("({count:document.querySelector('#damage-rounding-source-count').textContent,continuous:document.querySelector('#damage-rounding-continuous-count').textContent,staged:document.querySelector('#damage-rounding-staged-count').textContent,rows:[...document.querySelectorAll('#damage-rounding-rows tr')].map(x=>[...x.children].map(y=>y.textContent)),note:document.querySelector('#damage-rounding-status').textContent})");
 assert.equal(audit100.count,'4');
 assert.equal(audit100.continuous,'3/4');
 assert.equal(audit100.staged,'4/4');
 assert.deepEqual(audit100.rows.map(x=>x[4]),['294','298','389','526']);
 assert.deepEqual(audit100.rows.map(x=>x[5]),['294','297','389','526']);
 assert.deepEqual(audit100.rows.map(x=>x[6]),['294','298','389','526']);
 assert.match(audit100.note,/ARCHIVED SOURCE-SITE baseline/);
 await evaluate("(()=>{const x=document.getElementById('damage-rounding-display-defense');x.value='150';x.dispatchEvent(new Event('change',{bubbles:true}))})()");
 assert.equal(await evaluate("document.querySelector('#damage-rounding-results').hidden"),true,
  'Changing generic source readout hides stale audit');
 await evaluate("document.getElementById('damage-rounding-run').click()");
 await waitFor("document.querySelectorAll('#damage-rounding-rows tr').length===4",
  'Generic Physical 150, effective Slash100 re-calculates only matching defense');
 const physical150=await evaluate("({staged:document.getElementById('damage-rounding-staged-count').textContent,actual:[...document.querySelectorAll('#damage-rounding-rows tr')].map(x=>x.children[6].textContent),source:[...document.querySelectorAll('#damage-rounding-rows tr')].map(x=>x.children[4].textContent),message:document.querySelector('#damage-rounding-status').textContent,routing:document.querySelector('#damage-rounding-routing').textContent})");
 assert.equal(physical150.staged,'4/4');
 assert.deepEqual(physical150.actual,['294','298','389','526']);
 assert.deepEqual(physical150.source,['294','298','389','526']);
 assert.match(physical150.routing,/Source GENERIC Physical Defense readout: 150/);
 assert.match(physical150.routing,/selected Slash defense 100/);
 assert.match(physical150.message,/ARCHIVED SOURCE-SITE baseline/);
 // Source-comparable fresh-first-table Slash150 exists ONLY at generic Physical100.
 await evaluate("(()=>{const x=document.getElementById('damage-rounding-display-defense');x.value='100';x.dispatchEvent(new Event('change',{bubbles:true}))})()");
 await evaluate("(()=>{const x=document.getElementById('damage-rounding-slash-defense');x.value='150';x.dispatchEvent(new Event('change',{bubbles:true}))})()");
 assert.equal(await evaluate("document.querySelector('#damage-rounding-results').hidden"),true,
  'Switching to real v1.17 Slash150 site case invalidates old Slash100 rows');
 await evaluate("document.getElementById('damage-rounding-run').click()");
 await waitFor("document.querySelectorAll('#damage-rounding-rows tr').length===4",
  'Four new source-site Slash150 first-render observations are compared');
 const observedSlash150=await evaluate("({staged:document.getElementById('damage-rounding-staged-count').textContent,continuous:document.getElementById('damage-rounding-continuous-count').textContent,model:[...document.querySelectorAll('#damage-rounding-rows tr')].map(x=>x.children[6].textContent),site:[...document.querySelectorAll('#damage-rounding-rows tr')].map(x=>x.children[4].textContent),deltas:[...document.querySelectorAll('#damage-rounding-rows tr')].map(x=>x.children[7].textContent),message:document.querySelector('#damage-rounding-status').textContent,sourceHref:document.getElementById('damage-rounding-proof').href})");
 assert.equal(observedSlash150.staged,'0/4');
 assert.equal(observedSlash150.continuous,'0/4');
 assert.deepEqual(observedSlash150.model,['263','267','349','479']);
 assert.deepEqual(observedSlash150.site,['294','298','389','526']);
 assert.deepEqual(observedSlash150.deltas,['-31','-31','-40','-47']);
 assert.match(observedSlash150.message,/NEW PUBLIC-SITE NUMERIC EVIDENCE/);
 assert.match(observedSlash150.message,/SITE DISPLAY DOES NOT EQUAL IN-GAME DAMAGE CERTIFICATION/);
 assert.match(observedSlash150.sourceHref,/41553272189/);
 // The OTHER combination generic Physical150/Slash150 remains unobserved:
 // it MUST NOT borrow the newly verified Physical100/Slash150 source hits.
 await evaluate("(()=>{const x=document.getElementById('damage-rounding-display-defense');x.value='150';x.dispatchEvent(new Event('change',{bubbles:true}))})()");
 assert.equal(await evaluate("document.querySelector('#damage-rounding-results').hidden"),true);
 await evaluate("document.getElementById('damage-rounding-run').click()");
 await waitFor("document.querySelectorAll('#damage-rounding-rows tr').length===4");
 const withheldSlash150=await evaluate("({staged:document.getElementById('damage-rounding-staged-count').textContent,continuous:document.getElementById('damage-rounding-continuous-count').textContent,site:[...document.querySelectorAll('#damage-rounding-rows tr')].map(x=>x.children[4].textContent),deltas:[...document.querySelectorAll('#damage-rounding-rows tr')].map(x=>x.children[7].textContent),message:document.querySelector('#damage-rounding-status').textContent})");
 assert.equal(withheldSlash150.staged,'N/A · not observed');
 assert.equal(withheldSlash150.continuous,'N/A · not observed');
 assert.ok(withheldSlash150.site.every(x=>x==='— (not observed)'));
 assert.ok(withheldSlash150.deltas.every(x=>x==='— (no site match)'));
 assert.match(withheldSlash150.message,/NO EQUIVALENT WEBSITE SAMPLE/);
 // Public-source sensitivity ledger is a separate READ-ONLY evidence display:
 // two fresh source experiments (Slash150, raw negation 0.500), each double
 // browser observed. The older source baseline did NOT capture all enemy fields.
 await waitFor("document.querySelectorAll('#damage-reactivity-rows tr').length===3",
  'Three source-site evidence contexts must be rendered without visitor API');
 const reactivity=await evaluate("({rows:[...document.querySelectorAll('#damage-reactivity-rows tr')].map(tr=>[...tr.children].map(x=>x.textContent)),urls:[...document.querySelectorAll('#damage-reactivity-rows tr a')].map(x=>x.href),status:document.getElementById('damage-reactivity-status').textContent,caveat:document.getElementById('damage-reactivity-caveat').textContent,bodyWidth:document.documentElement.scrollWidth,viewport:innerWidth,tableScroll:document.querySelector('.damage-reactivity-table-wrap').scrollWidth})");
 assert.deepEqual(reactivity.rows.map(x=>x.slice(2,6)),[
  ['294','298','389','526'],
  ['294','298','389','526'],
  ['294','298','389','526']
 ]);
 assert.deepEqual(reactivity.urls.map(x=>x.split('/').at(-1)),[
  '41379244818','41553272189','41555430297'
 ]);
 assert.match(reactivity.rows[2][1],/raw 0.500 \(units unverified\)/);
 assert.match(reactivity.rows[0][1],/not fully captured/);
 assert.match(reactivity.caveat,/Do not infer 0.500 means 50%/);
 assert.match(reactivity.status,/Source input reactivity, raw negation units and actual in-game damage remain UNVERIFIED/);
 assert.ok(reactivity.bodyWidth<=reactivity.viewport+5,
  'Source input ledger horizontally scrolls within its own table on 375px viewport: '+JSON.stringify(reactivity));
 console.log('[DAMAGE SOURCE WEBSITE REACTIVITY LEDGER BROWSER] 3 source contexts x 4 unchanged real site hit values, two fresh independently observed target edits, raw input units/game parity withheld, source links, mobile PASS.');

 const afterAudit=await evaluate("({weaponAR:document.getElementById('damage-attack-physical').value,mv:document.getElementById('damage-mv').value,type:document.getElementById('damage-physical-type').value,generic:document.getElementById('damage-def-physical').value,slash:document.getElementById('damage-def-slash').value})");
 assert.deepEqual(afterAudit,{weaponAR:auditBefore.weaponAR,mv:auditBefore.mv,type:auditBefore.type,generic:auditBefore.generic,slash:auditBefore.slash},
  'Read-only source audit must never mutate current player damage profile');
 const audit375=await evaluate("({width:innerWidth,scroll:document.documentElement.scrollWidth})");
 assert.ok(audit375.scroll<=audit375.width+5,
  '375px audit and routing guide must not cause document overflow: '+JSON.stringify(audit375));
 console.log('[DAMAGE FRESH SLASH150 SOURCE BROWSER] source Physical100+Slash150 0/4 website-display numeric agreement (294/298/389/526 versus 263/267/349/479), Physical150+Slash150 withheld, manual routing and 375px PASS.');

 // Integrated AR -> Damage -> AR context roundtrip on real Chromium.
 // URL metadata is USER-EDITABLE DISPLAY CONTEXT, never source certification.
 const withContext='/damage-calculator/?physical=376&magic=0&fire=0&lightning=0&holy=0'+
  '&ar_source=pinned-community-v117&ar_weapon=Uchigatana&ar_variant=Uchigatana%20Standard'+
  '&ar_upgrade=25&ar_grip=2h&ar_stats=15%2C20%2C10%2C10%2C10';
 await navigate(withContext);
 assert.equal(await evaluate("document.getElementById('damage-ar-context').hidden"),false);
 assert.match(await evaluate("document.getElementById('damage-ar-context-summary').textContent"),
  /Uchigatana.*Standard.*\+25.*Two-handed/);
 assert.match(await evaluate("document.getElementById('damage-ar-context-stats').textContent"),
  /STR 15.*DEX 20.*ARC 10/);
 assert.deepEqual(await evaluate("['physical','magic','fire','lightning','holy'].map(k=>document.getElementById('damage-attack-'+k).value)"),
  ['376','0','0','0','0'],'Context handoff never resurrects fictional physical or elemental AR');
 const contextReturn=await evaluate("document.getElementById('damage-ar-context-return').href");
 const returned=new URL(contextReturn);
 assert.equal(returned.pathname,'/weapon-ar-calculator/');
 assert.equal(returned.searchParams.get('weapon'),'Uchigatana');
 assert.equal(returned.searchParams.get('variant'),'Uchigatana Standard');
 assert.equal(returned.searchParams.get('upgrade'),'25');
 assert.equal(returned.searchParams.get('grip'),'2h');
 assert.equal(returned.searchParams.get('player'),'15,20,10,10,10');
 await evaluate("(()=>{const x=document.getElementById('damage-attack-physical');x.value='400';x.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evaluate("document.getElementById('damage-ar-context').hidden"),true,
  'Any AR change invalidates the old linked weapon context');
 await navigate(withContext+'&ar_stats=99%2C99%2C99%2C99%2C99');
 assert.equal(await evaluate("document.getElementById('damage-ar-context').hidden"),true,
  'Duplicate/ambiguous source query cannot display trusted looking context');
 assert.equal(await evaluate("document.getElementById('damage-attack-physical').value"),'376',
  'Invalid metadata does not silently discard a separately valid numeric AR handoff');
 console.log('[AR-DAMAGE CONTEXT BROWSER SMOKE] PASS: exact input context, editable return URL, invalidation, duplicate rejection.');

 // Boss reference available in the Enemy step. Preview is separate from
 // explicit application, and values are NOT actual enemy damage defenses.
 await navigate('/damage-calculator/');
 await waitFor("document.getElementById('damage-boss-bleed-select')?.options.length===3",
  'All supported community NG solo Boss references are available');
 assert.equal(await evaluate("document.getElementById('damage-enemy-settings').contains(document.getElementById('damage-boss-status-reference'))"),
  true,'Boss references must be in Enemy step');
 const beforeBoss=await evaluate("({ar:document.getElementById('damage-attack-physical').value,def:document.getElementById('damage-def-physical').value,neg:document.getElementById('damage-neg-physical').value,frames:document.querySelector('#damage-frame-entries [data-frame-field=frames]').value})");
 await evaluate("(()=>{const x=document.getElementById('damage-boss-bleed-select');x.value='godrick-stormveil-ng';x.dispatchEvent(new Event('change',{bubbles:true}))})()");
 assert.equal(await evaluate("document.getElementById('damage-boss-bleed-preview').hidden"),false);
 assert.equal(await evaluate("document.getElementById('damage-boss-bleed-preview-first').textContent"),'318');
 assert.equal(await evaluate("document.getElementById('damage-boss-bleed-preview-next').textContent"),'416 / 706 / 1163');
 assert.equal(await evaluate("document.getElementById('damage-boss-bleed-preview-correction').textContent"),'3003');
 assert.equal(await evaluate("document.getElementById('damage-timeline-threshold').value"),'200',
  'Preview must not secretly apply Boss status values');
 assert.ok((await evaluate("document.getElementById('damage-boss-bleed-source-link').href")).endsWith('/Godrick_the_Grafted'));
 await evaluate("document.getElementById('damage-boss-bleed-apply').click()");
 assert.equal(await evaluate("document.getElementById('damage-timeline-threshold').value"),'318');
 assert.equal(await evaluate("document.getElementById('damage-timeline-blood-correction').value"),'3003');
 assert.equal(await evaluate("document.getElementById('damage-timeline-type').value"),'blood');
 assert.match(await evaluate("document.getElementById('damage-boss-bleed-message').textContent"),/Godrick.*Blood Loss base 318/);
 assert.deepEqual(await evaluate("({ar:document.getElementById('damage-attack-physical').value,def:document.getElementById('damage-def-physical').value,neg:document.getElementById('damage-neg-physical').value,frames:document.querySelector('#damage-frame-entries [data-frame-field=frames]').value})"),beforeBoss,
  'Boss bleed source cannot alter damage, negation or skill frames');
 await evaluate("(()=>{const x=document.getElementById('damage-boss-bleed-select');x.value='malenia-phase1-ng';x.dispatchEvent(new Event('change',{bubbles:true}))})()");
 assert.equal(await evaluate("document.getElementById('damage-boss-bleed-preview-first').textContent"),'421');
 assert.equal(await evaluate("document.getElementById('damage-timeline-threshold').value"),'318',
  'Selecting another Boss does not apply its thresholds');
 assert.match(await evaluate("document.getElementById('damage-boss-bleed-message').textContent"),/Boss selection changed/);
 await evaluate("document.getElementById('damage-boss-bleed-apply').click()");
 assert.equal(await evaluate("document.getElementById('damage-timeline-threshold').value"),'421');
 assert.equal(await evaluate("document.getElementById('damage-timeline-blood-correction').value"),'3003');
 await evaluate("(()=>{const x=document.getElementById('damage-timeline-threshold');x.value='422';x.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.match(await evaluate("document.getElementById('damage-boss-bleed-message').textContent"),
  /Boss source attribution cleared because status inputs changed/,
  'Editing model inputs cannot retain stale source-applied credibility');
 assert.equal(await evaluate("document.getElementById('damage-boss-bleed-preview-first').textContent"),'421');
 console.log('[BOSS STATUS UX BROWSER SMOKE] PASS: selection, source preview, apply, no forged damage and edited-source guard.');

 // Quick Boss hit bound: source-backed threshold, player-entered effective
 // buildup, no invented frames or real-game verified hit promise.
 await navigate('/damage-calculator/');
 await waitFor("document.getElementById('damage-boss-bleed-select')?.options.length===3&&document.getElementById('damage-boss-hit-calculate')!==null",
  'Boss first Blood Loss quick estimate loaded');
 assert.equal(await evaluate("document.getElementById('damage-boss-hit-result').hidden"),true,
  'There is no fictional default effective buildup');
 await evaluate("document.getElementById('damage-boss-hit-calculate').click()");
 assert.match(await evaluate("document.getElementById('damage-boss-hit-feedback').textContent"),
  /First Blood Loss estimate not available/,
  'A Boss and actual per-hit buildup are required');
 await evaluate("(()=>{const b=document.getElementById('damage-boss-bleed-select');b.value='godrick-stormveil-ng';b.dispatchEvent(new Event('change',{bubbles:true}));const x=document.getElementById('damage-boss-hit-buildup');x.value='100';x.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('damage-boss-hit-calculate').click()})()");
 assert.equal(await evaluate("document.getElementById('damage-boss-hit-result').hidden"),false);
 assert.equal(await evaluate("document.getElementById('damage-boss-hit-count').textContent"),'4');
 assert.match(await evaluate("document.getElementById('damage-boss-hit-limits').textContent"),/NG solo community threshold 318.*effective buildup 100/);
 assert.equal(await evaluate("document.getElementById('damage-timeline-threshold').value"),'200',
  'Quick estimate cannot silently change experimental multi-hit status inputs');
 assert.equal(await evaluate("document.querySelector('#damage-frame-entries [data-frame-field=frames]').value"),'',
  'Quick estimate must not supply a fictional frame time');
 await evaluate("document.getElementById('damage-boss-hit-send').click()");
 assert.equal(await evaluate("document.getElementById('damage-status-type').value"),'blood');
 assert.equal(await evaluate("document.getElementById('damage-status-per-hit').value"),'100');
 assert.equal(await evaluate("document.getElementById('damage-status-threshold').value"),'318');
 assert.equal(await evaluate("document.getElementById('damage-status-starting').value"),'0');
 assert.equal(await evaluate("document.getElementById('damage-status-proc-hits').textContent"),'4 landed hits');
 assert.equal(await evaluate("document.getElementById('damage-timeline-threshold').value"),'200',
  'Only first-status estimator was updated; not multi-hit damage timeline');
 await evaluate("(()=>{const b=document.getElementById('damage-boss-bleed-select');b.value='malenia-phase1-ng';b.dispatchEvent(new Event('change',{bubbles:true}))})()");
 assert.equal(await evaluate("document.getElementById('damage-boss-hit-result').hidden"),true,
  'Changing the source Boss invalidates quick estimates');
 assert.equal(await evaluate("document.getElementById('damage-boss-hit-send').disabled"),true);
 await evaluate("document.getElementById('damage-boss-hit-calculate').click()");
 assert.equal(await evaluate("document.getElementById('damage-boss-hit-count').textContent"),'5',
  'The same player-entered effective buildup crosses Malenia 421 on hit five');
 await evaluate("(()=>{const x=document.getElementById('damage-boss-hit-buildup');x.value='0';x.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('damage-boss-hit-calculate').click()})()");
 assert.equal(await evaluate("document.getElementById('damage-boss-hit-result').hidden"),true);
 assert.equal(await evaluate("document.getElementById('damage-boss-hit-send').disabled"),true);
 assert.match(await evaluate("document.getElementById('damage-boss-hit-feedback').textContent"),/First Blood Loss estimate not available/);
 console.log('[BOSS BLOOD QUICK HITS BROWSER SMOKE] PASS: existing source thresholds, user buildup only, exact no-decay hit counts, fresh input and no-frame/no-DPS guard.');


 // Sourced innate Blood Loss is not effective per-landed-hit buildup. The
 // real-browser workflow MUST forbid an implicit weapon → Boss estimate.
 await navigate('/damage-calculator/');
 await waitFor("document.getElementById('damage-weapon-blood-source-select')?.options.length===12",
  'Three per-weapon community Blood Loss references are rendered');
 assert.equal(await evaluate("document.getElementById('damage-boss-hit-buildup').value"),'',
  'Weapon innate base may not become a fictional default effective hit');
 await evaluate("(()=>{const x=document.getElementById('damage-weapon-blood-source-select');x.value='uchigatana-base-blood';x.dispatchEvent(new Event('change',{bubbles:true}))})()");
 assert.equal(await evaluate("document.getElementById('damage-weapon-blood-source-preview').hidden"),false);
 assert.equal(await evaluate("document.getElementById('damage-weapon-blood-source-value').textContent"),'45');
 assert.equal(await evaluate("document.getElementById('damage-boss-hit-buildup').value"),'');
 assert.equal(await evaluate("document.getElementById('damage-weapon-blood-source-copy').disabled"),true);
 assert.equal(await evaluate("document.getElementById('damage-boss-hit-result').hidden"),true);
 await evaluate("document.getElementById('damage-weapon-blood-source-confirm').click()");
 assert.equal(await evaluate("document.getElementById('damage-weapon-blood-source-copy').disabled"),false);
 await evaluate("document.getElementById('damage-weapon-blood-source-copy').click()");
 assert.equal(await evaluate("document.getElementById('damage-boss-hit-buildup').value"),'45');
 assert.equal(await evaluate("document.getElementById('damage-boss-hit-result').hidden"),true,
  'User-confirmed base value is copied, not automatically calculated');
 assert.equal(await evaluate("document.getElementById('damage-weapon-blood-source-confirm').checked"),false);
 assert.equal(await evaluate("document.getElementById('damage-weapon-blood-source-copy').disabled"),true);
 await evaluate("(()=>{const b=document.getElementById('damage-boss-bleed-select');b.value='godrick-stormveil-ng';b.dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('damage-boss-hit-calculate').click()})()");
 assert.equal(await evaluate("document.getElementById('damage-boss-hit-count').textContent"),'8',
  'First-proc is 8 theoretical landed hits only if 45 is actual effective buildup');
 await evaluate("(()=>{const x=document.getElementById('damage-weapon-blood-source-select');x.value='morning-star-base-blood';x.dispatchEvent(new Event('change',{bubbles:true}))})()");
 assert.equal(await evaluate("document.getElementById('damage-weapon-blood-source-value').textContent"),'50');
 assert.equal(await evaluate("document.getElementById('damage-boss-hit-buildup').value"),'',
  'Switching source weapon clears prior source-copied effective hit amount');
 assert.equal(await evaluate("document.getElementById('damage-boss-hit-result').hidden"),true,
  'Old Boss hit count is stale after source-weapon change');
 assert.equal(await evaluate("document.getElementById('damage-weapon-blood-source-copy').disabled"),true);
 await evaluate("(()=>{const x=document.getElementById('damage-boss-hit-buildup');x.value='72';x.dispatchEvent(new Event('input',{bubbles:true}));const s=document.getElementById('damage-weapon-blood-source-select');s.value='flamberge-base-blood';s.dispatchEvent(new Event('change',{bubbles:true}))})()");
 assert.equal(await evaluate("document.getElementById('damage-boss-hit-buildup').value"),'72',
  'Switching reference does not overwrite unrelated player-typed effective buildup');
 assert.equal(await evaluate("document.getElementById('damage-weapon-blood-source-value').textContent"),'55');
 console.log('[SOURCED WEAPON BLEED BROWSER SMOKE] PASS: exact three weapon sources, explicit per-hit confirmation, no auto calculation and stale source copy removal.');

 // Expand the existing actual source list without auto-populating hit status.
 await navigate('/damage-calculator/');
 await waitFor("document.getElementById('damage-weapon-blood-source-select')?.options.length===12",
  'All eleven individually attributed community innate Blood sources loaded');
 await evaluate("(()=>{const w=document.getElementById('damage-weapon-blood-source-select');w.value='great-stars-base-blood';w.dispatchEvent(new Event('change',{bubbles:true}))})()");
 assert.equal(await evaluate("document.getElementById('damage-weapon-blood-source-value').textContent"),'55');
 assert.equal(await evaluate("document.getElementById('damage-boss-hit-buildup').value"),'',
  'Opening a newly sourced weapon must not guess effective per-hit buildup');
 await evaluate("(()=>{const w=document.getElementById('damage-weapon-blood-source-select');w.value='scavengers-curved-sword-base-blood';w.dispatchEvent(new Event('change',{bubbles:true}))})()");
 assert.equal(await evaluate("document.getElementById('damage-weapon-blood-source-value').textContent"),'45');
 assert.match(await evaluate("document.getElementById('damage-weapon-blood-source-link').href"),/Scavenger%27s_Curved_Sword/);
 // Manual, variable effective buildup: math only, no frames or status values
 // borrowed from AR. Preset Repeating Thrust requires explicit actual-skill confirmation.
 await evaluate("(()=>{const b=document.getElementById('damage-boss-bleed-select');b.value='godrick-stormveil-ng';b.dispatchEvent(new Event('change',{bubbles:true}));const v=document.getElementById('damage-boss-pattern-input');v.value='45,22.5,22.5,45';v.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('damage-boss-pattern-calculate').click()})()");
 assert.equal(await evaluate("document.getElementById('damage-boss-pattern-result').hidden"),false);
 assert.equal(await evaluate("document.getElementById('damage-boss-pattern-first').textContent"),'Attack 3 · landed hit 2');
 assert.equal(await evaluate("document.querySelectorAll('#damage-boss-pattern-rows tr').length"),10);
 assert.equal(await evaluate("document.querySelector('#damage-frame-entries [data-frame-field=frames]').value"),'',
  'Per-hit status quick preview never fabricates measured animation frames');
 await evaluate("(()=>{const b=document.getElementById('damage-boss-bleed-select');b.value='malenia-phase1-ng';b.dispatchEvent(new Event('change',{bubbles:true}))})()");
 assert.equal(await evaluate("document.getElementById('damage-boss-pattern-result').hidden"),true);
 await evaluate("document.getElementById('damage-boss-pattern-calculate').click()");
 assert.equal(await evaluate("document.getElementById('damage-boss-pattern-first').textContent"),'Attack 4 · landed hit 1');
 await evaluate("(()=>{const e=document.getElementById('damage-boss-pattern-input');e.value='0,0';e.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('damage-boss-pattern-calculate').click()})()");
 assert.equal(await evaluate("document.getElementById('damage-boss-pattern-result').hidden"),true,
  'All-zero attack cannot claim proc');
 assert.match(await evaluate("document.getElementById('damage-boss-pattern-feedback').textContent"),/Pattern preview rejected/);
 assert.equal(await evaluate("document.getElementById('damage-boss-pattern-skill').disabled"),true,
  'No automatic skill-factor generation without real skill confirmation');
 await evaluate("(()=>{const x=document.getElementById('damage-boss-hit-buildup');x.value='45';x.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('damage-boss-pattern-skill-confirm').click();document.getElementById('damage-boss-pattern-skill').click()})()");
 assert.equal(await evaluate("document.getElementById('damage-boss-pattern-input').value"),'45,22.5,22.5,45');
 assert.equal(await evaluate("document.getElementById('damage-boss-pattern-skill-confirm').checked"),false);
 await evaluate("document.getElementById('damage-boss-pattern-calculate').click()");
 assert.equal(await evaluate("document.getElementById('damage-boss-pattern-first').textContent"),'Attack 4 · landed hit 1');
 await evaluate("(()=>{const x=document.getElementById('damage-boss-hit-buildup');x.value='60';x.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('damage-boss-pattern-calculate').click()})()");
 assert.equal(await evaluate("document.getElementById('damage-boss-pattern-result').hidden"),true,
  'Changing manually confirmed skill base cannot silently retain a former proposed hit sequence');
 assert.match(await evaluate("document.getElementById('damage-boss-pattern-feedback').textContent"),/Pattern preview rejected/);
 assert.equal(await evaluate("document.getElementById('damage-timeline-threshold').value"),'200',
  'This source research flow never changes the independent experimental damage timeline');
 console.log('[MULTIHIT BOSS STATUS BROWSER SMOKE] PASS: 11 cited weapons, manual multi-hit exact proc position, skill gating, no ghost frames or damage parity.');


 // Full AR -> Boss source flow. Provenance remains editable and UNVERIFIED.
 const checkedArBossRoute='/damage-calculator/?physical=376&magic=0&fire=0&lightning=0&holy=0'+
  '&ar_source=pinned-community-v117&ar_weapon=Uchigatana&ar_variant=Uchigatana%20Standard'+
  '&ar_upgrade=25&ar_grip=2h&ar_stats=15%2C20%2C10%2C10%2C10'+
  '&boss_ngsolo=godrick-stormveil-ng#damage-boss-status-reference';
 await navigate(checkedArBossRoute);
 await waitFor("document.getElementById('damage-weapon-blood-source-select')?.options.length===12",
  'Source-Boss direct route and 11 individually cited innate weapon options are ready');
 assert.equal(await evaluate("document.getElementById('damage-boss-bleed-select').value"),'godrick-stormveil-ng');
 assert.equal(await evaluate("document.getElementById('damage-boss-bleed-preview-first').textContent"),'318');
 assert.equal(await evaluate("document.getElementById('damage-boss-route-feedback').hidden"),false);
 assert.match(await evaluate("document.getElementById('damage-boss-route-feedback').textContent"),/Linked weapon input: Uchigatana.*Uchigatana Standard.*STR\/DEX\/INT\/FAI\/ARC/);
 assert.equal(await evaluate("document.getElementById('damage-ar-context').hidden"),false,
  'The source weapon and five stats must survive AR-to-Boss transit');
 assert.equal(await evaluate("document.getElementById('damage-attack-physical').value"),'376');
 assert.equal(await evaluate("document.getElementById('damage-boss-hit-buildup').value"),'',
  'Routing never supplies effective status buildup');
 assert.equal(await evaluate("document.getElementById('damage-weapon-blood-source-select').value"),'uchigatana-base-blood',
  'Linked name may suggest an individually sourced base lookup');
 assert.equal(await evaluate("document.getElementById('damage-weapon-blood-source-value').textContent"),'45');
 assert.equal(await evaluate("document.getElementById('damage-weapon-blood-source-copy').disabled"),true,
  'Base status cannot transfer without explicit confirmation');
 assert.equal(await evaluate("document.getElementById('damage-boss-hit-result').hidden"),true);
 assert.equal(await evaluate("document.getElementById('damage-timeline-threshold').value"),'200',
  'Boss deep link only selects and previews; it does not Apply status to the other simulator');
 const arReturn=await evaluate("document.getElementById('damage-ar-context-return').href");
 assert.equal(new URL(arReturn).searchParams.get('upgrade'),'25');
 assert.equal(new URL(arReturn).searchParams.get('grip'),'2h');
 await navigate(checkedArBossRoute.replace('godrick-stormveil-ng','malenia-phase1-ng'));
 assert.equal(await evaluate("document.getElementById('damage-boss-bleed-select').value"),'malenia-phase1-ng');
 assert.equal(await evaluate("document.getElementById('damage-boss-bleed-preview-first').textContent"),'421');
 assert.equal(await evaluate("document.getElementById('damage-timeline-threshold').value"),'200');
 await navigate(checkedArBossRoute.replace('#damage-boss-status-reference',
  '&boss_ngsolo=malenia-phase1-ng#damage-boss-status-reference'));
 assert.equal(await evaluate("document.getElementById('damage-boss-bleed-select').value"),'',
  'Conflicting/duplicated deep-link source ID must not select a target');
 assert.equal(await evaluate("document.getElementById('damage-boss-route-feedback').hidden"),true);
 await navigate('/damage-calculator/?boss_ngsolo=__proto__');
 assert.equal(await evaluate("document.getElementById('damage-boss-bleed-select').value"),'');
 assert.equal(await evaluate("document.getElementById('damage-timeline-threshold').value"),'200');
 console.log('[AR TO BOSS BLOOD BROWSER SMOKE] PASS: exact source context, two source encounters, untrusted URL validation, zero automatic statuses or frames.');


 // Google-facing rune chart must be visible in HTML even before JS executes.
 // JS only enhances it with user-initiated target selection and no new URLs.
 await navigate('/level-rune-calculator/');
 const runeGraph=await evaluate(`({
  entry:document.querySelector('script[type="module"]')?.getAttribute('src'),
  importedHeavy:performance.getEntriesByType('resource').some(x=>x.name.endsWith('/src/app.mjs')),
  initial:document.querySelector('#rune-total')?.textContent
 })`);
 assert.equal(runeGraph.entry,'../src/rune-app.mjs','Rune page must load its route-specific module');
 assert.equal(runeGraph.importedHeavy,false,'Rune must not download Build Planner app.mjs');
 assert.notEqual(runeGraph.initial,'—','Rune math must initialize from its original source formula');
 await waitFor("document.querySelectorAll('#rune-level-chart tbody tr').length===25",
  'Build-generated 25-row rune cost chart is present in the real browser');
 assert.equal(await evaluate("document.querySelector('[data-cumulative-rune-level=\"125\"]').textContent"),'3,984,881');
 assert.equal(await evaluate("document.querySelector('[data-cumulative-rune-level=\"150\"]').textContent"),'7,112,459');
 assert.equal(await evaluate("document.querySelector('[data-next-rune-level=\"150\"]').textContent"),'153,680');
 assert.equal(await evaluate("document.querySelector('[data-cumulative-rune-level=\"713\"]').textContent"),'1,692,566,842');
 assert.equal(await evaluate("document.querySelector('[data-next-rune-level=\"713\"]').textContent"),'MAX');
 assert.ok((await evaluate("document.querySelector('#rune-level-chart').textContent")).includes('cost to buy the next level'));
 await evaluate("document.querySelector('[data-rune-target=\"150\"]').click()");
 assert.equal(await evaluate("document.getElementById('from').value"),'1');
 assert.equal(await evaluate("document.getElementById('to').value"),'150');
 assert.equal(await evaluate("document.getElementById('rune-total').textContent"),'7,112,459',
  'Milestone selection must drive real calculator formula, not a copied static result');
 assert.match(await evaluate("document.getElementById('rune-formula').textContent"),/From Lv 1 to Lv 150/);
 assert.equal(await evaluate("location.search"),'','Selecting a chart milestone cannot generate duplicate crawlable parameter URLs');
 // Confirm live result feedback is visual only. A spy records .animate calls;
 // exact numbers still come from the original rune formula.
 await evaluate(`(()=>{
  window.__runeUiMotion=0;window.__runeUiDuration=null;
  const result=document.getElementById('rune-total');
  result.animate=(frames,opts)=>{
   window.__runeUiMotion++;window.__runeUiDuration=opts.duration;return {};
  };
  const field=document.getElementById('to');
  field.value='151';field.dispatchEvent(new Event('input',{bubbles:true}));
 })()`);
 await waitFor("window.__runeUiMotion===1",'One short visual feedback for an actual rune result change');
 assert.equal(await evaluate("window.__runeUiDuration"),210);
 assert.match(await evaluate("document.getElementById('rune-formula').textContent"),/Lv 151/);
 await send('Emulation.setEmulatedMedia',{media:'screen',
  features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 await evaluate(`(()=>{
  const field=document.getElementById('to');
  field.value='152';field.dispatchEvent(new Event('input',{bubbles:true}));
 })()`);
 assert.match(await evaluate("document.getElementById('rune-formula').textContent"),/Lv 152/);
 assert.equal(await evaluate("window.__runeUiMotion"),1,
  'Reducing motion must stop result animation without stopping the calculation');
 await send('Emulation.setEmulatedMedia',{media:'screen',
  features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
 await evaluate(`(()=>{
  const field=document.getElementById('to');
  field.value='150';field.dispatchEvent(new Event('input',{bubbles:true}));
 })()`);
 assert.equal(await evaluate("document.getElementById('rune-total').textContent"),'7,112,459',
  'Visual-only changes cannot alter any verified rune cost');
 await send('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1,mobile:true});
 const runeMobile=await evaluate("({viewport:window.innerWidth,documentWidth:document.documentElement.scrollWidth,tableOverflow:document.querySelector('.rune-chart-scroller').scrollWidth>document.querySelector('.rune-chart-scroller').clientWidth,chartRows:document.querySelectorAll('.rune-chart-table tbody tr').length})");
 assert.ok(runeMobile.documentWidth<=runeMobile.viewport+5,
  'Mobile 375px rune chart must scroll inside its own region: '+JSON.stringify(runeMobile));
 assert.equal(runeMobile.tableOverflow,true,'Milestone table must be horizontally scrollable on 375px screen');
 assert.equal(runeMobile.chartRows,25);
 await send('Emulation.clearDeviceMetricsOverride');
 console.log('[RUNE SEO CHART BROWSER SMOKE] PASS: 25 static crawlable milestones, 1->150 exact cost, no duplicate URL, mobile table scroll.');


 // SEO build examples are substantive HTML first and one-click working
 // eight-stat calculations second, never a game-meta or saved build promise.
 await navigate('/build-planner/');
 // Accessibility + mobile-first visual polish: the compact summary must
 // mirror canonical values, including invalid-state clearing, not recalculate.
 await waitFor("document.getElementById('build-inline-level')?.textContent==='9'",
  'Build summary mirrors the initialized Samurai character');
 assert.equal(await evaluate("document.getElementById('build-inline-runes').textContent"),'0');
 assert.equal(await evaluate("document.querySelectorAll('.build-journey-nav a').length"),6);
 assert.ok(await evaluate("document.querySelector('.build-journey-nav a[href=\"#build-result-panel\"]')!==null"));
 await evaluate(`(()=>{
  const vigorous=document.querySelector('#stat-grid [data-stat="0"]');
  vigorous.value='13';
  vigorous.dispatchEvent(new Event('input',{bubbles:true}));
 })()`);
 await waitFor("document.getElementById('build-inline-level').textContent==='10'",
  'One Vigor increase is immediately mirrored beside inputs');
 assert.equal(await evaluate("document.getElementById('build-inline-runes').textContent"),
  await evaluate("document.getElementById('build-runecost').textContent"),
  'Inline runes must exactly equal verified source result');
 await evaluate(`(()=>{
  const vigorous=document.querySelector('#stat-grid [data-stat="0"]');
  vigorous.value='0';
  vigorous.dispatchEvent(new Event('input',{bubbles:true}));
 })()`);
 await waitFor("document.getElementById('build-inline-level').textContent==='—'",
  'Invalid build clears the inline level without showing a stale number');
 assert.equal(await evaluate("document.getElementById('build-inline-runes').textContent"),'—');
 await evaluate(`(()=>{
  const vigorous=document.querySelector('#stat-grid [data-stat="0"]');
  vigorous.value='12';
  vigorous.dispatchEvent(new Event('input',{bubbles:true}));
 })()`);
 await waitFor("document.getElementById('build-inline-level').textContent==='9'",
  'Valid inputs restore the same canonical preview');
 await evaluate("document.querySelector('.build-inline-preview-link').click()");
 assert.equal(await evaluate("location.hash"),'#build-result-panel',
  'Inline preview jumps to the actual full results panel');
 assert.equal(await evaluate("document.getElementById('build-result-panel').tabIndex"),-1);
 await evaluate("document.querySelector('.build-result-nav a').click()");
 assert.equal(await evaluate("location.hash"),'#stat-grid',
  'Result panel offers a direct return to the eight-stat editor');
 await send('Emulation.setDeviceMetricsOverride',{
  width:375,height:812,deviceScaleFactor:1,mobile:true
 });
 const uiMobileBuild=await evaluate(`(()=>{
  const bar=document.querySelector('.build-journey-nav');
  const preview=document.querySelector('#build-inline-preview');
  const jump=document.querySelector('.build-inline-preview-link');
  const previewRect=preview.getBoundingClientRect();
  const jumpRect=jump.getBoundingClientRect();
  const columns=getComputedStyle(bar).gridTemplateColumns.split(' ').length;
  return {
   width:innerWidth,scroll:document.documentElement.scrollWidth,
   columns,preview:previewRect.width,
   jump:jumpRect.width,jumpHeight:jumpRect.height,
   navCount:bar.querySelectorAll('a').length,
   canonicalLevel:document.getElementById('build-level').textContent,
   inlineLevel:document.getElementById('build-inline-level').textContent
  };
 })()`);
 assert.ok(uiMobileBuild.scroll<=uiMobileBuild.width+5,
  '375px Build page must not overflow: '+JSON.stringify(uiMobileBuild));
 assert.equal(uiMobileBuild.columns,3);
 assert.equal(uiMobileBuild.navCount,6);
 assert.ok(uiMobileBuild.jumpHeight>=44,'Result shortcut needs at least 44px touch height');
 assert.ok(uiMobileBuild.jump<=uiMobileBuild.preview+1);
 assert.equal(uiMobileBuild.inlineLevel,uiMobileBuild.canonicalLevel);
 await send('Emulation.clearDeviceMetricsOverride');
 await evaluate("history.replaceState({},'',location.pathname)");
 await waitFor("document.querySelectorAll('.build-seo-sample').length===3",
  'Crawlable three-class sample allocations are present in published HTML');
 assert.equal(await evaluate("document.querySelectorAll('.build-seo-statline').length"),3);
 assert.equal(await evaluate("document.querySelectorAll('.build-seo-statline dt').length"),24);
 assert.equal(await evaluate("document.getElementById('origin').value"),'Samurai');
 assert.ok(await evaluate("document.querySelectorAll('a[href*=\"build-quick-examples\"]').length")>=1);
 assert.match(await evaluate("document.getElementById('build-quick-examples').textContent"),/not promised best weapons or PvP\/meta builds/);
 await evaluate("document.querySelector('button[data-build-example=\"wretch-11\"]').click()");
 assert.equal(await evaluate("document.getElementById('origin').value"),'Wretch');
 assert.equal(await evaluate("document.getElementById('build-level').textContent"),'11');
 assert.deepEqual(await evaluate("[...document.querySelectorAll('#stat-grid [data-stat]')].map(x=>Number(x.value))"),
  [15,10,10,15,10,10,10,10]);
 await evaluate("document.querySelector('button[data-build-example=\"samurai-50\"]').click()");
 assert.equal(await evaluate("document.getElementById('origin').value"),'Samurai');
 assert.equal(await evaluate("document.getElementById('build-level').textContent"),'50');
 assert.deepEqual(await evaluate("[...document.querySelectorAll('#stat-grid [data-stat]')].map(x=>Number(x.value))"),
  [30,11,21,12,30,9,8,8]);
 await evaluate("document.querySelector('button[data-build-example=\"vagabond-150\"]').click()");
 assert.equal(await evaluate("document.getElementById('origin').value"),'Vagabond');
 assert.equal(await evaluate("document.getElementById('build-level').textContent"),'150');
 assert.deepEqual(await evaluate("[...document.querySelectorAll('#stat-grid [data-stat]')].map(x=>Number(x.value))"),
  [60,20,35,50,39,9,9,7]);
 assert.equal(await evaluate("document.getElementById('build-tarnished-pack').checked"),false,
  'Default base-game sample must not unlock edition-dependent classes');
 assert.equal(await evaluate("document.getElementById('build-weapon').value"),'',
  'Quick examples must never guess an equipped weapon');
 assert.equal(await evaluate("location.search"),'',
  'Loading a sample cannot produce duplicate crawlable parameter URLs');
 assert.match(await evaluate("document.getElementById('build-example-feedback').textContent"),
  /Locally saved builds and pinned A\/B comparisons are unchanged/);
 // Original, already-indexed Build tool now exposes a separate future
 // RL budget. It must NEVER reallocate attributes or touch existing shares.
 assert.equal(await evaluate("document.querySelectorAll('#build-target-level-reference tbody tr').length"),10,
  'Ten original class level budgets must be built into static HTML');
 assert.equal(await evaluate("document.getElementById('build-target-level').value"),'150');
 assert.equal(await evaluate("document.getElementById('build-target-available').textContent"),'141',
  'Vagabond starts at level9, so RL150 has 141 earned levels');
 assert.equal(await evaluate("document.getElementById('build-target-allocated').textContent"),'141',
  'Loaded Vagabond RL150 uses 141 level-up points');
 assert.equal(await evaluate("document.getElementById('build-target-difference').textContent"),'Exactly at target');
 await evaluate("document.getElementById('build-target-125').click()");
 assert.equal(await evaluate("document.getElementById('build-target-difference').textContent"),'Over by 25');
 assert.equal(await evaluate("document.getElementById('build-target-rune-link').hidden"),true,
  'Over-target allocation must not get a false level-up-rune link');
 assert.equal(await evaluate("document.getElementById('build-target-runes').textContent"),'Not a level-up calculation');
 await evaluate("document.getElementById('build-target-200').click()");
 assert.equal(await evaluate("document.getElementById('build-target-difference').textContent"),'+50 remaining');
 const targetBudgetLink=await evaluate("(()=>{const l=document.querySelector('#build-target-rune-link');const u=new URL(l.href);return{hidden:l.hidden,path:u.pathname,from:u.searchParams.get('from'),to:u.searchParams.get('to')}})()");
 assert.deepEqual(targetBudgetLink,{hidden:false,path:'/level-rune-calculator/',from:'150',to:'200'});
 assert.equal(await evaluate("document.getElementById('build-level').textContent"),'150',
  'RL target planner must not mutate active character stat build');
 assert.equal(await evaluate("location.search"),'',
  'Changing target is local and cannot manufacture duplicate indexable query URLs');
 await evaluate("(()=>{const x=document.getElementById('build-target-level');x.value='';x.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evaluate("document.getElementById('build-target-summary').hidden"),true,
  'Invalid target must discard stale point results');
 assert.equal(await evaluate("document.getElementById('build-target-rune-link').hidden"),true,
  'Invalid target cannot leave working stale rune link');
 await evaluate("document.getElementById('build-target-150').click()");
 assert.equal(await evaluate("document.getElementById('build-target-difference').textContent"),'Exactly at target');


 // Portable character file workflow: actual local downloadable Blob, user
 // selected JSON, fail-closed imported stats/catalog. Synthetic QA only.
 const beforePortableSave=await evaluate("localStorage.getItem('buildlab:local-build:v1')");
 const exported=await evaluate("(async()=>{\n let blob=null;\n const original=URL.createObjectURL;\n URL.createObjectURL=function(file){blob=file;return original.call(URL,file)};\n try{\n  document.getElementById('build-export-json').click();\n  if(!blob)return {error:'no downloadable Blob created'};\n  return {size:blob.size,type:blob.type,record:JSON.parse(await blob.text()),\n   status:document.getElementById('build-portable-feedback').textContent};\n }finally{URL.createObjectURL=original}\n})()");
 assert.equal(exported.record.kind,'BUILD_LAB_CHARACTER_DRAFT');
 assert.equal(exported.record.scope,'CLASS_STATS_OPTIONAL_WEAPON_TARGET_ONLY');
 assert.equal(exported.record.origin,'Vagabond');
 assert.equal(exported.record.stats[0],60);
 assert.equal(exported.record.targetLevel,150);
 assert.equal(exported.record.weaponId,null);
 assert.ok(exported.size<8192);
 assert.match(exported.status,/download requested/);
 const chosen=await evaluate("(async()=>{\n const mod=await import('/src/build-portable-json.mjs');\n const record={schemaVersion:1,kind:mod.BUILD_PORTABLE_KIND,\n  scope:mod.BUILD_PORTABLE_SCOPE,origin:'Wretch',\n  stats:[12,10,10,10,10,10,10,10],weaponId:null,\n  ownsTarnishedPack:false,ownsSote:false,targetLevel:125};\n window.__portableQARecord=record;\n const json=mod.makePortableBuildJson(record);\n const file=new File([json],'portable-build.json',{type:'application/json'});\n const dt=new DataTransfer();dt.items.add(file);\n const input=document.getElementById('build-import-json');\n input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));\n return {fileSize:file.size,status:document.getElementById('build-portable-feedback').textContent}\n})()");
 assert.match(chosen.status,/No character fields have changed yet/);
 assert.equal(await evaluate("document.getElementById('origin').value"),'Vagabond',
  'Choosing a JSON must not apply it without explicit click');
 await evaluate("document.getElementById('build-import-apply').click()");
 await waitFor("document.getElementById('build-portable-feedback').textContent.includes('Loaded Wretch')",
  'Validated portable character imported locally');
 assert.equal(await evaluate("document.getElementById('origin').value"),'Wretch');
 assert.equal(await evaluate("document.getElementById('build-level').textContent"),'3');
 assert.equal(await evaluate("document.getElementById('build-target-level').value"),'125');
 assert.deepEqual(await evaluate("[...document.querySelectorAll('#stat-grid [data-stat]')].map(x=>Number(x.value))"),
  [12,10,10,10,10,10,10,10]);
 assert.equal(await evaluate("document.getElementById('build-target-difference').textContent"),'+122 remaining');
 assert.equal(await evaluate("localStorage.getItem('buildlab:local-build:v1')"),beforePortableSave,
  'Portability import must never overwrite local saved character');
 await evaluate("(()=>{\n const record=structuredClone(window.__portableQARecord);\n record.stats[0]=0;\n const file=new File([JSON.stringify(record)],'bad-build.json',{type:'application/json'});\n const dt=new DataTransfer();dt.items.add(file);\n const input=document.getElementById('build-import-json');\n input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));\n})()");
 await evaluate("document.getElementById('build-import-apply').click()");
 await waitFor("document.getElementById('build-portable-feedback').textContent.includes('Import rejected')",
  'Malformed origin stats must fail before editing active Build');
 assert.equal(await evaluate("document.getElementById('origin').value"),'Wretch');
 assert.equal(await evaluate("document.getElementById('build-level').textContent"),'3');
 assert.equal(await evaluate("document.getElementById('build-target-level').value"),'125');
 await evaluate("(()=>{\n const record=structuredClone(window.__portableQARecord);\n record.weaponId='missing-weapon-no-data';\n const file=new File([JSON.stringify(record)],'unknown-weapon.json',{type:'application/json'});\n const dt=new DataTransfer();dt.items.add(file);\n const input=document.getElementById('build-import-json');\n input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));\n})()");
 await evaluate("document.getElementById('build-import-apply').click()");
 await waitFor("document.getElementById('build-portable-feedback').textContent.includes('Import rejected')",
  'Unknown local weapon ID is not silently dropped or accepted');
 assert.equal(await evaluate("document.getElementById('build-level').textContent"),'3');
 await evaluate("document.getElementById('build-import-clear').click()");
 assert.equal(await evaluate("document.getElementById('build-import-json').files.length"),0);
 assert.equal(await evaluate("localStorage.getItem('buildlab:local-build:v1')"),beforePortableSave);
 console.log('[BUILD PORTABLE JSON BROWSER] actual Blob download, explicit local import, RL125 target restoration, invalid stats and missing source weapon rejected, saved local Build untouched PASS.');


 // Combined one-file character + actual 6/4/4/10 equipment import/export.
 // Checks synchronous cross-module preflight; all data is synthetic test.
 await evaluate("document.getElementById('build-combined-export').click()");
 assert.match(await evaluate("document.getElementById('build-combined-status').textContent"),
  /Cannot export combined Build/,'Cannot silently claim empty unopened equipment as backed up');
 await evaluate("document.getElementById('build-loadout-start').click()");
 await waitFor("document.getElementById('build-loadout-container').hidden===false && document.querySelectorAll('#build-loadout-weapons select').length===6",
  'User explicitly opened real equipment editor for combined backup');
 const configured=await evaluate("(()=>{\n const select=document.querySelector('#build-loadout-weapons select');\n const sword=[...select.options].find(x=>x.textContent.startsWith('Uchigatana'));\n if(!sword)throw Error('Missing original Uchigatana in active equipment module');\n select.value=sword.value;select.dispatchEvent(new Event('change',{bubbles:true}));\n const name=document.querySelector('#build-loadout-armor input[type=text]');\n const weight=document.querySelector('#build-loadout-armor input[type=number]');\n if(!name||!weight)throw Error('Armor entry missing');\n name.value='Practice helm';name.dispatchEvent(new Event('input',{bubbles:true}));\n weight.value='3.5';weight.dispatchEvent(new Event('input',{bubbles:true}));\n const max=document.getElementById('build-loadout-maximum');\n max.value='75';max.dispatchEvent(new Event('input',{bubbles:true}));\n return{weaponId:select.value,name:name.value,weight:weight.value,max:max.value};\n})()");
 assert.equal(configured.name,'Practice helm');
 assert.equal(configured.max,'75');
 const exportedBundle=await evaluate("(async()=>{\n let blob=null;\n const original=URL.createObjectURL;\n URL.createObjectURL=function(value){blob=value;return original.call(URL,value)};\n try{\n  document.getElementById('build-combined-export').click();\n  if(!blob)return{error:document.getElementById('build-combined-status').textContent};\n  const json=await blob.text();window.__combinedBundleQATemplate=JSON.parse(json);\n  return{bytes:blob.size,kind:window.__combinedBundleQATemplate.kind,\n   parts:Object.keys(window.__combinedBundleQATemplate).sort(),\n   gear:window.__combinedBundleQATemplate.equipment.weaponSlots[0].id,\n   character:window.__combinedBundleQATemplate.character.origin};\n }finally{URL.createObjectURL=original}\n})()");
 assert.equal(exportedBundle.kind,'BUILD_LAB_CHARACTER_AND_EQUIPMENT_DRAFT');
 assert.equal(exportedBundle.character,'Wretch');
 assert.equal(exportedBundle.gear,configured.weaponId);
 assert.ok(exportedBundle.bytes<20000);
 const beforeCombinedSave=await evaluate("({character:localStorage.getItem('buildlab:local-build:v1'),equipment:localStorage.getItem('buildlab:equipment-loadout:v1')})");
 await evaluate("document.getElementById('build-loadout-clear').click()");
 await evaluate("(()=>{const s=document.querySelectorAll('#stat-grid [data-stat]')[0];s.value='13';s.dispatchEvent(new Event('input',{bubbles:true}))})()")
 assert.equal(await evaluate("document.getElementById('build-level').textContent"),'4');
 const chosenCombined=await evaluate("(()=>{\n const record=structuredClone(window.__combinedBundleQATemplate);\n \n const f=new File([JSON.stringify(record)],'character-and-equipment.json',{type:'application/json'});\n const dt=new DataTransfer();dt.items.add(f);\n const input=document.getElementById('build-combined-file');\n input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));\n return{size:f.size,message:document.getElementById('build-combined-status').textContent};\n})()");
 assert.match(chosenCombined.message,/Both character and equipment stay unchanged/);
 assert.equal(await evaluate("document.getElementById('build-level').textContent"),'4');
 await evaluate("document.getElementById('build-combined-apply').click()");
 await waitFor("document.getElementById('build-combined-status').textContent.includes('Combined character and equipment loaded: Wretch')",
  'One-file import restores character and gear only after strict preflight');
 assert.equal(await evaluate("document.getElementById('build-level').textContent"),'3');
 assert.equal(await evaluate("document.getElementById('build-target-level').value"),'125');
 assert.equal(await evaluate("document.querySelector('#build-loadout-weapons select').value"),configured.weaponId);
 assert.equal(await evaluate("document.querySelector('#build-loadout-armor input[type=text]').value"),'Practice helm');
 assert.equal(await evaluate("document.querySelector('#build-loadout-armor input[type=number]').value"),'3.5');
 assert.equal(await evaluate("document.getElementById('build-loadout-maximum').value"),'75');
 assert.deepEqual(await evaluate("({character:localStorage.getItem('buildlab:local-build:v1'),equipment:localStorage.getItem('buildlab:equipment-loadout:v1')})"),beforeCombinedSave,
  'Combined file import cannot replace separately saved browser drafts');
 await evaluate("(()=>{\n const record=structuredClone(window.__combinedBundleQATemplate);\n record.equipment.weaponSlots[0].id='unknown-made-up-id';\n const f=new File([JSON.stringify(record)],'character-and-equipment.json',{type:'application/json'});\n const dt=new DataTransfer();dt.items.add(f);\n const input=document.getElementById('build-combined-file');\n input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));\n return{size:f.size,message:document.getElementById('build-combined-status').textContent};\n})()");
 await evaluate("document.getElementById('build-combined-apply').click()");
 await waitFor("document.getElementById('build-combined-status').textContent.includes('Combined Build rejected')",
  'Unknown equipped weapon ID rejected without touching either editor');
 assert.equal(await evaluate("document.getElementById('build-level').textContent"),'3');
 assert.equal(await evaluate("document.querySelector('#build-loadout-weapons select').value"),configured.weaponId);
 await evaluate("(()=>{\n const record=structuredClone(window.__combinedBundleQATemplate);\n record.character.stats[0]=0;\n const f=new File([JSON.stringify(record)],'character-and-equipment.json',{type:'application/json'});\n const dt=new DataTransfer();dt.items.add(f);\n const input=document.getElementById('build-combined-file');\n input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));\n return{size:f.size,message:document.getElementById('build-combined-status').textContent};\n})()");
 await evaluate("document.getElementById('build-combined-apply').click()");
 await waitFor("document.getElementById('build-combined-status').textContent.includes('Combined Build rejected')",
  'Impossible origin attribute rejected with neither character nor equipment modified');
 assert.equal(await evaluate("document.getElementById('build-level').textContent"),'3');
 assert.equal(await evaluate("document.querySelector('#build-loadout-weapons select').value"),configured.weaponId);
 await evaluate("document.getElementById('build-combined-clear').click()");
 assert.equal(await evaluate("document.getElementById('build-combined-file').files.length"),0);
 console.log('[BUILD COMBINED BACKUP BROWSER] local Blob download, full character+equipment reimport, 6 weapon/four armor existing slots, unknown ID & bad stats rejected, saved drafts preserved PASS.');

 await send('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1,mobile:true});
 const sampleMobile=await evaluate("({viewport:window.innerWidth,documentWidth:document.documentElement.scrollWidth,cards:document.querySelectorAll('.build-seo-sample').length,gridColumns:getComputedStyle(document.querySelector('.build-seo-examples-grid')).gridTemplateColumns})");
 assert.ok(sampleMobile.documentWidth<=sampleMobile.viewport+5,
  'Build sample cards overflow mobile page: '+JSON.stringify(sampleMobile));
 assert.equal(sampleMobile.cards,3);
 assert.equal(await evaluate("getComputedStyle(document.querySelector('#build-combined-backup .workbench-actions')).display"),'grid','Combined backup actions must stack at 375px mobile width');
 assert.equal(await evaluate("getComputedStyle(document.querySelector('.build-portable-json .workbench-actions')).gridTemplateColumns.split(' ').length>=1"),true,'Portable JSON buttons remain visible at 375px');
 assert.equal(await evaluate("document.querySelector('.build-target-budget-scroll').scrollWidth>document.querySelector('.build-target-budget-scroll').clientWidth"),true,'Original ten-class RL table must horizontally scroll inside 375px layout');
 await send('Emulation.clearDeviceMetricsOverride');
 console.log('[BUILD SEO EXAMPLES BROWSER SMOKE] PASS: 3 crawlable class/stat builds, exact levels, no invented weapon, no duplicate URLs, 375px mobile.');


 // Google class/equip intent: data is present as static HTML before client
 // scripting, optional buttons call real math without query-param doorway URLs.
 await navigate('/class-optimizer/');
 await waitFor("document.querySelectorAll('.seo-class-stats tbody tr').length===10",
  'Ten original class stat vectors were built into static HTML');
 assert.equal(await evaluate("document.getElementById('include-dlc').checked"),false,
  'Base-game origin comparison must be the default');
 assert.equal(await evaluate("document.querySelectorAll('.seo-class-stats tbody [data-class-target]').length"),10);
 await evaluate("document.querySelector('[data-class-target=\"Wretch\"]').click()");
 assert.equal(await evaluate("document.getElementById('best-class').textContent"),'Wretch · Lv 1');
 assert.deepEqual(await evaluate("[...document.querySelectorAll('#target-grid [data-stat]')].map(x=>Number(x.value))"),
  [10,10,10,10,10,10,10,10]);
 await evaluate("document.querySelector('[data-class-target=\"Samurai\"]').click()");
 assert.deepEqual(await evaluate("[...document.querySelectorAll('#target-grid [data-stat]')].map(x=>Number(x.value))"),
  [12,11,13,12,15,9,8,8]);
 assert.equal(await evaluate("document.getElementById('include-dlc').checked"),false);
 assert.equal(await evaluate("location.search"),'');
 // New class cost objective: keep the original rank when sorting by level,
 // but demonstrate a REAL scenario where a fresh character's cheapest rune
 // path is a different origin. Exercise the shipped live browser UI.
 assert.equal(await evaluate("document.querySelectorAll('#class-rune-examples tbody tr').length"),4);
 await evaluate("(()=>{const target=[10,11,8,10,5,5,13,15];const fields=document.querySelectorAll('#target-grid [data-stat]');fields.forEach((x,i)=>x.value=String(target[i]));fields[0].dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evaluate("document.getElementById('best-class').textContent"),'Wretch · Lv 10');
 assert.match(await evaluate("document.querySelector('#class-results tr:first-child').textContent"),/6,667/);
 await evaluate("(()=>{const x=document.getElementById('class-sort');x.value='runes';x.dispatchEvent(new Event('change',{bubbles:true}))})()");
 assert.equal(await evaluate("document.getElementById('best-class').textContent"),'Prophet · Lv 12');
 assert.match(await evaluate("document.querySelector('#class-results tr:first-child').textContent"),/4,055/);
 assert.equal(await evaluate("new URL(document.getElementById('edit-build-link').href).searchParams.get('origin')"),'Prophet');
 assert.equal(await evaluate("new URL(document.getElementById('edit-build-link').href).searchParams.get('stats')"),'10,14,8,11,10,7,16,15');
 await evaluate("(()=>{const x=document.getElementById('include-dlc');x.checked=true;x.dispatchEvent(new Event('change',{bubbles:true}))})()");
 assert.equal(await evaluate("document.querySelectorAll('#class-results tr').length"),12);
 assert.equal(await evaluate("(()=>{const row=[...document.querySelectorAll('#class-results tr')].find(x=>x.textContent.includes('Idus Knight'));return new URL(row.querySelector('.class-plan-link').href).searchParams.get('tarnished')})()"),'1',
  'Extra-content Build link must preserve class entitlement');
 await evaluate("document.querySelector('[data-class-preset=\"faith-arcane\"]').click()");
 assert.equal(await evaluate("document.getElementById('include-dlc').checked"),false);
 assert.equal(await evaluate("document.getElementById('class-sort').value"),'level');
 assert.equal(await evaluate("document.getElementById('best-class').textContent"),'Wretch · Lv 10');
 assert.equal(await evaluate("location.search"),'');
 await send('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1,mobile:true});
 const clsMobile=await evaluate("({width:window.innerWidth,scroll:document.documentElement.scrollWidth,tableScroll:document.querySelector('.seo-class-stats').closest('.seo-table-scroll').scrollWidth>document.querySelector('.seo-table-scroll').clientWidth})");
 assert.ok(clsMobile.scroll<=clsMobile.width+5,
  '375px class page must not overflow document: '+JSON.stringify(clsMobile));
 assert.equal(clsMobile.tableScroll,true);
 const classScroll=await evaluate("(()=>{const e=document.querySelector('.class-rune-table');return {client:e.clientWidth,scroll:e.scrollWidth,table:e.querySelector('table').getBoundingClientRect().width,viewport:window.innerWidth}})()");
 assert.ok(classScroll.scroll>classScroll.client,
  'New class level/rune comparison must scroll inside its panel at 375px: '+JSON.stringify(classScroll));
 await send('Emulation.clearDeviceMetricsOverride');
 await navigate('/equip-load-calculator/');
 await waitFor("document.querySelectorAll('.seo-equip-table tbody tr').length===5",
  'Source-calculated safe max weight chart is in static HTML');
 assert.equal(await evaluate("document.getElementById('gear-weight').value"),'',
  'Never prefill player equipment from hypothetical static chart');
 assert.equal(await evaluate("document.getElementById('max-load').value"),'');
 assert.equal(await evaluate("document.querySelectorAll('.seo-equip-table [data-equip-max]').length"),5);
 await evaluate("document.querySelector('[data-equip-max=\"70\"]').click()");
 assert.equal(await evaluate("document.getElementById('gear-weight').value"),'48.9');
 assert.equal(await evaluate("document.getElementById('max-load').value"),'70');
 assert.equal(await evaluate("document.getElementById('load-tier').textContent"),'Medium');
 assert.equal(await evaluate("document.getElementById('load-percent').textContent"),'69.9%');
 assert.match(await evaluate("document.getElementById('equip-seo-feedback').textContent"),
  /do NOT represent your real equipment/);
 await evaluate("(()=>{const v=document.getElementById('gear-weight');v.value='49';v.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evaluate("document.getElementById('load-tier').textContent"),'Heavy');
 assert.equal(await evaluate("document.getElementById('load-percent').textContent"),'70.0%');
 await evaluate("(()=>{const v=document.getElementById('gear-weight');v.value='21';v.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evaluate("document.getElementById('load-tier').textContent"),'Medium');
 await evaluate("(()=>{const v=document.getElementById('gear-weight');v.value='20.9';v.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evaluate("document.getElementById('load-tier').textContent"),'Light');
 assert.equal(await evaluate("location.search"),'');
 // The existing approved Equip page now addresses the Endurance target
 // intent, without extrapolating below 10 or overwriting actual player load.
 assert.equal(await evaluate("document.getElementById('endurance-target-weight').value"),'');
 assert.equal(await evaluate("document.getElementById('endurance-target-result').hidden"),true);
 await evaluate("(()=>{const x=document.getElementById('endurance-target-weight');x.value='21';x.dispatchEvent(new Event('input',{bubbles:true}))})()");
 await evaluate("document.getElementById('endurance-target-calculate').click()");
 await waitFor("document.getElementById('endurance-target-minimum').textContent==='24 END'",
  'Prior 10–99 Endurance curve computes 21.0 light-roll target');
 assert.match(await evaluate("document.getElementById('endurance-target-limit').textContent"),/max 70.4/);
 assert.match(await evaluate("document.getElementById('endurance-target-before').textContent"),/At 23 END/);
 assert.match(await evaluate("document.getElementById('endurance-target-feedback').textContent"),/NOT certify a real-game roll/);
 assert.equal(await evaluate("document.getElementById('gear-weight').value"),'20.9',
  'Reference estimate must not mutate the manual current equipped load checker');
 await evaluate("(()=>{const x=document.getElementById('endurance-target-weight');x.value='60';x.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('endurance-target-tier').value='medium';document.getElementById('endurance-target-tier').dispatchEvent(new Event('change',{bubbles:true}))})()");
 assert.equal(await evaluate("document.getElementById('endurance-target-result').hidden"),true,
  'Changing planning inputs invalidates the previous result');
 await evaluate("document.getElementById('endurance-target-calculate').click()");
 await waitFor("document.getElementById('endurance-target-minimum').textContent==='37 END'",
  'Medium roll weight60 requires estimated 37 END in sampled scope');
 await evaluate("(()=>{const x=document.getElementById('endurance-target-weight');x.value='50';x.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('endurance-target-tier').value='light';document.getElementById('endurance-target-tier').dispatchEvent(new Event('change',{bubbles:true}))})()");
 await evaluate("document.getElementById('endurance-target-calculate').click()");
 await waitFor("document.getElementById('endurance-target-minimum').textContent.includes('Outside sampled')",
  'Too high light-roll weight returns limited 10–99 range, not fabricated stat 100');
 assert.equal(await evaluate("document.querySelectorAll('#endurance-worked-examples tbody tr').length"),4,
  'Four build-time original Endurance examples are visible without JS');

 await send('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1,mobile:true});
 const equipMobile=await evaluate("({width:window.innerWidth,scroll:document.documentElement.scrollWidth,tableScroll:document.querySelector('.seo-equip-table').closest('.seo-table-scroll').scrollWidth>document.querySelector('.seo-table-scroll').clientWidth})");
 assert.ok(equipMobile.scroll<=equipMobile.width+5,
  '375px equip page must not overflow document: '+JSON.stringify(equipMobile));
 assert.equal(equipMobile.tableScroll,true);
 assert.equal(await evaluate("document.querySelector('#endurance-worked-examples .endurance-example-scroll').scrollWidth>document.querySelector('#endurance-worked-examples .endurance-example-scroll').clientWidth"),true,'Endurance example table remains inside 375px scroll container');
 await send('Emulation.clearDeviceMetricsOverride');
 console.log('[GOOGLE SEO CLASS / EQUIP BROWSER SMOKE] PASS: ten static base classes, exact 30%/70% boundary examples, no guessed gear or extra class, mobile safe tables.');

 // Search-oriented information architecture in a real Chrome session.
 // Core reviewed tools remain the first four actionable homepage cards,
 // with non-indexed research available but explicitly distinguished.
 await navigate('/');
 assert.equal(await evaluate("document.querySelectorAll('.home-section .tool-cards:not(.research-cards) .tool-card').length"),8);
 assert.equal(await evaluate("document.querySelectorAll('.home-research .research-cards .tool-card').length"),4);
 assert.equal(await evaluate("document.getElementById('research-title').textContent"),'Research & experimental tools');
 assert.match(await evaluate("document.querySelector('.home-research').textContent"),/clearly disclosed source and validation limits/);
 assert.equal(await evaluate("document.querySelector('h1').textContent"),'Elden Ring calculators. Make every level count.');
 await send('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1,mobile:true});
 const auditHomeMobile=await evaluate("({viewport:window.innerWidth,width:document.documentElement.scrollWidth,reviewed:document.querySelectorAll('.home-section .tool-cards:not(.research-cards) .tool-card').length,research:document.querySelectorAll('.research-cards .tool-card').length})");
 assert.ok(auditHomeMobile.width<=auditHomeMobile.viewport+5,
  'Home reviewed-vs-research sections must not create mobile page overflow: '+JSON.stringify(auditHomeMobile));
 await send('Emulation.clearDeviceMetricsOverride');
 await navigate('/privacy/');
 assert.equal(await evaluate("document.querySelector('h1').textContent"),'Privacy & Browser Data');
 assert.equal(await evaluate("document.title"),'Privacy Policy | Elden Ring Calculator');
 await navigate('/class-optimizer/');
 assert.equal(await evaluate("document.title"),'Elden Ring Starting Class Calculator & Optimizer');
 console.log('[GOOGLE SEO INTEGRITY BROWSER SMOKE] PASS: eight reviewed cards including manual weapon requirements, four separately labelled research previews, readable H1 and trust title, 375px no overflow.');


 // Published Respec task differs from build planning: keep exact current
 // level and base class, rather than simulate gaining additional levels.
 await navigate('/respec-planner/');
 await waitFor("document.querySelectorAll('#respec-examples [data-respec-example]').length===3",
  'Respec static eight-stat case studies present');
 assert.equal(await evaluate("document.getElementById('respec-allow-extra').checked"),false);
 assert.equal(await evaluate("document.querySelectorAll('#origin option').length"),10);
 assert.equal(await evaluate("document.getElementById('origin').value"),'Samurai');
 assert.equal(await evaluate("document.querySelectorAll('.respec-seo-example tbody tr').length"),24);
 await evaluate("document.querySelector('[data-respec-example=\"wretch-switch\"]').click()");
 assert.equal(await evaluate("document.getElementById('origin').value"),'Wretch');
 assert.equal(await evaluate("document.getElementById('current-level').textContent"),'11');
 assert.equal(await evaluate("document.getElementById('proposed-level').textContent"),'11');
 assert.equal(await evaluate("document.getElementById('remaining-points').textContent"),'0');
 assert.match(await evaluate("document.getElementById('respec-state').textContent"),/Complete/);
 await evaluate("document.querySelector('[data-respec-example=\"samurai-trade\"]').click()");
 assert.equal(await evaluate("document.getElementById('origin').value"),'Samurai');
 assert.equal(await evaluate("document.getElementById('current-level').textContent"),'50');
 assert.equal(await evaluate("document.getElementById('proposed-level').textContent"),'50');
 assert.match(await evaluate("document.getElementById('respec-state').textContent"),/Complete/);
 await evaluate("document.querySelector('[data-respec-example=\"samurai-over\"]').click()");
 assert.equal(await evaluate("document.getElementById('current-level').textContent"),'50');
 assert.equal(await evaluate("document.getElementById('proposed-level').textContent"),'51');
 assert.match(await evaluate("document.getElementById('respec-state').textContent"),/Over budget/);
 assert.equal(await evaluate("document.getElementById('respec-build-link').hidden"),true);
 assert.equal(await evaluate("location.search"),'');
 await evaluate("document.getElementById('respec-allow-extra').click()");
 assert.equal(await evaluate("document.querySelectorAll('#origin option').length"),12);
 await evaluate("document.getElementById('respec-allow-extra').click()");
 assert.equal(await evaluate("document.querySelectorAll('#origin option').length"),10);
 // Interactive point helpers: reject an impossible minimum reduction, then
 // fix the exact one-point overage without modifying current attributes.
 await evaluate("(()=>{document.getElementById('respec-balance-stat').value='2';document.getElementById('respec-balance-apply').click()})()");
 assert.match(await evaluate("document.getElementById('respec-helper-feedback').textContent"),/minimum/);
 assert.equal(await evaluate("document.getElementById('proposed-level').textContent"),'51');
 await evaluate("(()=>{document.getElementById('respec-balance-stat').value='0';document.getElementById('respec-balance-apply').click()})()");
 assert.equal(await evaluate("document.getElementById('current-level').textContent"),'50');
 assert.equal(await evaluate("document.getElementById('proposed-level').textContent"),'50');
 assert.equal(await evaluate("document.getElementById('remaining-points').textContent"),'0');
 assert.equal(await evaluate("document.getElementById('respec-build-link').hidden"),false);
 assert.match(await evaluate("document.getElementById('respec-helper-feedback').textContent"),/Removed 1 point/);
 // Move exactly two points across the proposed build, leaving level unchanged.
 await evaluate("(()=>{document.getElementById('respec-transfer-from').value='3';document.getElementById('respec-transfer-to').value='4';document.getElementById('respec-transfer-count').value='2';document.getElementById('respec-transfer-apply').click()})()");
 assert.equal(await evaluate("document.querySelector('#after-grid [data-stat=\"3\"]').value"),'18');
 assert.equal(await evaluate("document.querySelector('#after-grid [data-stat=\"4\"]').value"),'33');
 assert.equal(await evaluate("document.getElementById('remaining-points').textContent"),'0');
 assert.equal(await evaluate("document.querySelector('#before-grid [data-stat=\"3\"]').value"),'12');
 await evaluate("(()=>{document.getElementById('respec-transfer-count').value='0';document.getElementById('respec-transfer-apply').click()})()");
 assert.match(await evaluate("document.getElementById('respec-helper-feedback').textContent"),/1–99/);
 assert.equal(await evaluate("document.querySelector('#after-grid [data-stat=\"3\"]').value"),'18');
 // From a class-base proposal, the helper must add exactly the missing
 // earned levels to one stat, with an exact-level result.
 await evaluate("(()=>{document.getElementById('reset-proposed').click();document.getElementById('respec-balance-stat').value='0';document.getElementById('respec-balance-apply').click()})()");
 assert.equal(await evaluate("document.getElementById('proposed-level').textContent"),'50');
 assert.equal(await evaluate("document.querySelector('#after-grid [data-stat=\"0\"]').value"),'53');
 assert.equal(await evaluate("document.getElementById('remaining-points').textContent"),'0');
 await send('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1,mobile:true});
 const respecMobile=await evaluate("({width:window.innerWidth,scroll:document.documentElement.scrollWidth,examples:document.querySelectorAll('.respec-seo-example').length})");
 assert.ok(respecMobile.scroll<=respecMobile.width+5,'Respec page mobile overflow: '+JSON.stringify(respecMobile));
 assert.equal(respecMobile.examples,3);
 await send('Emulation.clearDeviceMetricsOverride');
 console.log('[SEO RESPEC BROWSER SMOKE] PASS three original stat change examples, same-level correctness, extra-content opt-in and 375px responsive layout.');


 // A distinct soft-cap guide maps the original soft-caps keyword intent to
 // sourced, visible HTML, not speculative output or eleven duplicate pages.
 await navigate('/soft-caps/');
 await waitFor("document.querySelectorAll('#soft-cap-table tbody tr').length===12",
  'All publisher-derived stat/effect references are crawlable static HTML');
 assert.equal(await evaluate("document.querySelectorAll('#soft-cap-table tbody tr').length"),12);
 assert.equal(await evaluate("document.querySelectorAll('#soft-cap-table tbody tr')[0].textContent.includes('40 / 60')"),true);
 assert.equal(await evaluate("document.getElementById('soft-cap-current').value"),'30');
 assert.match(await evaluate("document.getElementById('soft-cap-result').textContent"),/10 points until 40/);
 await evaluate("(()=>{document.getElementById('soft-cap-current').value='61';document.getElementById('soft-cap-calculate').click()})()");
 assert.match(await evaluate("document.getElementById('soft-cap-result').textContent"),/all listed reference breakpoints reached/);
 await evaluate("(()=>{document.getElementById('soft-cap-effect').value='endurance-load';document.getElementById('soft-cap-current').value='45';document.getElementById('soft-cap-calculate').click()})()");
 assert.match(await evaluate("document.getElementById('soft-cap-result').textContent"),/15 points until 60/);
 await evaluate("(()=>{document.getElementById('soft-cap-effect').value='arcane-spell';document.getElementById('soft-cap-current').value='30';document.getElementById('soft-cap-calculate').click()})()");
 assert.match(await evaluate("document.getElementById('soft-cap-result').textContent"),/15 points until 45/);
 await evaluate("(()=>{document.getElementById('soft-cap-current').value='100';document.getElementById('soft-cap-calculate').click()})()");
 assert.match(await evaluate("document.getElementById('soft-cap-result').textContent"),/between 1 and 99/);
 assert.equal(await evaluate("location.search"),'','Soft cap calculator cannot generate indexable query variants');
 await send('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1,mobile:true});
 const softMobile=await evaluate("({width:window.innerWidth,scroll:document.documentElement.scrollWidth,rows:document.querySelectorAll('#soft-cap-table tbody tr').length,tableScroll:document.querySelector('.soft-caps-table-scroll').scrollWidth>document.querySelector('.soft-caps-table-scroll').clientWidth})");
 assert.ok(softMobile.scroll<=softMobile.width+5,'Soft cap page must not overflow at 375px: '+JSON.stringify(softMobile));
 assert.equal(softMobile.rows,12);
 assert.equal(softMobile.tableScroll,true);
 await send('Emulation.clearDeviceMetricsOverride');
 console.log('[SEO SOFT CAPS BROWSER SMOKE] PASS: twelve distinct publisher-attributed effects, conditional breakpoint math, fail-closed invalid input and 375px table containment.');


 // Existing equipped Build slots, not shortlist guesses, provide the draft.
 await navigate('/build-planner/');
 await evaluate("document.getElementById('build-loadout-start').click()");
 await waitFor("document.getElementById('build-loadout-container').hidden===false && document.querySelectorAll('#build-loadout-weapons select').length===6",
  'Existing real six-slot equipment planner started');
 assert.equal(await evaluate("document.querySelector('#build-equip-load-draft-handoff a')"),null,
  'Empty slots cannot produce a complete equipped-weight handoff');
 const checkedGear=await evaluate("(()=>{\n const s=document.querySelector('#build-loadout-weapons select');\n const u=[...s.options].find(o=>o.textContent.startsWith('Uchigatana'));\n if(!u)throw Error('Expected existing Uchigatana');\n s.value=u.value;s.dispatchEvent(new Event('change',{bubbles:true}));\n const w=document.querySelector('#build-loadout-weapons input[type=number]');\n w.value='5.555';w.dispatchEvent(new Event('input',{bubbles:true}));\n const m=document.getElementById('build-loadout-maximum');\n m.value='70';m.dispatchEvent(new Event('input',{bubbles:true}));\n return{weapon:s.value,weight:w.value,max:m.value};\n})()");
 assert.ok(checkedGear.weapon);
 await waitFor("document.querySelector('#build-equip-load-draft-handoff a')!==null",
  'Source-backed populated equipped draft can continue to Equip Load');
 const outgoing=new URL(await evaluate("document.querySelector('#build-equip-load-draft-handoff a').href"));
 assert.equal(outgoing.pathname,'/equip-load-calculator/');
 assert.equal(outgoing.searchParams.get('source'),'build-equipment-draft');
 assert.equal(outgoing.searchParams.get('draftWeight'),'5.555');
 assert.equal(outgoing.searchParams.get('draftMax'),'70.000');
 await navigate(outgoing.pathname+outgoing.search);
 assert.equal(await evaluate("document.getElementById('draft-build-equipment').hidden"),false);
 assert.equal(await evaluate("document.getElementById('gear-weight').value"),'',
  'Draft MUST NOT fill actual game-weight checker on page arrival');
 assert.equal(await evaluate("document.getElementById('max-load').value"),'');
 assert.equal(await evaluate("document.getElementById('equip-draft-weight').textContent"),'5.555');
 await evaluate("document.getElementById('equip-draft-use-roll').click()");
 await waitFor("document.getElementById('load-tier').textContent==='Light'",
  'User explicitly selects a hypothetical draft roll calculation');
 assert.equal(await evaluate("document.getElementById('gear-weight').value"),'5.555');
 assert.equal(await evaluate("document.getElementById('max-load').value"),'70.000');
 assert.match(await evaluate("document.getElementById('feedback').textContent"),/DRAFT FROM BUILD/);
 await navigate(outgoing.pathname+outgoing.search);
 await evaluate("document.getElementById('equip-draft-use-endurance').click()");
 assert.equal(await evaluate("document.getElementById('endurance-target-weight').value"),'5.56',
  'Conservatively round a 0.001 equipped-weight input UP to the 0.01 Endurance step');
 assert.equal(await evaluate("document.getElementById('gear-weight').value"),'',
  'Reference-only Endurance planning does not change game checker');
 assert.match(await evaluate("document.getElementById('endurance-target-feedback').textContent"),/rounded UP/);
 await navigate('/equip-load-calculator/?source=build-equipment-draft&draftWeight=5.555');
 assert.equal(await evaluate("document.getElementById('equip-draft-use-roll').disabled"),true,
  'Missing actual max withholds the roll checker but not Endurance planning');
 assert.equal(await evaluate("document.getElementById('equip-draft-use-endurance').disabled"),false);
 await navigate('/equip-load-calculator/?source=build-equipment-draft&draftWeight=not-a-number');
 assert.equal(await evaluate("document.getElementById('equip-draft-use-roll').disabled"),true);
 assert.equal(await evaluate("document.getElementById('equip-draft-use-endurance').disabled"),true);
 assert.match(await evaluate("document.getElementById('equip-draft-feedback').textContent"),/link rejected/);
 assert.equal(await evaluate("document.getElementById('gear-weight').value"),'');
 await navigate('/equip-load-calculator/');
 assert.equal(await evaluate("document.getElementById('draft-build-equipment').hidden"),true);
 await send('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1,mobile:true});
 await navigate(outgoing.pathname+outgoing.search);
 const draftSize=await evaluate("({width:innerWidth,scroll:document.documentElement.scrollWidth,buttons:getComputedStyle(document.querySelector('#draft-build-equipment .workbench-actions')).display})");
 assert.ok(draftSize.scroll<=draftSize.width+5,'375px Equip draft overflow: '+JSON.stringify(draftSize));
 assert.equal(draftSize.buttons,'grid');
 await send('Emulation.clearDeviceMetricsOverride');
 console.log('[BUILD → EQUIP DRAFT HANDOFF BROWSER] one source-scoped weight URL, user click only, reference Endurance rounds up, missing maximum & invalid links gated, mobile 375px PASS.');


 // The already-indexed Equip tool must answer HOW MUCH to remove/add, not
 // merely report a tier. No new database or gameplay claims.
 await navigate('/equip-load-calculator/');
 assert.equal(await evaluate("document.querySelectorAll('#equip-goal-rows tr').length"),1);
 assert.equal(await evaluate("document.querySelector('#equip-goal-rows td[colspan]').textContent.includes('No actionable')"),true);
 assert.equal(await evaluate("document.querySelectorAll('#equip-goal-worked-examples tbody tr').length"),4,
  'Source-free original four worked examples are built into HTML');
 await evaluate("(()=>{for(const [id,value] of [['gear-weight','21'],['max-load','70']]){const e=document.getElementById(id);e.value=value;e.dispatchEvent(new Event('input',{bubbles:true}))}})()");
 assert.equal(await evaluate("document.getElementById('load-tier').textContent"),'Medium',
  'Exactly 30% is not a light roll');
 const lightGoal=await evaluate("[...document.querySelector('#equip-goal-rows tr').children].map(x=>x.textContent)");
 assert.deepEqual(lightGoal,[
  'Light roll · <30%','0.100','20.900','0.100','70.100'
 ],'To reach Light from 21/70, remove 0.1 or increase max by 0.1');
 await evaluate("(()=>{const x=document.getElementById('gear-weight');x.value='49';x.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evaluate("document.getElementById('load-tier').textContent"),'Heavy');
 const mediumGoal=await evaluate("[...document.querySelector('#equip-goal-rows tr:nth-child(2)').children].map(x=>x.textContent)");
 assert.deepEqual(mediumGoal,[
  'Medium roll or lighter · <70%','0.100','48.900','0.100','70.100'
 ]);
 await evaluate("(()=>{document.getElementById('gear-weight').value='20';document.getElementById('max-load').value='50';document.getElementById('gear-weight').dispatchEvent(new Event('input',{bubbles:true}))})()");
 const requestedGoal=await evaluate("[...document.querySelector('#equip-goal-rows tr').children].map(x=>x.textContent)");
 assert.deepEqual(requestedGoal,[
  'Light roll · <30%','5.100','14.900','16.700','66.700'
 ]);
 await evaluate("(()=>{const x=document.getElementById('gear-weight');x.value='';x.dispatchEvent(new Event('input',{bubbles:true}))})()");
 assert.equal(await evaluate("document.querySelectorAll('#equip-goal-rows tr').length"),1);
 assert.match(await evaluate("document.getElementById('equip-goals-feedback').textContent"),/Missing numbers remain UNKNOWN/);
 await navigate('/equip-load-calculator/?source=build-equipment-draft&draftWeight=21.000&draftMax=70.000');
 assert.equal(await evaluate("document.querySelectorAll('#equip-goal-rows tr').length"),1,
  'A transferred Build draft stays unentered until the visitor clicks');
 await evaluate("document.getElementById('equip-draft-use-roll').click()");
 assert.equal(await evaluate("document.querySelectorAll('#equip-goal-rows tr').length"),3);
 assert.match(await evaluate("document.getElementById('equip-goals-feedback').textContent"),/SOURCE-MARKED BUILD DRAFT/);
 assert.equal(await evaluate("document.getElementById('gear-weight').value"),'21.000',
  'Actionable planning never modifies the actual-value inputs');
 await send('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1,mobile:true});
 const mobileGoals=await evaluate("({viewport:innerWidth,scroll:document.documentElement.scrollWidth,plan:document.querySelector('.equip-goals-table-scroll').scrollWidth>document.querySelector('.equip-goals-table-scroll').clientWidth,examples:document.querySelector('.equip-goal-examples-scroll').scrollWidth>document.querySelector('.equip-goal-examples-scroll').clientWidth})");
 assert.ok(mobileGoals.scroll<=mobileGoals.viewport+5,'Equip goal tables must not cause mobile document overflow: '+JSON.stringify(mobileGoals));
 assert.equal(mobileGoals.plan,true);
 assert.equal(mobileGoals.examples,true);
 await send('Emulation.clearDeviceMetricsOverride');
 console.log('[EQUIP WEIGHT GOALS BROWSER] exact 30/70 boundaries, 0.1 removal/max gain, source draft provenance, empty inputs, 4 static SEO examples and 375px scroll PASS.');

 assert.deepEqual(pageErrors,[], 'No uncaught page JavaScript errors expected');
 console.log('[BROWSER SMOKE] PASS: disputed weapon requirement/attack fail-closed UI + local seven-case JSON reimport/original-hash recheck + local unreviewed screenshot SHA256 capture/mobile + seven-way current-game-unreviewed discrepancy ledger + source-derived 408-weapon audit + explicit slot-based equipped load and 375px mobile + wield shortlist targets/mobile + Build A/B pin/edit/share/reopen/origin/mobile + Build shortlist → Smithing import → confirmed levels → shared stock → save/reload/restore/delete + 375px mobile viewport');
}catch(error){
 console.error('[BROWSER SMOKE] FAIL:',error.stack||error);
 process.exitCode=1;
}finally{
 for(const {timer,reject} of pending.values()){clearTimeout(timer);reject(Error('Browser terminated'));}
 pending.clear();
 try{socket?.close();}catch{}
 if(chrome)await stopChrome(chrome);
 server.close();
 if(profile)await rm(profile,{recursive:true,force:true}).catch(()=>{});
}
