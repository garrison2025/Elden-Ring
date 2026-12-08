import test from 'node:test';import assert from 'node:assert/strict';
import {makeShareCard,canonicalizePresetLinks} from '../scripts/geo-release.mjs';
test('preset links expose canonical path and retain transfer data',()=>{const html=canonicalizePresetLinks('<a href="../build-planner/?origin=Samurai&amp;stats=10">Build</a>');assert.match(html,/href="\.\.\/build-planner\/" data-state-href="\.\.\/build-planner\/\?/);});
test('original social card is 1200 by 630 PNG',()=>{const png=makeShareCard();assert.equal(png.readUInt32BE(16),1200);assert.equal(png.readUInt32BE(20),630);assert.equal(png.subarray(1,4).toString(),'PNG');});
