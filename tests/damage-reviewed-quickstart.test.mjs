import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeObservedUchigatanaArQuickStart as ar,
 makeObservedUchigatanaActionQuickStart as action}
 from '../public/src/damage-reviewed-quickstart.mjs';
const read=path=>readFileSync(new URL('../public/'+path,import.meta.url),'utf8');

test('source AR quick start reuses exactly three previously accepted Tarnished v1.17 scenes',()=>{
 for(const [str,dex,phys,single,paired] of [
  [15,20,376,464,547],[20,20,388,483,570],[15,25,392,489,577]
 ]){
  const q=ar({str,dex});
  assert.equal(q.attack.physical,phys);
  assert.equal(q.sourceDpsSingle,single);
  assert.equal(q.sourceDpsPaired,paired);
  assert.deepEqual(q.attack,{physical:phys,magic:0,fire:0,lightning:0,holy:0});
  assert.match(q.status,/AR_ONLY/);
  assert.match(q.caveat,/not our calculated DPS/);
 }
});
test('unobserved AR profiles are rejected rather than interpolated',()=>{
 for(const [str,dex] of [[15,21],[15,19],[90,20],[15,99],[null,20],[15,'20']])
  assert.throws(()=>ar({str,dex}),RangeError);
});
test('observed action records supply four motion values but NEVER fabricate hit timing or buildup',()=>{
 for(const [i,mv,observed,poise] of [
  [0,100,294,5],[1,101,298,5],[2,125,389,10],[3,160,526,30]
 ]){
  const x=action({str:15,dex:20,actionIndex:i});
  assert.equal(x.motionValue,mv);
  assert.deepEqual(x.hitMotionValues,[mv]);
  assert.equal(x.sourceHitDamage,observed);
  assert.equal(x.sourcePoise,poise);
  assert.equal(x.frames,null);
  assert.equal(x.hitBuildups,null);
  assert.equal(x.sourceWorkflow,41379244818);
  assert.match(x.status,/SOURCED_MOTION/);
  assert.match(x.caveat,/does not set damage AR/);
 }
});
test('four action scenes are NOT generalized to other AR reference profiles',()=>{
 for(const input of [
  {str:20,dex:20,actionIndex:0},
  {str:15,dex:25,actionIndex:0},
  {str:15,dex:20,actionIndex:-1},
  {str:15,dex:20,actionIndex:4},
  {str:15,dex:20,actionIndex:'1'}
 ])assert.throws(()=>action(input),RangeError);
});
test('UI integrates source-only AR and motion, frames remain empty and existing game conditions untouched',()=>{
 const html=read('damage-calculator/index.html');
 const js=read('src/damage-reference-app.mjs');
 for(const field of ['damage-v117-apply-ar','damage-v117-apply-ar-status','damage-v117-move-choice',
  'damage-v117-apply-move','damage-v117-apply-move-status'])
  assert.equal(html.split('id="'+field+'"').length-1,1,field);
 assert.match(js,/makeObservedUchigatanaArQuickStart/);
 assert.match(js,/makeObservedUchigatanaActionQuickStart/);
 assert.match(js,/set\('frames',''\)/);
 assert.match(js,/set\('hitBuildups',''\)/);
 assert.match(js,/invalidateFrames\(\);invalidateTimeline\(\)/);
 assert.match(html,/Evidence is scoped, not all-or-nothing/);
 assert.match(html,/not<\/strong> automatically reproduce the reference website/);
 assert.match(html,/noindex,follow/);
});
