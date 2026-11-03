import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SOFT_CAP_GUIDE,SOFT_CAP_SOURCE,readSoftCapRow,nextSoftCap} from '../public/src/soft-caps-reference.mjs';
import {SOFT_CAPS_MARKER,injectSoftCapsReference,renderSoftCapsReference}
 from '../scripts/soft-caps-seo-page.mjs';
import {SEO_PAGE_INTENT} from '../scripts/seo-reviewed-metadata.mjs';
const html=readFileSync(new URL('../public/soft-caps/index.html',import.meta.url),'utf8');
const app=readFileSync(new URL('../public/src/soft-caps-app.mjs',import.meta.url),'utf8');
const build=readFileSync(new URL('../scripts/build.mjs',import.meta.url),'utf8');

test('eight stats and 12 outcome-specific categories are sourced, valid and not collapsed into a fake universal cap',()=>{
 assert.equal(SOFT_CAP_GUIDE.length,12);
 assert.equal(new Set(SOFT_CAP_GUIDE.map(x=>x.stat)).size,8);
 assert.equal(new Set(SOFT_CAP_GUIDE.map(x=>x.key)).size,12);
 assert.equal(SOFT_CAP_SOURCE,'https://www.bandainamcoent.com/news/elden-ring-introduction-part-2-advanced-stats');
 assert.deepEqual(readSoftCapRow('vigor-hp').caps,[40,60]);
 assert.deepEqual(readSoftCapRow('endurance-stamina').caps,[50]);
 assert.deepEqual(readSoftCapRow('endurance-load').caps,[60]);
 assert.deepEqual(readSoftCapRow('strength-weapon').caps,[20,55,80]);
 assert.deepEqual(readSoftCapRow('intelligence-weapon').caps,[20,50,80]);
 assert.deepEqual(readSoftCapRow('intelligence-spell').caps,[60,80]);
 assert.deepEqual(readSoftCapRow('arcane-spell').caps,[30,45]);
 for(const row of SOFT_CAP_GUIDE){
  assert.equal(row.caps.every((v,i)=>Number.isInteger(v)&&v>=1&&v<100&&(i===0||v>row.caps[i-1])),true,row.key);
  assert.match(row.note,/./);
 }
 assert.equal(readSoftCapRow('arcane-status'),null,'No invented Arcane status buildup cap');
});
test('next breakpoint reports exact attribute point difference, never derived HP/damage',()=>{
 assert.deepEqual([nextSoftCap('vigor-hp',30).next,nextSoftCap('vigor-hp',30).points],[40,10]);
 assert.deepEqual([nextSoftCap('vigor-hp',40).next,nextSoftCap('vigor-hp',40).points],[60,20]);
 assert.deepEqual([nextSoftCap('endurance-stamina',48).next,nextSoftCap('endurance-stamina',48).points],[50,2]);
 assert.deepEqual([nextSoftCap('endurance-load',48).next,nextSoftCap('endurance-load',48).points],[60,12]);
 assert.deepEqual([nextSoftCap('arcane-spell',30).next,nextSoftCap('arcane-spell',30).points],[45,15]);
 assert.equal(nextSoftCap('strength-weapon',80).next,null);
 assert.equal(nextSoftCap('vigor-hp',99).next,null);
 for(const [key,v] of [['not-real',20],['vigor-hp',0],['vigor-hp',100],['mind-fp',1.5],['vigor-hp','30']])
  assert.throws(()=>nextSoftCap(key,v),RangeError);
});
test('soft cap guide is a substantive, static, attributed HTML page with one canonical route',()=>{
 assert.equal(html.split(SOFT_CAPS_MARKER).length-1,1);
 const rendered=injectSoftCapsReference(html);
 assert.equal((rendered.match(/<tr><th scope="row">/g)||[]).length,12);
 assert.equal(rendered.includes(SOFT_CAPS_MARKER),false);
 assert.ok(rendered.includes('1,450 HP'));
 assert.ok(rendered.includes('1,900 HP'));
 assert.ok(rendered.includes('2,100 HP'));
 assert.ok(rendered.includes(SOFT_CAP_SOURCE));
 assert.match(rendered,/not independent Regulation 1\.17\.3 validation/);
 assert.ok(rendered.includes('id="soft-caps-faq"'));
 assert.ok(rendered.includes('id="soft-cap-next"'));
 assert.ok(rendered.includes('href="../respec-planner/"'));
 assert.match(rendered,/Spell scaling is not automatically the same as weapon scaling/);
 assert.ok(!rendered.includes('href="?'));
 assert.equal(SEO_PAGE_INTENT['soft-caps'].kind,'editorial');
 assert.equal(Object.keys(SEO_PAGE_INTENT).length,10);
 assert.ok(build.includes('injectSoftCapsReference(await readFile(softFile'));
 assert.throws(()=>injectSoftCapsReference(html.replace(SOFT_CAPS_MARKER,'')));
 assert.throws(()=>injectSoftCapsReference(html+SOFT_CAPS_MARKER));
 assert.equal((renderSoftCapsReference().match(/<th scope="row">/g)||[]).length,12);
});
test('JS is optional enhancement, does not navigate or invent character damage',()=>{
 assert.match(app,/nextSoftCap\(select\.value,Number\(raw\)\)/);
 assert.match(app,/Number of points|points are exact subtraction/i);
 assert.match(app,/replaceChildren/);
 assert.equal(app.includes('location.searchParams'),false);
 assert.equal(app.includes('fetch('),false);
});
