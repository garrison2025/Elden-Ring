/** REAL public Tarnished.dev v1.17 Build single-selection Wretch(10×8) values.
 * Each item twice observed in two separate public Chromium sessions,
 * https://github.com/garrison2025/Elden-Ring/actions/runs/41289643394
 * NO blanket stacked-effect or game-client parity is certified.
 * IMPORTANT: older Rune/Physick selected-only OFF/OFF output was contradicted
 * by later actual toggle interactions in run 41376804251. Thus Rune/Physick
 * entries below are only historical ISOLATED NUMERIC DELTAS, NOT permission to
 * show selected-but-not-activated bonuses. v117-selected-build-effects.mjs
 * suppresses these; explicit true activation models handle their exact cases.
 */
import {V117_TALISMAN_SINGLE_SELECTION} from './v117-talisman-isolated-matrix.mjs';
const talismanEntries=Object.fromEntries(Object.values(V117_TALISMAN_SINGLE_SELECTION).map(
  row=>['talisman:'+row.name,Object.freeze({
   kind:'talisman',name:row.name,delta:row.delta,
   weight:row.weight,checkboxMismatch:false,sourceJobs:row.sourceJobs,
   siteObserved:row
  })]
));
export const V117_ISOLATED_SELECTED_EFFECTS=Object.freeze({
 ...talismanEntries,
 "rune:Godrick's Great Rune":Object.freeze({
  kind:'rune',name:"Godrick's Great Rune",delta:Object.freeze([5,5,5,5,5,5,5,5]),
  weight:0,checkboxMismatch:true,
  sourceJobs:Object.freeze([124798010836,124798010915])}),
 'physick:Intelligence-knot Crystal Tear':Object.freeze({
  kind:'physick',name:'Intelligence-knot Crystal Tear',delta:Object.freeze([0,0,0,0,0,10,0,0]),
  weight:0,checkboxMismatch:true,
  sourceJobs:Object.freeze([124798010824,124798010834])})
});
export const V117_DOUBLE_READ_TALISMAN_WEIGHTS=Object.freeze(Object.fromEntries(
 Object.values(V117_TALISMAN_SINGLE_SELECTION).map(x=>[x.name,x.weight])
));
