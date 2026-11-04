import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
 injectPublicWeaponSourceGuide,injectPublicWeaponWorkbenchGuide
} from '../scripts/seo-public-weapon-audit-content.mjs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const catalog=JSON.parse(read('public/data/community-weapon-catalog.json'));
const ledger=JSON.parse(read('public/data/v117-recovered-72-reference.json'));
test('72 validated source records generate unique, crawlable 8-weapon 9-field conflict evidence',()=>{
 const page=injectPublicWeaponSourceGuide(read('public/weapon-source-review/index.html'),ledger,catalog);
 assert.match(page,/<h2 id="public-source-dispute-heading">/);
 assert.equal((page.match(/<tr><th scope="row">/g)??[]).length,9);
 assert.match(page,/<th scope="row">Buckler<\/th>/);
 assert.match(page,/<th scope="row">Visage Shield<\/th>/);
 assert.match(page,/third published source/i);
 assert.match(page,/Source A/);
 assert.match(page,/Source B/);
 assert.match(page,/0 independently verified in-game records/);
 assert.match(page,/not a substitute for the <a href="\.\.\/weapon-database\//i);
 assert.equal((page.match(/id="public-source-methodology"/g)??[]).length,1);
 assert.throws(()=>injectPublicWeaponSourceGuide(page,ledger,catalog),/boundary changed|duplicated|duplicate guide blocked/i);
});
test('advanced workbench offers distinct tool intent, real steps and safety text',()=>{
 const page=injectPublicWeaponWorkbenchGuide(read('public/weapon-data-workbench/index.html'));
 assert.match(page,/id="public-workbench-guide"/);
 assert.match(page,/Inspect many affinity \/ reinforcement source variants/);
 assert.match(page,/Load public v1\.17 dataset/);
 assert.match(page,/version-scoped model outcome/);
 assert.match(page,/with no account or paid API/);
 assert.match(page,/href="\.\.\/weapon-source-review\//);
 assert.throws(()=>injectPublicWeaponWorkbenchGuide(page),/boundary changed|duplicated|duplicate guide blocked/i);
});
test('unverified third-party data must never silently bypass the source audit validator',()=>{
 const changed=structuredClone(ledger);
 changed.records[0].reviewStatus='IN_GAME_VERIFIED';
 assert.throws(()=>injectPublicWeaponSourceGuide(
  read('public/weapon-source-review/index.html'),changed,catalog),/Bad source values|false gam|UNREVIEWED/i);
});
