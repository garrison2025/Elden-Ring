import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('source loads and asynchronous local files carry revisions and stale replies are rejected',()=>{
 const ar=read('public/src/weapon-ar-calculator-app.mjs'),compare=read('public/src/weapon-compare-app.mjs'),worker=read('public/src/ar-workbench-worker.mjs');
 assert.match(ar,/if\(revision!==downloadRevision\)return;\s*request\(\{op:'load',requestId:revision/);
 assert.match(ar,/if\(m.requestId!==downloadRevision\)return;/);
 assert.match(compare,/if\(m.requestId!==sourceJob\)return;/);
 assert.match(compare,/searches.clear\(\);inspections.clear\(\);resetOutput\(\)/);
 assert.match(worker,/op:'loaded',requestId:m.requestId/);
 assert.match(read('public/weapon-compare/index.html'),/id="wc-load-local"/);
});
