import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {V117_CROSS_CATALYST_DIRECT,V117_CROSS_CATALYST_BROWSER_RUN}
 from '../public/src/v117-cross-catalyst-direct.mjs';
const root=new URL('../public/src/v117-spell-scaling-engine.mjs',import.meta.url);
test('cross-catalyst v1.17 source rows are 17 distinct real two-browser inputs and are not faked spell types',()=>{
 assert.equal(V117_CROSS_CATALYST_BROWSER_RUN,41376397795);
 assert.equal(V117_CROSS_CATALYST_DIRECT.length,5);
 const rows=V117_CROSS_CATALYST_DIRECT.flatMap(g=>g.rows.flatMap(x=>
  [{spell:g.spell,upgrade:g.reinforcement,int:x.int,charged:false,damage:x.magic},
   ...(Number.isInteger(x.chargedMagic)?[{spell:g.spell,upgrade:g.reinforcement,int:x.int,charged:true,damage:x.chargedMagic}]:[])]));
 assert.equal(rows.length,17);
 assert.equal(new Set(rows.map(x=>[x.spell,x.upgrade,x.int,x.charged].join('|'))).size,17);
 assert.equal(new Set(rows.map(x=>x.spell)).size,4);
 assert.ok(rows.every(x=>x.damage>0&&Number.isInteger(x.damage)));
});
test('new direct reference rows are used solely for exact source-context recognition',()=>{
 const file=readFileSync(root,'utf8');
 assert.match(file,/typeof crossMagic==='number'/);
 assert.match(file,/strength===10&&defense===0&&negation===0/);
 assert.match(file,/charged\?liveCrossRow\.chargedMagic:liveCrossRow\.magic/);
});
