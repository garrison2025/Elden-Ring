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
   RELEASE_INDEX_APPROVED:approved?'1':'',SITE_URL:approved?'https://elden-ring-5i9.pages.dev':'',
   CF_PAGES:'',CF_PAGES_BRANCH:'',CF_PAGES_COMMIT_SHA:'',GITHUB_SHA:''}
 });
 assert.equal(result.status,0,result.stdout+'\n'+result.stderr);
 return dir;
}
test('production audit validates eight distinct titles, actual canonicals and homepage section hierarchy',async()=>{
 const root=await fixture(true);
 try{
  const r=await auditSearchBuild(join(root,'dist'));
  assert.equal(r.releaseMode,'reviewed-eight-routes');
  assert.equal(r.reviewedPages.length,8);
  assert.equal(new Set(r.reviewedPages.map(x=>x.title)).size,8);
  assert.deepEqual(r.sections,{reviewedCards:5,researchCards:6});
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
  assert.equal(r.reviewedPages.length,8);
  assert.ok(r.reviewedPages.every(x=>x.robots.startsWith('noindex')));
  assert.deepEqual(r.sections,{reviewedCards:5,researchCards:6});
 }finally{await rm(root,{force:true,recursive:true})}
});
