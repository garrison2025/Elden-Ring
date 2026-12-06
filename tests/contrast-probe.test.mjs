import test from 'node:test';import assert from 'node:assert/strict';
import {rgbColor,composite,luminance,contrastRatio,threshold,contrastProbeExpression} from '../scripts/contrast-probe.mjs';
test('WCAG sRGB luminance, alpha composition and large-text threshold',()=>{
 assert.equal(contrastRatio([0,0,0],[255,255,255]),21);
 assert.equal(contrastRatio([100,100,100],[100,100,100]),1);
 assert.deepEqual(rgbColor('rgba(255, 255, 255, 0.5)'),[255,255,255,.5]);
 assert.deepEqual(composite([255,255,255,.5],[0,0,0,1]),[127.5,127.5,127.5,1]);
 assert.equal(rgbColor('linear-gradient(red,blue)'),null);
 assert.equal(rgbColor('rgb(300, 0, 0)'),null);
 assert.equal(threshold(18,700),4.5);assert.equal(threshold(19,700),3);assert.equal(threshold(24,400),3);
 assert.ok(luminance([128,128,128])>.21&&luminance([128,128,128])<.22);
 assert.doesNotThrow(()=>new Function('return '+contrastProbeExpression()));
});
