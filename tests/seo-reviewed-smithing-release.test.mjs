import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getSmithingWorkedExamples,renderSmithingSeoContent,
 injectSmithingSeoContent,SMITHING_SEO_MARKER}
 from '../scripts/smithing-seo-content.mjs';
import {SEO_PAGE_INTENT} from '../scripts/seo-reviewed-metadata.mjs';
import {planUpgradeMaterials} from '../public/src/upgrade-materials.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('original Smithing worked examples are EXACT same tested material functions, no invented weapon stats',()=>{
 const {regular,ancient,somber,basket}=getSmithingWorkedExamples();
 assert.equal(regular.totalStones,24);
 assert.equal(regular.totalMissing,10);
 assert.deepEqual(regular.materials.map(x=>[x.key,x.required,x.owned,x.missing]),[
  ['regular-1',12,4,8],['regular-2',12,10,2]]);
 assert.equal(ancient.totalStones,1);
 assert.equal(ancient.materials[0].key,'regular-ancient');
 assert.equal(somber.totalStones,2);
 assert.deepEqual(somber.materials.map(x=>x.key),['somber-9','somber-ancient']);
 assert.equal(basket.weaponCount,2);
 assert.equal(basket.totalStones,14);
 assert.equal(basket.totalMissing,9);
 assert.deepEqual(basket.materials.filter(x=>x.required>0).map(x=>
  [x.key,x.required,x.owned,x.missing]),[
  ['regular-1',12,4,8],['somber-9',1,1,0],['somber-ancient',1,0,1]
 ]);
 const full=planUpgradeMaterials('regular',0,25);
 assert.equal(full.totalStones,97);
 for(let n=1;n<=8;n++)assert.equal(
  full.allMaterials.find(x=>x.key==='regular-'+n).required,12);
 assert.equal(planUpgradeMaterials('somber',0,10).totalStones,10);
});
test('one indexed page includes original static fully rendered grade calculations, source caveats and real FAQ',()=>{
 const page=read('public/weapon-upgrade-calculator/index.html');
 assert.equal(page.split(SMITHING_SEO_MARKER).length-1,1);
 const published=injectSmithingSeoContent(page);
 assert.equal(published.includes(SMITHING_SEO_MARKER),false);
 for(const title of ['Elden Ring Smithing Stone Calculator',
  'Smithing Stone requirements: four practical examples',
  'Smithing Stone calculator: common questions',
  'Two weapons, one shared inventory','Somber +8 → +10',
  'Regular +24 → +25','Regular +0 → +6'])assert.ok(published.includes(title),title);
 assert.equal((published.match(/class="datatable smithing-example-table"/g)||[]).length,4);
 assert.equal((published.match(/class="panel info smithing-seo-faq"/g)||[]).length,1);
 assert.match(published,/96 numbered stones/);
 assert.match(published,/97 total materials/);
 assert.match(published,/10 materials total/);
 assert.match(published,/stones already owned/i);
 assert.match(published,/material checklist, including the quantities/);
 assert.ok(published.includes('https://eldenring.wiki.gg/wiki/Smithing_Stones'));
 assert.ok(published.includes('https://eldenring.wiki.gg/wiki/Somber_Smithing_Stone'));
 assert.doesNotMatch(renderSmithingSeoContent(),/aggregateRating|ratingValue|<script|fake GSC|monthly traffic/);
 assert.throws(()=>injectSmithingSeoContent(page.replace(SMITHING_SEO_MARKER,'')),/exactly one/);
 assert.throws(()=>injectSmithingSeoContent(page+SMITHING_SEO_MARKER),/exactly one/);
});
test('reviewed site gate promotes exactly one standalone material planner without weapon AR/damage source promotion',()=>{
 const home=read('public/index.html');
 const build=read('scripts/build.mjs');
 const seo=read('scripts/audit-search-seo.mjs');
 const metadata=SEO_PAGE_INTENT['weapon-upgrade-calculator'];
 assert.equal(Object.keys(SEO_PAGE_INTENT).length,11);
 assert.equal(metadata.kind,'tool');
 assert.match(metadata.name,/Smithing Stone Calculator/);
 assert.match(metadata.description,/regular and somber/);
 const approved=home.match(/<div class="tool-cards">([\s\S]*?)<\/div>/)?.[1];
 const research=home.match(/<div class="tool-cards research-cards">([\s\S]*?)<\/div>/)?.[1];
 assert.match(approved,/href="weapon-upgrade-calculator\/"/);
 assert.equal((approved.match(/href="weapon-upgrade-calculator\/"/g)||[]).length,1,
  'There must be exactly one reviewed Smithing Stone CARD; contextual internal links are allowed');
 assert.doesNotMatch(research,/href="weapon-upgrade-calculator\/"/);
 assert.match(build,/'weapon-upgrade-calculator'/);
 assert.doesNotMatch(build,/'weapon-requirements','armor-optimizer','weapon-upgrade-calculator'/);
 assert.match(build,/injectSmithingSeoContent/);
 assert.match(seo,/secondary.length!==4/);
 assert.match(read('public/level-rune-calculator/index.html'),/id="runes-versus-smithing"/);
 assert.match(read('public/build-planner/index.html'),/Smithing Stone calculator · plan weapon upgrade materials/);
 // Source HTML defaults noindex, the production builder overrides only
 // this reviewed route. Every preview continues to be noindex.
 assert.match(read('public/weapon-upgrade-calculator/index.html'),/noindex,follow/);
 assert.match(build,/const indexable=releaseEnabled&&RELEASE_INDEX_ROUTES.includes/);
});
