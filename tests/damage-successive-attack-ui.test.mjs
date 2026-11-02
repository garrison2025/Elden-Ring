import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const file=path=>readFileSync(new URL('../public/'+path,import.meta.url),'utf8');
test('successive attack UI contains confirmed tier, active physick, and +5 DEX AR input gate',()=>{
 const h=file('damage-calculator/index.html'),a=file('src/damage-reference-app.mjs');
 for(const id of ['damage-special-tier','damage-special-thorny','damage-special-millicent-dex'])
  assert.match(h,new RegExp('id="'+id+'"'));
 assert.match(h,/not a hit counter/);
 assert.match(h,/already includes/);
 for(const k of ['consecutiveTier:Number','arIncludesMillicentDexBonus','stier','sthorny','smildex'])
  assert.ok(a.includes(k),k);
});
