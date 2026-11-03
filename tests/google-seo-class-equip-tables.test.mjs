import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CLASSES,loadTier,optimizeClasses} from '../public/src/core.mjs';
import {
 CLASS_TABLE_MARKER,EQUIP_TABLE_MARKER,EQUIP_MAX_EXAMPLES,
 baseOriginRows,optionalOriginRows,equipLoadExampleRows,safeWeightAtTenth,
 renderStartingClassTable,renderEquipLoadTable,injectClassEquipTables
} from '../scripts/seo-class-equip-tables.mjs';
import {SEO_PAGE_INTENT} from '../scripts/seo-reviewed-metadata.mjs';
const read=p=>readFileSync(new URL('../public/'+p+'/index.html',import.meta.url),'utf8');
const cls=read('class-optimizer'),equip=read('equip-load-calculator');
const classApp=readFileSync(new URL('../public/src/class-app.mjs',import.meta.url),'utf8');
const equipApp=readFileSync(new URL('../public/src/equip-app.mjs',import.meta.url),'utf8');
const build=readFileSync(new URL('../scripts/build.mjs',import.meta.url),'utf8');
test('class table is exactly 10 source classes plus clearly disclosed separate 2 DLC-only origins',()=>{
 const bases=baseOriginRows(),optional=optionalOriginRows();
 assert.equal(bases.length,10);
 assert.equal(optional.length,2);
 assert.deepEqual(bases.map(x=>x.name),CLASSES.filter(x=>!x.dlc).map(x=>x.name));
 assert.deepEqual(optional.map(x=>x.name),CLASSES.filter(x=>x.dlc).map(x=>x.name));
 const html=renderStartingClassTable();
 assert.equal((html.match(/data-class-target="/g)||[]).length,10);
 assert.equal((html.match(/<th scope="row">/g)||[]).length,10);
 for(const x of bases){
  assert.equal(x.stats.length,8);
  assert.ok(html.includes('data-class-target="'+x.name+'"'),x.name);
  assert.equal(optimizeClasses(x.stats,false).some(r=>r.className===x.name&&r.level===x.level),true,x.name);
 }
 assert.ok(html.includes('Idus Knight (level 7)'));
 assert.ok(html.includes('Heavy Knight (level 10)'));
 assert.ok(!html.includes('data-class-target="Idus Knight"'));
 assert.ok(!html.includes('data-class-target="Heavy Knight"'));
});
test('strict tenth-unit equip weight safety agrees with shipped runtime load-tier engine',()=>{
 assert.deepEqual(EQUIP_MAX_EXAMPLES,[50,60,70,80,100]);
 assert.equal(safeWeightAtTenth(70,.3),20.9);
 assert.equal(safeWeightAtTenth(70,.7),48.9);
 assert.equal(safeWeightAtTenth(50,.3),14.9);
 assert.equal(safeWeightAtTenth(100,.7),69.9);
 for(const row of equipLoadExampleRows()){
  assert.equal(loadTier(row.light,row.max).tier,'Light');
  assert.equal(loadTier(row.medium,row.max).tier,'Medium');
  assert.equal(loadTier(row.max*.3,row.max).tier,'Medium');
  assert.equal(loadTier(row.max*.7,row.max).tier,'Heavy');
  assert.equal(loadTier(row.max,row.max).tier,'Overloaded');
  assert.equal(loadTier(Number((row.light+.1).toFixed(1)),row.max).tier,'Medium');
  assert.equal(loadTier(Number((row.medium+.1).toFixed(1)),row.max).tier,'Heavy');
 }
 for(const args of [[0,.3],[70,.5],[null,.7],[100,-1]])
  assert.throws(()=>safeWeightAtTenth(...args),RangeError);
 const html=renderEquipLoadTable();
 assert.equal((html.match(/data-equip-max="/g)||[]).length,5);
 assert.equal((html.match(/data-equip-weight="/g)||[]).length,5);
 assert.ok(html.includes('<td>20.9</td><td>48.9</td><td>49.0</td>'));
 assert.ok(html.includes('Exactly 30% becomes Medium; exactly 70% becomes Heavy'));
});
test('static HTML is available before client JavaScript, no new keyword doorway pages',()=>{
 assert.equal(cls.split(CLASS_TABLE_MARKER).length-1,1);
 assert.equal(equip.split(EQUIP_TABLE_MARKER).length-1,1);
 const builtClass=injectClassEquipTables(cls,'class-optimizer');
 const builtEquip=injectClassEquipTables(equip,'equip-load-calculator');
 assert.ok(builtClass.includes('id="base-class-stats"'));
 assert.ok(builtEquip.includes('id="equip-load-safe-weights"'));
 assert.ok(!builtClass.includes(CLASS_TABLE_MARKER));
 assert.ok(!builtEquip.includes(EQUIP_TABLE_MARKER));
 assert.ok(builtClass.includes('role="region" tabindex="0"'));
 assert.ok(builtEquip.includes('role="region" tabindex="0"'));
 assert.ok(cls.includes('<input type="checkbox" id="include-dlc" style='),
   'Optional extra class access must NOT be on by default');
 assert.ok(!cls.includes('id="include-dlc" checked'));
 assert.match(cls,/<title>Elden Ring Starting Class Calculator &amp; Optimizer<\/title>/);
 assert.match(equip,/<title>Elden Ring Equip Load Calculator – Roll Thresholds<\/title>/);
 assert.equal(Object.keys(SEO_PAGE_INTENT).length,11);
 assert.match(build,/injectClassEquipTables\(await readFile\(file,'utf8'\),slug\)/);
 for(const invalid of ['weapon-ar-calculator','damage-calculator','not-existing'])
  assert.throws(()=>injectClassEquipTables(cls,invalid),RangeError);
 assert.throws(()=>injectClassEquipTables(cls.replace(CLASS_TABLE_MARKER,''),'class-optimizer'));
 assert.throws(()=>injectClassEquipTables(equip+EQUIP_TABLE_MARKER,'equip-load-calculator'));
 assert.ok(!builtClass.includes('href="?stats='));
 assert.ok(!builtEquip.includes('href="?weight='));
});
test('click controls are opt-in only, original calc receives input with no state or link mutation',()=>{
 assert.match(classApp,/sourceTable\.addEventListener\('click',event=>/);
 assert.match(classApp,/const cls=CLASSES\.find\(x=>!x\.dlc&&x\.name===target\.dataset\.classTarget\)/);
 assert.match(classApp,/statInputs\(grid,\[\.\.\.cls\.stats\]\);render\(\)/);
 assert.match(equipApp,/chart\.addEventListener\('click',event=>/);
 assert.match(equipApp,/loadTier\(weight,max\)\.tier!=='Medium'/);
 assert.match(equipApp,/\$\('#max-load'\)\.value=String\(max\)/);
 assert.match(equipApp,/\$\('#gear-weight'\)\.value=weight\.toFixed\(1\)/);
 assert.match(equipApp,/The separate equipment-slot editor and local saves were not modified/);
});
