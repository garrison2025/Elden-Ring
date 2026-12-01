// Read-only HTTP diagnostics, not proof of authenticated/verified crawler access.
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const origin='https://eldenringcalculator.com';
const agents=['Mozilla/5.0','Googlebot','bingbot','OAI-SearchBot','ChatGPT-User','PerplexityBot','Claude-SearchBot','Claude-User'];
const report={checkedAt:new Date().toISOString(),origin,limitations:'UA spoofing is diagnostic only; no verified crawler, GSC, WAF or field CWV proof',checks:[]};
async function get(p,agent=agents[0]){const r=await fetch(origin+p,{headers:{'user-agent':agent},redirect:'manual',signal:AbortSignal.timeout(20000)});const body=await r.text();report.checks.push({path:p,agent,status:r.status,robots:r.headers.get('x-robots-tag'),server:r.headers.get('server'),location:r.headers.get('location')});assert.equal(r.status,200,p+' '+agent);return {body,robots:r.headers.get('x-robots-tag')};}
try{
 const info=JSON.parse((await get('/deployment-info.json')).body);assert.equal(info.researchNoindex,false);assert.equal(info.indexedRoutes.length,29);assert.equal(info.excludedFromSearchRoutes.length,3);report.revision=info.revision;
 if(process.env.EXPECTED_REVISION)assert.equal(info.revision,process.env.EXPECTED_REVISION);
 const robots=(await get('/robots.txt')).body;assert.ok(robots.includes('Sitemap: '+origin+'/sitemap.xml'));assert.ok(!/^Disallow:\s*\/\s*$/mi.test(robots));
 const xml=(await get('/sitemap.xml')).body;assert.deepEqual([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>x[1]).sort(),info.indexedRoutes.map(p=>origin+p).sort());
 for(const p of info.indexedRoutes){const x=await get(p);assert.ok(!/noindex/i.test(x.robots||''));assert.ok(x.body.includes('<link rel="canonical" href="'+origin+p+'">'),p);assert.ok(x.body.includes('<meta name="robots" content="index,follow">'),p);}
 for(const p of info.excludedFromSearchRoutes){const x=await get(p);assert.match(x.body,/<meta name="robots" content="noindex/);}
 for(const agent of agents.slice(1)){for(const p of ['/','/build-planner/','/weapon-ar-calculator/','/damage-calculator/']){const x=await get(p,agent);assert.ok(!/noindex/i.test(x.robots||''));assert.ok(x.body.includes('<link rel="canonical" href="'+origin+p+'">'));}}
 const share=await get('/build-planner/?origin=Samurai&stats=30%2C11%2C21%2C12%2C30%2C9%2C8%2C8');assert.ok(share.body.includes('<link rel="canonical" href="'+origin+'/build-planner/">'));
 const llms=await get('/llms.txt');assert.ok(llms.body.includes(origin+'/build-planner/'));
 const missing=await fetch(origin+'/seo-audit-nonexistent-20261201/',{redirect:'manual',signal:AbortSignal.timeout(20000)});report.checks.push({path:'/seo-audit-nonexistent-20261201/',status:missing.status});assert.equal(missing.status,404);
 report.status='PASS';
}catch(e){report.status='FAIL';report.error=String(e);process.exitCode=1;}finally{await mkdir('.audit',{recursive:true});await writeFile('.audit/production-geo.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));}
