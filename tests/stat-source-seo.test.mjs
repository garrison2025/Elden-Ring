import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mkdtemp,cp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {statMilestoneRows,STAT_MILESTONES,injectStatSourceMilestones} from '../scripts/stat-source-seo.mjs';
import {calculateObservedStats} from '../public/src/stat-observed-calculator.mjs';
const load=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('eight SEO stat rows are reproducible from the exact 90-point v1.17 observed curves',()=>{
 const rows=statMilestoneRows();
 assert.deepEqual(rows.map(r=>r.attribute),STAT_MILESTONES);
 for(const r of rows){
  for(const [axis,field] of [[0,'hp'],[1,'fp'],[2,'stamina']]){
   const stats=Array(8).fill(10);stats[axis]=r.attribute;
   assert.equal(r[field],calculateObservedStats(stats).vitals[field]);
  }
 }
 assert.deepEqual(rows.find(x=>x.attribute===40),{attribute:40,hp:1450,fp:235,stamina:142,maxEquipLoad:90.9});
 assert.equal(rows.find(x=>x.attribute===60).hp,1900);
 assert.equal(rows.find(x=>x.attribute===99).hp,2100);
});
test('Stat source-specific HTML is static, source-attributed and explicitly not mixed-game verification',()=>{
 const source=load('public/stat-calculator/index.html'),html=injectStatSourceMilestones(source);
 assert.equal((html.match(/data-observed-stat="/g)||[]).length,8);
 assert.ok(!html.includes('BUILD_STAT_SOURCE_MILESTONES'));
 assert.match(html,/VIG 40 = 1450 base HP/);
 assert.match(html,/VIG 60 = 1900 base HP/);
 assert.match(html,/\+450 HP across 20 points/);
 assert.match(html,/do not describe one character with all three stats simultaneously/);
 assert.match(html,/Bandai Namco/);
 assert.match(html,/41281685407/);
 assert.match(html,/id="stat-vigor60"/);
 assert.match(html,/id="stat-level-change"/);
 assert.doesNotMatch(html,/excluded from the production sitemap and remains/);
 assert.throws(()=>injectStatSourceMilestones(html),/placeholder/);
});
test('actual approved 25-page build has source rows and no stale false noindex copy',async()=>{
 const root=await mkdtemp(join(tmpdir(),'er-source-seo-'));
 try{
  await cp(new URL('../public/',import.meta.url),join(root,'public'),{recursive:true});
  await cp(new URL('../scripts/',import.meta.url),join(root,'scripts'),{recursive:true});
  const run=spawnSync(process.execPath,['scripts/build.mjs'],{cwd:root,encoding:'utf8',env:{...process.env,
   SITE_URL:'https://eldenringcalculator.com',RELEASE_INDEX_APPROVED:'1',CF_PAGES:'',CF_PAGES_BRANCH:'',GITHUB_SHA:'',CF_PAGES_COMMIT_SHA:''}});
  assert.equal(run.status,0,run.stdout+'\n'+run.stderr);
  const get=s=>readFile(join(root,'dist',s,'index.html'),'utf8');
  const [stat,damage,ar,compare,verification,updates]=await Promise.all(['stat-calculator','damage-calculator','weapon-ar-calculator','weapon-compare','validation-status','updates'].map(get));
  for(const html of [stat,damage,ar,compare,verification,updates])assert.match(html,/<meta name="robots" content="index,follow">/);
  assert.equal((stat.match(/data-observed-stat="/g)||[]).length,8);
  assert.match(stat,/id="stat-milestones"/);
  assert.match(ar,/50 of 50 archived twice-observed/);
  assert.match(ar,/not independently certified/);
  assert.match(damage,/3 of 4/);
  assert.match(damage,/4 of 4/);
  assert.doesNotMatch(damage,/Damage Calculator stays <code>noindex/);
  assert.doesNotMatch(compare,/This page is <code>noindex/);
  assert.doesNotMatch(verification,/<td>Research \/ noindex<\/td>/);
  assert.match(updates,/On Nov 3, 2026, all 25 existing public HTML pages were opened to indexing/);
 }finally{await rm(root,{recursive:true,force:true})}
});