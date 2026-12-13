// Read-only HTTP diagnostics, not proof of authenticated/verified crawler access.
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {pageEvidence,seoEvidence} from './seo-live-evidence.mjs';
const origin='https://eldenringcalculator.com';
const agents=['Mozilla/5.0','Googlebot','bingbot','OAI-SearchBot','ChatGPT-User','PerplexityBot','Claude-SearchBot','Claude-User'];
const report={checkedAt:new Date().toISOString(),origin,limitations:'UA spoofing is diagnostic only; no verified crawler, GSC, WAF or field CWV proof',checks:[]};
const pages=new Map();let indexed=new Set(),listed=null;
async function get(p,agent=agents[0]){const r=await fetch(origin+p,{headers:{'user-agent':agent},redirect:'manual',signal:AbortSignal.timeout(20000)});const body=await r.text();report.checks.push({path:p,agent,status:r.status,robots:r.headers.get('x-robots-tag'),server:r.headers.get('server'),location:r.headers.get('location')});if(agent===agents[0]&&indexed.has(p))pages.set(p,pageEvidence(origin,p,r.status,body,r.headers.get('x-robots-tag')));assert.equal(r.status,200,p+' '+agent);return {body,robots:r.headers.get('x-robots-tag')};}
try{
 const info=JSON.parse((await get('/deployment-info.json')).body);assert.equal(info.researchNoindex,false);assert.equal(info.indexedRoutes.length,29);assert.equal(info.excludedFromSearchRoutes.length,3);report.revision=info.revision;indexed=new Set(info.indexedRoutes);
 if(process.env.EXPECTED_REVISION)assert.equal(info.revision,process.env.EXPECTED_REVISION);
 const robots=(await get('/robots.txt')).body;assert.ok(robots.includes('Sitemap: '+origin+'/sitemap.xml'));assert.ok(!/^Disallow:\s*\/\s*$/mi.test(robots));
 const xml=(await get('/sitemap.xml')).body;assert.deepEqual([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>x[1]).sort(),info.indexedRoutes.map(p=>origin+p).sort());listed=new Set(info.indexedRoutes.map(p=>origin+p));
 for(const p of info.indexedRoutes){const x=await get(p);assert.ok(!/noindex/i.test(x.robots||''));assert.ok(x.body.includes('<link rel="canonical" href="'+origin+p+'">'),p);assert.ok(x.body.includes('<meta name="robots" content="index,follow">'),p);}
 for(const p of info.excludedFromSearchRoutes){const x=await get(p);assert.match(x.body,/<meta name="robots" content="noindex/);}
 for(const agent of agents.slice(1)){for(const p of ['/','/build-planner/','/weapon-ar-calculator/','/damage-calculator/']){const x=await get(p,agent);assert.ok(!/noindex/i.test(x.robots||''));assert.ok(x.body.includes('<link rel="canonical" href="'+origin+p+'">'));}}
 const share=await get('/build-planner/?origin=Samurai&stats=30%2C11%2C21%2C12%2C30%2C9%2C8%2C8');assert.ok(share.body.includes('<link rel="canonical" href="'+origin+'/build-planner/">'));
 for(const p of ['/weapon-ar-calculator/','/weapon-compare/','/damage-calculator/','/spell-calculator/','/weapon-upgrade-calculator/']){
  const x=await get(p+'?audit=canonical-probe');
  assert.ok(x.body.includes('<link rel="canonical" href="'+origin+p+'">'),p+' parameter canonical');
  assert.ok(!/noindex/i.test(x.robots||''),p+' unexpected noindex header');
 }
 for(const host of ['https://www.eldenringcalculator.com','https://elden-ring-5i9.pages.dev']){
  for(const p of ['/','/build-planner/','/weapon-ar-calculator/']){
   const r=await fetch(host+p,{redirect:'manual',signal:AbortSignal.timeout(20000)});
   const location=r.headers.get('location');report.checks.push({host,path:p,status:r.status,location});
   assert.ok([301,308].includes(r.status),host+p+' is not a permanent redirect: '+r.status);
   assert.equal(new URL(location,host+p).href,origin+p,host+p+' does not preserve the route');
  }
 }
 const llms=await get('/llms.txt');assert.ok(llms.body.includes(origin+'/build-planner/'));
 const missing=await fetch(origin+'/seo-audit-nonexistent-20261201/',{redirect:'manual',signal:AbortSignal.timeout(20000)});report.checks.push({path:'/seo-audit-nonexistent-20261201/',status:missing.status});assert.equal(missing.status,404);
 report.status='PASS';
}catch(e){report.status='FAIL';report.error=String(e);process.exitCode=1;}finally{await mkdir('.audit',{recursive:true});await writeFile('.audit/production-geo.json',JSON.stringify(report,null,2)+'\n');await writeFile('.audit/seo-live.json',JSON.stringify(seoEvidence(origin,report.revision,process.env.EXPECTED_REVISION||null,report.status==='PASS',pages,listed),null,2)+'\n');console.log(JSON.stringify(report,null,2));}
