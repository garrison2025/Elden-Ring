import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mkdtemp,cp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {auditSearchBuild} from '../scripts/audit-search-seo.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const common=read('public/assets/style.css');
const research=read('public/assets/research-tools.css');
const approved=['','about','build-planner','class-optimizer','equip-load-calculator',
 'level-rune-calculator','privacy','respec-planner','soft-caps','weapon-upgrade-calculator','weapon-requirements'];

test('indexed pages download no research-only rules; research CSS retains all extracted selectors',()=>{
 assert.ok(common.length<80000,'Common stylesheet should be below 80,000 source chars');
 assert.ok(research.length>8000&&research.length<10000,'Extracted research stylesheet is bounded');
 for(const marker of [
  '/* Local-only weapon AR evidence comparator. */',
  '/* Manual weapon requirement calculator, locally calculated. */',
  '/* Manual custom armor optimizer. */',
  '/* Slot-specific, reversible armor exclusions',
  '/* Side-by-side imported weapon AR comparison */',
  '/* In-browser complete dataset review, research-only */',
  '/* Real-game discrepancy evidence form:',
  '/* Reopen previously exported seven-case evidence'
 ]){
  assert.ok(research.includes(marker),'Research CSS retains original section '+marker);
  assert.ok(!common.includes(marker),'Released CSS must omit research-only section '+marker);
 }
 for(const important of [
  '/* Weapon upgrade material planner */',
  '/* Build Planner optional weapon reference:',
  '/* SEO intent: crawlable, calculator-backed level-cost chart.',
  '/* BUILD LAB 2026 visual system:',
  '/* OBSIDIAN / ANTIQUE GOLD'
 ])assert.ok(common.includes(important),'Shared reviewed style must remain intact '+important);
 assert.match(research,/\.armor-layout\{display:grid/);
 assert.match(research,/\.verification-layout\{display:grid/);
 assert.match(research,/\.requirements-layout/);
 assert.match(research,/#conflict-capture/);
});

test('build isolates research CSS while publishing eleven reviewed routes',async()=>{
 const tmp=await mkdtemp(join(tmpdir(),'er-research-css-'));
 try{
  await cp(new URL('../public/',import.meta.url),join(tmp,'public'),{recursive:true});
  await cp(new URL('../scripts/',import.meta.url),join(tmp,'scripts'),{recursive:true});
  const result=spawnSync(process.execPath,['scripts/build.mjs'],{
   cwd:tmp,encoding:'utf8',env:{...process.env,
    SITE_URL:'https://eldenringcalculator.com',RELEASE_INDEX_APPROVED:'1',
    CF_PAGES:'',CF_PAGES_BRANCH:'',CF_PAGES_COMMIT_SHA:'',GITHUB_SHA:''}
  });
  assert.equal(result.status,0,result.stdout+'\n'+result.stderr);
  const dist=join(tmp,'dist');
  assert.equal(await readFile(join(dist,'assets','research-tools.css'),'utf8'),research);
  assert.equal(await readFile(join(dist,'assets','style.css'),'utf8'),common);
  for(const slug of approved){
   const html=await readFile(join(dist,slug,'index.html'),'utf8');
   assert.ok(!html.includes('research-tools.css'),'Indexed page must not load CSS for unindexed research: '+slug);
   assert.match(html,/<link rel="stylesheet" href="(?:\.\.\/)?assets\/style\.css">/,
    'All reviewed routes keep shared CSS '+slug);
  }
  const requirements=await readFile(join(dist,'weapon-requirements/index.html'),'utf8');
  assert.ok(requirements.includes('href="../assets/weapon-requirements.css"'));
  assert.ok(!requirements.includes('research-tools.css'));
  for(const slug of ['armor-optimizer','weapon-ar-validation',
   'weapon-data-workbench','game-evidence-queue','weapon-source-review']){
   const html=await readFile(join(dist,slug,'index.html'),'utf8');
   assert.equal((html.match(/href="\.\.\/assets\/research-tools\.css"/g)||[]).length,1,
    'Each research route loads dedicated CSS exactly once '+slug);
   assert.ok(html.indexOf('href="../assets/style.css"')<html.indexOf('href="../assets/research-tools.css"'),
    'Research CSS follows the shared tokens '+slug);
   if(['weapon-ar-validation','weapon-data-workbench','game-evidence-queue','weapon-source-review'].includes(slug))
    assert.match(html,/<meta name="robots" content="noindex,follow">/,
     'Developer-only research must not be indexed: '+slug);
   else assert.match(html,/<meta name="robots" content="index,follow">/,
     'Search-ready tool must remain indexable: '+slug);
  }
  const resultAudit=await auditSearchBuild(dist);
  assert.equal(resultAudit.missing.length,0);
  assert.deepEqual(resultAudit.sections,{reviewedCards:8,researchCards:4});
 }finally{await rm(tmp,{recursive:true,force:true})}
});
