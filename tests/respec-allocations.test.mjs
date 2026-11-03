import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CLASSES,compareRespec} from '../public/src/core.mjs';
import {getRespecExamples} from '../public/src/respec-seo-examples.mjs';
import {balanceRespecDifference,moveRespecPoints} from '../public/src/respec-allocations.mjs';
const cls=name=>CLASSES.find(c=>c.name===name);
const example=id=>getRespecExamples().find(x=>x.id===id);
test('same-level transfer uses the exact five-point Wretch source example',()=>{
 const x=example('wretch-switch'),origin=cls('Wretch'),before=[...x.before];
 const next=moveRespecPoints(origin,before,before,3,4,5);
 assert.deepEqual(next,x.after);
 assert.equal(compareRespec(origin,before,next).remainingPoints,0);
 assert.deepEqual(before,x.before,'original input must not be mutated');
});
test('balance fixes one-point overage and 41-point incomplete Samurai allocation',()=>{
 const origin=cls('Samurai'),x=example('samurai-over');
 assert.equal(compareRespec(origin,x.before,x.after).remainingPoints,-1);
 assert.throws(()=>balanceRespecDifference(origin,x.before,x.after,2),/minimum/);
 const fixed=balanceRespecDifference(origin,x.before,x.after,0);
 assert.equal(fixed[0],x.after[0]-1);
 assert.equal(compareRespec(origin,x.before,fixed).valid,true);
 assert.deepEqual(x.after,[30,11,13,20,31,9,8,8]);
 const filled=balanceRespecDifference(origin,x.before,origin.stats,0);
 assert.equal(filled[0],origin.stats[0]+41);
 assert.equal(compareRespec(origin,x.before,filled).valid,true);
});
test('invalid moves are rejected without losing existing proposed points',()=>{
 const origin=cls('Wretch'),x=example('wretch-switch');
 const proposal=[...x.after],snapshot=[...proposal];
 assert.throws(()=>moveRespecPoints(origin,x.before,proposal,3,4,1),/Not enough/);
 assert.throws(()=>moveRespecPoints(origin,x.before,proposal,3,3,1),/different/);
 for(const count of [0,-1,1.5,100,'',null])
  assert.throws(()=>moveRespecPoints(origin,x.before,proposal,4,3,count),/whole number/);
 assert.throws(()=>moveRespecPoints(origin,x.before,proposal,-1,3,1),/eight/);
 const nearMax=[...proposal];nearMax[4]=99;
 assert.throws(()=>moveRespecPoints(origin,x.before,nearMax,0,4,1),/99/);
 assert.throws(()=>balanceRespecDifference(origin,x.before,x.after,4),/already use/);
 assert.deepEqual(proposal,snapshot);
});
test('browser-only UI controls and SEO remain on the original Respec page',()=>{
 const html=readFileSync(new URL('../public/respec-planner/index.html',import.meta.url),'utf8');
 const app=readFileSync(new URL('../public/src/respec-app.mjs',import.meta.url),'utf8');
 const css=readFileSync(new URL('../public/assets/style.css',import.meta.url),'utf8');
 const meta=readFileSync(new URL('../scripts/seo-reviewed-metadata.mjs',import.meta.url),'utf8');
 for(const id of ['respec-balance-stat','respec-balance-apply','respec-transfer-from',
 'respec-transfer-to','respec-transfer-count','respec-transfer-apply','respec-helper-feedback'])
  assert.ok(html.includes('id="'+id+'"'),id);
 assert.match(app,/moveRespecPoints\(selected/);
 assert.match(app,/balanceRespecDifference\(selected/);
 assert.match(app,/display\(after,next\);render\(\)/);
 assert.match(html,/How to reallocate stats at the same level/);
 assert.match(css,/respec-helper-grid/);
 assert.match(css,/@media\(max-width:700px\)/);
 assert.match(meta,/Transfer points between character attributes/);
 assert.equal((html.match(/id="respec-helper-feedback"/g)||[]).length,1);
});
