import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const load=p=>readFileSync(new URL('../public/'+p,import.meta.url),'utf8');
test('Damage UI exposes distinct status threshold estimator with six statuses and explicit immunity',()=>{
 const h=load('damage-calculator/index.html'),j=load('src/damage-reference-app.mjs');
 for(const id of ['damage-status-buildup','damage-status-type','damage-status-per-hit',
  'damage-status-threshold','damage-status-starting','damage-status-max-hits',
  'damage-status-sequence','damage-status-immune','damage-status-feedback',
  'damage-status-proc-hits','damage-status-rows','damage-status-resistance'])
   assert.match(h,new RegExp('id="'+id+'"'));
 for(const x of ['blood','frost','poison','rot','sleep','madness'])
   assert.match(h,new RegExp('value="'+x+'"'));
 assert.match(h,/no-decay estimate/);
 assert.match(j,/estimateFirstStatusProc\(/);
 assert.match(j,/statusSection\.addEventListener\('change',renderFirstStatus\)/);
});
