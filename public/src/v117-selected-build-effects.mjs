/** Only 14 historical twice-observed TALISMAN isolated selection effects are
 * eligible for preview. Prior selected-but-unactivated Rune/Physick snapshots
 * were contradicted by fresh true checkbox interactions on public v1.17
 * (run 41376804251). No Rune or Physick numbers are generated from selection
 * alone. Exact active effects are separately handled in v117-build-activation-
 * reference and v117-mixed-talisman-rune-tear. Full gear stacking is unverified.
 */
import {validateBuildLoadout} from './build-loadout.mjs';
import {V117_ISOLATED_SELECTED_EFFECTS as ITEMS} from './v117-isolated-effect-goldens.mjs';
const LABELS=['VIG','MND','END','STR','DEX','INT','FAI','ARC'];
export function previewV117SelectedBuildEffects(stats,loadout,{origin='Wretch'}={}){
 if(!Array.isArray(stats)||stats.length!==8||
  stats.some(n=>!Number.isInteger(n)||n<1||n>99))
  throw new RangeError('Eight integer Build stats 1–99 required.');
 const s=validateBuildLoadout(loadout);
 const selected=[
  ...s.talismans.filter(Boolean).map(name=>({kind:'talisman',name})),
  ...s.crystalTears.filter(Boolean).map(name=>({kind:'physick',name})),
  ...(s.greatRune?[{kind:'rune',name:s.greatRune}]:[])
 ];
 const equippedElsewhere=s.weaponSlots.some(x=>x.id)||
  s.armorSlots.some(x=>x.name)||s.spells.some(Boolean);
 const isDirectBaseline=origin==='Wretch'&&stats.every(n=>n===10)&&
  selected.length===1&&!equippedElsewhere;
 const items=[];
 for(const entry of selected){
  const known=ITEMS[entry.kind+':'+entry.name];
  if(!known||known.checkboxMismatch)continue; // obsolete unactivated Rune/Tear numbers must not surface
  const cap=known.delta.some((d,i)=>stats[i]+d>99);
  const exact=isDirectBaseline&&!cap;
  const warning='Only this isolated talisman effect is source-observed. It cannot certify other gear or simultaneous Rune/Physick activation.';
  items.push({
   kind:known.kind,name:known.name,source:'Tarnished.dev public v1.17, two independent real Chrome reads',
   sourceJobs:known.sourceJobs,bonus:[...known.delta],
   values:cap?null:stats.map((n,i)=>n+known.delta[i]),
   status:cap?'unverified-stat-cap':
    exact?'direct-site-same-input-selection':'isolated-effect-arithmetic-not-full-build',
   checkBoxMismatch:known.checkboxMismatch,
   siteObserved:exact&&known.kind==='talisman'?known.siteObserved:null,
   note:(cap?'One or more modified attributes would exceed 99; no final value is inferred. ':
    exact?'The selected-item Wretch 10 scene and actual displayed fields were independently read twice. ':
    'Single known bonus applied arithmetically, but this entire Build/effects combination was NOT observed. ')+warning
  });
 }
 return{status:items.length?'verified-selection-reference-available':'no-verified-selected-effects',
  labels:LABELS,items,
  unresolved:selected.filter(x=>!ITEMS[x.kind+':'+x.name]||
    ITEMS[x.kind+':'+x.name].checkboxMismatch).map(x=>
    (ITEMS[x.kind+':'+x.name]?.checkboxMismatch?'Activation switch required — ':'')+
    x.kind+': '+x.name),
  note:'Talisman selection preview only. Rune and Physick require explicit ON/OFF v1.17 reference scenes, not old contradicted selected-only effects; never sum arbitrary items.'};
}
