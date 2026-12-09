import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,cp,readFile,rm,access} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {PUBLIC_RESEARCH_PAGE_DESCRIPTIONS} from '../scripts/seo-public-research.mjs';
import {NONINDEX_RESEARCH_ROUTES} from '../scripts/seo-index-policy.mjs';
const ROUTES=Object.freeze(["","about","armor-optimizer","armor","build-planner","builds","class-optimizer","damage-calculator","equip-load-calculator","game-evidence-queue","great-runes","level-rune-calculator","privacy","respec-planner","soft-caps","spell-calculator","spell-scaling-calculator","spells","stat-calculator","talismans","updates","validation-status","weapon-ar-calculator","weapon-ar-lab","weapon-ar-validation","weapon-compare","weapon-data-workbench","weapon-database","weapon-requirements","weapon-source-review","weapon-upgrade-calculator","weapons"]);
const INDEXED=ROUTES.filter(slug=>!NONINDEX_RESEARCH_ROUTES.includes(slug));
const site='https://elden-test.example.org';
const retiredAdvertising=/ad-consent\.js|bauval\.org|al5sm\.com|12446692|id=["']ad-(?:allow|decline|preferences)["']/i;
const socialBarTag='<script data-cfasync="false" src="https://bauval.org/14/c68d609480dba21463d833ed1ad8cca6"></script>';
const url=s=>s?'/'+s+'/':'/';
async function fixture(approved,cloudflareBranch=''){
 const tmp=await mkdtemp(join(tmpdir(),'elden-all-index-'));
 await cp(new URL('../public/',import.meta.url),join(tmp,'public'),{recursive:true});
 await cp(new URL('../scripts/',import.meta.url),join(tmp,'scripts'),{recursive:true});
 const out=spawnSync(process.execPath,['scripts/build.mjs'],{
  cwd:tmp,encoding:'utf8',env:{...process.env,SITE_URL:site,
   RELEASE_INDEX_APPROVED:approved?'1':'',GITHUB_SHA:'',CF_PAGES_COMMIT_SHA:'',
   CF_PAGES:cloudflareBranch?'1':'',CF_PAGES_BRANCH:cloudflareBranch}
 });
 assert.equal(out.status,0,out.stdout+'\n'+out.stderr);
 return tmp;
}
test('explicitly approved public build indexes 29 user-facing pages and withholds three developer workspaces',async()=>{
 const tmp=await fixture(true);
 try{
  const dist=join(tmp,'dist');
  const urls=(await readFile(join(dist,'sitemap.xml'),'utf8')).match(/<loc>([^<]+)<\/loc>/g)?.map(s=>s.slice(5,-6)).sort();
  assert.deepEqual(urls,INDEXED.map(s=>site+url(s)).sort());
  assert.equal(await readFile(join(dist,'_headers'),'utf8'),'');
  for(const slug of ROUTES){
   const path=url(slug),html=await readFile(join(dist,slug?slug+'/index.html':'index.html'),'utf8');
   assert.ok(!retiredAdvertising.test(html),path+' fixture must not load ads');
   if(INDEXED.includes(slug)){
    assert.equal((html.match(/<meta name="robots" content="index,follow">/g)||[]).length,1,path);
    assert.equal((html.match(/<link rel="canonical"/g)||[]).length,1,path);
    assert.ok(html.includes('<link rel="canonical" href="'+site+path+'">'),path);
    assert.match(html,/<meta name="description" content="[^"]+">/,path);
    assert.match(html,/<script type="application\/ld\+json">/,path);
   }else{
    assert.match(html,/<meta name="robots" content="noindex,follow">/,path);
    assert.doesNotMatch(html,/<link rel="canonical"/,path);
    assert.doesNotMatch(html,/<meta property="og:url"/,path);
    assert.doesNotMatch(html,/<script type="application\/ld\+json">/,path);
   }
  }
  assert.equal(INDEXED.length,29);
  assert.equal(NONINDEX_RESEARCH_ROUTES.length,3);
  for(const slug of ['weapon-data-workbench','weapon-source-review']){
   const html=await readFile(join(dist,slug,'index.html'),'utf8');
   assert.match(html,/<meta name="robots" content="index,follow">/);
   assert.ok(urls.includes(site+'/'+slug+'/'));
   assert.match(html,/<section class="panel info" id="public-/);
  }
  const evidence=await readFile(join(dist,'weapon-source-review/index.html'),'utf8');
  assert.equal((evidence.match(/<tr><th scope="row">/g)||[]).length,9);
  assert.match(evidence,/Buckler/);
  assert.match(evidence,/Visage Shield/);
  assert.match(evidence,/game-client verification|game-client screenshots|in-game records/);
  assert.equal(Object.keys(PUBLIC_RESEARCH_PAGE_DESCRIPTIONS).length,21);
  const info=JSON.parse(await readFile(join(dist,'deployment-info.json'),'utf8'));
  assert.equal(info.researchNoindex,false);
  assert.deepEqual(info.indexedRoutes,INDEXED.map(url).sort());
  assert.deepEqual(info.excludedFromSearchRoutes,NONINDEX_RESEARCH_ROUTES.map(url).sort());
 }finally{await rm(tmp,{recursive:true,force:true})}
});
test('Cloudflare main indexes only 29 reviewed destinations without manual flag',async()=>{
 const tmp=await fixture(false,'main');
 try{
  const dist=join(tmp,'dist');
  const info=JSON.parse(await readFile(join(dist,'deployment-info.json'),'utf8'));
  assert.equal(info.releaseMode,'cloudflare-main-reviewed-routes');
  assert.equal(info.indexedRoutes.length,29);
  assert.equal(await readFile(join(dist,'_headers'),'utf8'),'');
  const sitemap=await readFile(join(dist,'sitemap.xml'),'utf8');
  assert.equal((sitemap.match(/<loc>/g)||[]).length,29);
  for(const slug of NONINDEX_RESEARCH_ROUTES)assert.ok(!sitemap.includes(site+'/'+slug+'/')&&!sitemap.includes('https://eldenringcalculator.com/'+slug+'/'));
  assert.ok(sitemap.includes('https://eldenringcalculator.com/weapon-compare/'));
  for(const slug of ROUTES){
   const html=await readFile(join(dist,slug?slug+'/index.html':'index.html'),'utf8');
   const socialBarExpected=INDEXED.includes(slug)&&slug!=='privacy';
   assert.equal(html.split(socialBarTag).length-1,socialBarExpected?1:0,slug+' Social Bar count');
   if(socialBarExpected)assert.ok(html.includes(socialBarTag+'</body>'),slug+' Social Bar placement');
   assert.doesNotMatch(html.replace(socialBarTag,''),retiredAdvertising,slug+' must not include retired advertising');
  }
  assert.doesNotMatch(await readFile(join(dist,'404.html'),'utf8'),retiredAdvertising);
  await assert.rejects(readFile(join(dist,'assets/ad-consent.js'),'utf8'),{code:'ENOENT'});
 }finally{await rm(tmp,{recursive:true,force:true})}
});
test('preview and local builds never leak canonical or public sitemap',async()=>{
 for(const branch of ['', 'feat/index-all-25']){
  const tmp=await fixture(branch!=='',branch);
  try{
   const dist=join(tmp,'dist');
   assert.equal(await readFile(join(dist,'_headers'),'utf8'),'/*\n  X-Robots-Tag: noindex\n');
   const info=JSON.parse(await readFile(join(dist,'deployment-info.json'),'utf8'));
   assert.equal(info.researchNoindex,true);
   assert.deepEqual(info.indexedRoutes,[]);
   for(const slug of ROUTES){
    const html=await readFile(join(dist,slug?slug+'/index.html':'index.html'),'utf8');
    assert.match(html,/<meta name="robots" content="noindex,(?:follow|nofollow)">/,slug);
    assert.ok(!html.includes('rel="canonical"'),slug);
    assert.ok(!html.includes('application/ld+json'),slug);
    assert.ok(!retiredAdvertising.test(html),slug+' preview must not load ads');
   }
   await assert.rejects(access(join(dist,'sitemap.xml')));
  }finally{await rm(tmp,{recursive:true,force:true})}
 }
});