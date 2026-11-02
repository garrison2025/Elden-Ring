import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BOSS_BLEED_REFERENCES,resolveBossBleedReference}
 from '../public/src/damage-boss-bleed-references.mjs';
const html=readFileSync(new URL('../public/damage-calculator/index.html',import.meta.url),'utf8');
const app=readFileSync(new URL('../public/src/damage-reference-app.mjs',import.meta.url),'utf8');
const css=readFileSync(new URL('../public/assets/damage-reference.css',import.meta.url),'utf8');

test('single Boss picker moved to Enemy step, not buried in status timeline',()=>{
 const enemy=html.indexOf('<section class="panel" id="damage-enemy-settings">');
 const picker=html.indexOf('id="damage-boss-bleed-select"');
 const timeline=html.indexOf('<section class="panel" id="damage-first-proc-timeline"');
 const result=html.indexOf('</section>',enemy);
 assert.ok(enemy>0&&picker>enemy&&picker<result&&result<timeline);
 for(const id of ['damage-boss-status-reference','damage-boss-bleed-preview',
  'damage-boss-bleed-preview-name','damage-boss-bleed-preview-first',
  'damage-boss-bleed-preview-next','damage-boss-bleed-preview-correction',
  'damage-boss-bleed-source-link','damage-boss-bleed-apply',
  'damage-boss-bleed-message']){
  assert.equal(html.split('id="'+id+'"').length-1,1,id);
 }
 assert.match(html,/enemy defense and damage negation remain manually entered/i);
 assert.match(html,/does <strong>not<\/strong> replace the fictional defense\/negation inputs/);
 assert.match(html,/href="#damage-first-proc-timeline"/);
});
test('source preview is numeric and attributable, not a forged boss defense',()=>{
 for(const b of BOSS_BLEED_REFERENCES){
  const x=resolveBossBleedReference(b.id,{journey:'NG',cooperators:0});
  assert.equal(x.sourceReportedThresholds[0],x.threshold);
  assert.equal(x.gameClientVerified,false);
  assert.ok(x.source.startsWith('https://eldenring.wiki.gg/wiki/'));
 }
 assert.match(app,/renderBossSelectionPreview/);
 assert.match(app,/damage-boss-bleed-preview-next/);
 assert.match(app,/damage-boss-bleed-preview-correction/);
 assert.match(app,/damage-boss-bleed-source-link/);
 assert.match(app,/source\.sourceReportedThresholds\.slice\(1\)/);
 assert.match(app,/source\.source/);
});
test('explicit apply only changes status inputs and invalidates old calculations',()=>{
 const start=app.indexOf("$('damage-boss-bleed-apply').addEventListener('click',()=>{");
 const end=app.indexOf("const parseTimelineHits=",start);
 const apply=app.slice(start,end);
 for(const id of ['damage-timeline-type','damage-timeline-threshold',
  'damage-timeline-blood-correction','damage-timeline-start','damage-timeline-immune']){
  assert.match(app,new RegExp(id));
 }
 assert.match(app,/appliedBossThresholds/);
 assert.match(app,/bossFieldMatchesApplied/);
 assert.match(app,/forgetBossAttribution/);
 assert.match(app,/Boss source attribution cleared because status inputs changed/);
 assert.match(app,/selection changed/i);
 assert.match(apply,/resolveBossBleedReference/);
 assert.match(apply,/invalidateTimeline\(\)/);
 for(const forbidden of ['damage-attack-physical','damage-def-physical',
  'damage-neg-physical','damage-mv','damage-buff','damage-frame-fps'])
  assert.ok(!apply.includes("$('"+forbidden+"').value="),forbidden);
});
test('Boss source preview stays responsive, accessible and experimental',()=>{
 assert.match(css,/damage-boss-preview-metrics/);
 assert.match(css,/@media\(max-width:520px\)/);
 assert.match(html,/role="status" aria-live="polite">Nothing applied/);
 assert.match(html,/not game-client verified/i);
 assert.match(html,/noindex,follow/);
});

test('relocated Boss action has balanced button tags and no dangling old label',()=>{
 assert.equal((html.match(/<button\b/g)||[]).length,
  (html.match(/<\/button>/g)||[]).length);
 assert.doesNotMatch(html,/<\/div>Use this boss's cited Blood Loss thresholds<\/button>/);
 const panel=html.slice(html.indexOf('id="damage-boss-status-reference"'),
  html.indexOf('id="damage-boss-bleed-message"'));
 assert.match(panel,/id="damage-boss-bleed-apply">Use these Blood Loss values<\/button>/);
 assert.match(panel,/href="#damage-first-proc-timeline"/);
});
