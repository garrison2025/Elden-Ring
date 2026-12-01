import {readFile} from 'node:fs/promises';import assert from 'node:assert/strict';
const rows=JSON.parse(await readFile('docs/geo/keyword-map.json','utf8'));
const info=JSON.parse(await readFile('dist/deployment-info.json','utf8'));
assert.equal(rows.length,130);assert.equal(rows.filter(r=>r.market==='US').length,67);assert.equal(rows.filter(r=>r.market==='historical-unspecified').length,63);
assert.equal(new Set(rows.map(r=>r.market+'|'+r.keyword)).size,130);
for(const r of rows){assert.match(r.url,/^\/[a-z0-9-]+\/$/);assert.ok(r.scope&&r.keyword);await readFile('dist'+r.url+'index.html');if(!info.researchNoindex)assert.ok(info.indexedRoutes.includes(r.url),r.keyword+' target not indexed');}
console.log('PASS: 130 historical keyword-to-built-page mappings; intent fulfillment/rank remain separate.');
