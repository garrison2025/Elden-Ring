import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,cp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {auditSearchBuild} from '../scripts/audit-search-seo.mjs';

async function fixture(approved){
 const dir=await mkdtemp(join(tmpdir(),'er-seo-technical-'));
 await cp(new URL('../public/',import.meta.url),join(dir,'public'),{recursive:true});
 await cp(new URL('../scripts/',import.meta.url),join(dir,'scripts'),{recursive:true});
 const result=spawnSync(process.execPath,['scripts/build.mjs'],{
  cwd:dir,encoding:'utf8',env:{...process.env,
   RELEASE_INDEX_APPROVED:approved?'1':'',SITE_URL:approved?'https://eldenringcalculator.com':'',
   CF_PAGES:'',CF_PAGES_BRANCH:'',CF_PAGES_COMMIT_SHA:'',GITHUB_SHA:''}
 });
 assert.equal(result.status,0,result.stdout+'\n'+result.stderr);
 return dir;
}
test('production audit validates eleven distinct titles, actual canonicals and homepage section hierarchy',async()=>{
 const root=await fixture(true);
 try{
  const r=await auditSearchBuild(join(root,'dist'));
  assert.equal(r.releaseMode,'full-reviewed-routes');
  assert.equal(r.reviewedPages.length,11);
  assert.equal(r.researchIndexedPages.length,18);
  assert.equal(r.researchWithheldPages.length,3);
  assert.equal(new Set(r.reviewedPages.map(x=>x.title)).size,11);
  assert.deepEqual(r.sections,{reviewedCards:8,researchCards:4});
  assert.ok(r.internalLinks>70);
  assert.ok(r.verifiedFragments>=3);
  assert.equal(r.missing.length,0);
  assert.ok(Object.keys(r.assetBytes).some(x=>x.endsWith('assets/style.css')));
  assert.match(r.performanceNote,/No measured CWV|measured mobile LCP/);
 }finally{await rm(root,{force:true,recursive:true})}
});
test('audit fails on accidental new dead link and title duplication before deployment',async()=>{
 const root=await fixture(true);
 const f=join(root,'dist','index.html');
 try{
  const orig=await readFile(f,'utf8');
  await writeFile(f,orig.replace('href="build-planner/"','href="missing-landing/"'));
  await assert.rejects(()=>auditSearchBuild(join(root,'dist')),/Broken links/);
  const page=join(root,'dist','class-optimizer','index.html');
  const originalClass=await readFile(page,'utf8');
  const title=(await readFile(join(root,'dist','build-planner','index.html'),'utf8'))
    .match(/<title>([\s\S]*?)<\/title>/)[1];
  await writeFile(f,orig);
  await writeFile(page,originalClass.replace(/<title>[\s\S]*?<\/title>/,'<title>'+title+'</title>'));
  await assert.rejects(()=>auditSearchBuild(join(root,'dist')),/Duplicate titles/);
 }finally{await rm(root,{force:true,recursive:true})}
});
test('research and Cloudflare preview builds have no leaked public canonical or OG markup',async()=>{
 const root=await fixture(false);
 try{
  const r=await auditSearchBuild(join(root,'dist'));
  assert.equal(r.releaseMode,'preview-noindex');
  assert.equal(r.reviewedPages.length,11);
  assert.ok(r.reviewedPages.every(x=>x.robots.startsWith('noindex')));
  assert.deepEqual(r.sections,{reviewedCards:8,researchCards:4});
 }finally{await rm(root,{force:true,recursive:true})}
});

test('audit rejects HTML title drift from OG and schema on an otherwise valid indexed page',async()=>{
 const root=await fixture(true);
 const page=join(root,'dist','about','index.html');
 try{
  const original=await readFile(page,'utf8');
  const old='<title>About Elden Ring Calculator</title>';
  assert.ok(original.includes(old),'Canonical title is generated as expected');
  await writeFile(page,original.replace(old,'<title>About Elden Ring Calculator - Test Drift</title>'));
  await assert.rejects(()=>auditSearchBuild(join(root,'dist')),
   /HTML title, Open Graph and WebPage\/WebSite names differ/);
 }finally{await rm(root,{force:true,recursive:true})}
});

test('reviewed release audit rejects a meta-description drift on a real built page',async()=>{
 const root=await fixture(true);
 const page=join(root,'dist','build-planner','index.html');
 try{
  const original=await readFile(page,'utf8');
  const match=original.match(/<meta name="description" content="([^"]+)">/);
  assert.ok(match,'Real production fixture includes a description');
  assert.match(match[1],/level|rune|stat/i);
  await writeFile(page,original.replace(match[0],
   '<meta name="description" content="A different description about the same Elden Ring character planner, its stats and level, shown only for testing.">'));
  await assert.rejects(()=>auditSearchBuild(join(root,'dist')),
   /HTML, Open Graph and page\/tool schema descriptions differ/);
 }finally{await rm(root,{force:true,recursive:true})}
});
