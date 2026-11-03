import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const imports=source=>[...source.matchAll(/^import\s+[\s\S]*?\s+from\s+['"]([^'"]+)['"]/gm)].map(m=>m[1]);

function graph(entry){
 const modules=new Map(), pending=[entry];
 while(pending.length){
  const file=pending.shift();
  if(modules.has(file))continue;
  const code=read('public/src/'+file);
  modules.set(file,Buffer.byteLength(code,'utf8'));
  for(const dependency of imports(code)){
   assert.match(dependency,/^\.\//,'Dependencies must remain same-folder modules');
   pending.push(dependency.slice(2));
  }
 }
 return modules;
}

test('Class and Equip load separate small graphs without Build, weapon, or armor imports',()=>{
 const c=read('public/class-optimizer/index.html');
 const e=read('public/equip-load-calculator/index.html');
 const b=read('public/build-planner/index.html');
 assert.ok(c.includes('src="../src/class-app.mjs"'));
 assert.ok(e.includes('src="../src/equip-app.mjs"'));
 assert.ok(b.includes('src="../src/app.mjs"'));
 assert.ok(!c.includes('src="../src/app.mjs"'));
 assert.ok(!e.includes('src="../src/app.mjs"'));
 const safe=new Set(['class-app.mjs','equip-app.mjs','core.mjs','class-rune-compare.mjs','tool-ui-common.mjs','ui-motion.mjs']);
 for(const [name,dependencies,maxBytes] of [
  ['Class',graph('class-app.mjs'),18000],
  ['Equip',graph('equip-app.mjs'),12500]
 ]){
  for(const file of dependencies.keys())assert.ok(safe.has(file),name+' must not fetch '+file);
  const bytes=[...dependencies.values()].reduce((total,count)=>total+count,0);
  assert.ok(bytes<maxBytes,name+' exceeded uncompressed source graph budget: '+bytes+' bytes');
 }
 assert.ok(!read('public/src/app.mjs').includes('function initClass()'));
 assert.ok(!read('public/src/app.mjs').includes('function initEquip()'));
});

test('Split preserves actual shared calculator rules, query handoffs and static SEO routes',()=>{
 const c=read('public/src/class-app.mjs');
 const e=read('public/src/equip-app.mjs');
 assert.match(c,/compareClassRunePaths\(target/);
 assert.match(c,/parseSharedStats\(params\.get\('stats'\)\)/);
 assert.match(c,/sourceTable\.addEventListener/);
 assert.match(c,/exampleTable\.addEventListener/);
 assert.match(e,/loadTier\(w,max\)/);
 assert.match(e,/loadTier\(weight,max\)\.tier!=='Medium'/);
 assert.match(e,/dataset\.source==='build-draft'/);
 for(const js of [c,e])assert.match(js,/installResultMicrofeedback\(\)/);
 assert.match(read('scripts/build.mjs'),/RELEASE_INDEX_ROUTES/);
});
