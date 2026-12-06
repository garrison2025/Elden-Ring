import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import {applyV117ObservedWeightView} from '../public/src/v117-observed-weight-view.mjs';
import {gitBlobFingerprint,readPinnedV117LocalFile,V117_GIT_BYTES,V117_GIT_BLOB} from '../public/src/upstream-regulation-v117.mjs';
import {searchCatalog,hasDisputedWeight} from '../public/src/community-weapons.mjs';
const original=JSON.parse(readFileSync(new URL('../public/data/community-weapon-catalog.json',import.meta.url),'utf8'));
test('all 487 directly observed weights activate only after versioned source choice; originals remain unchanged',()=>{
 const before=JSON.stringify(original);
 const selected={...original,weapons:original.weapons.map(w=>({...w,v117Comparator:true}))};
 const {catalog,summary}=applyV117ObservedWeightView(selected);
 assert.equal(summary.observed,487);assert.equal(summary.recovered,72);assert.equal(summary.gameClientVerified,false);
 assert.ok(catalog.weapons.every(w=>Number.isFinite(w.weight)&&!hasDisputedWeight(w)));
 assert.equal(catalog.weapons.find(w=>w.name==='Stone-Sheathed Sword').weight,5);
 assert.equal(catalog.weapons.find(w=>w.name==='Cipher Pata').weight,0);
 assert.ok(searchCatalog(catalog.weapons,{maxWeight:1}).total>0);assert.equal(JSON.stringify(original),before);
 assert.throws(()=>applyV117ObservedWeightView(original),/reference catalog/);
});
test('local pinned file identity rejects wrong lengths and computes Git object hash',async()=>{
 assert.equal(V117_GIT_BYTES,1102635);assert.equal(V117_GIT_BLOB.length,40);
 const bytes=new TextEncoder().encode('fictional data');
 const expected=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 assert.equal(await gitBlobFingerprint(bytes),expected);
 await assert.rejects(readPinnedV117LocalFile({size:bytes.length,arrayBuffer:async()=>bytes.buffer}),/exact original/);
});
