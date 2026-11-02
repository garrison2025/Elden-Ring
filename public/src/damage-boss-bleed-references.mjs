/**
 * Intentionally tiny manually-attributed boss BLEED reference slice.
 * This is a COMMUNITY NG/solo table, not an extracted enemy database or
 * a regulation 1.17.3 in-game measurement. Never auto-fill enemy defense,
 * weapon AR, animation timings, HP-burst damage, or NG+/coop modifiers.
 *
 * Sources:
 * https://eldenring.wiki.gg/wiki/Godrick_the_Grafted
 * https://eldenring.wiki.gg/wiki/Malenia
 * https://eldenring.wiki.gg/wiki/Resistance_Correction
 */
import {getBloodCorrection} from './damage-sourced-status-presets.mjs';

export const BOSS_BLEED_REFERENCES=Object.freeze([
 Object.freeze({
  id:'godrick-stormveil-ng',name:'Godrick the Grafted',encounter:'Stormveil Castle',
  phase:'boss fight',journey:'NG',cooperators:0,baseBloodThreshold:318,
  reportedThresholds:Object.freeze([318,416,706,1163]),
  correctionId:'3003',
  source:'https://eldenring.wiki.gg/wiki/Godrick_the_Grafted',
  evidence:'COMMUNITY_BOSS_PAGE_NOT_GAME_CLIENT_VALIDATED'
 }),
 Object.freeze({
  id:'malenia-phase1-ng',name:'Malenia, Blade of Miquella',
  encounter:'Elphael, Brace of the Haligtree',
  phase:'phase 1',journey:'NG',cooperators:0,baseBloodThreshold:421,
  reportedThresholds:Object.freeze([421,519,809,1266]),
  correctionId:'3003',
  source:'https://eldenring.wiki.gg/wiki/Malenia',
  evidence:'COMMUNITY_BOSS_PAGE_NOT_GAME_CLIENT_VALIDATED'
 })
]);
const LOOKUP=new Map(BOSS_BLEED_REFERENCES.map(x=>[x.id,x]));
const fail=msg=>{throw new RangeError(msg)};
/** Explicit picker integration; no match-by-substring or arbitrary imports. */
export function resolveBossBleedReference(id,{journey='NG',cooperators=0}={}){
 if(typeof id!=='string'||!LOOKUP.has(id))fail('Unknown boss bleed reference ID');
 if(journey!=='NG'||cooperators!==0)
  fail('Boss reference supports first journey (NG), no cooperators only');
 const p=LOOKUP.get(id),steps=getBloodCorrection(p.correctionId);
 const next=p.reportedThresholds.map((value,i)=>i===0?p.baseBloodThreshold:
  p.baseBloodThreshold+steps[i-1]);
 if(next.some((x,i)=>x!==p.reportedThresholds[i]))
  throw new Error('Boss source sequence is inconsistent with resistance correction ID');
 return Object.freeze({
  id:p.id,name:p.name,encounter:p.encounter,phase:p.phase,
  journey:'NG',cooperators:0,
  status:'blood',threshold:p.baseBloodThreshold,
  bloodResistanceCorrectionId:p.correctionId,
  sourceReportedThresholds:[...p.reportedThresholds],
  source:p.source,
  evidence:p.evidence,
  gameClientVerified:false,
  limitation:'Community NG/solo BLEED threshold and correction only. This does not select a real weapon, enemy damage defenses, buffs, HP, NG+/co-op corrections or actual game-client damage. No current-regulation independent golden sample.'
 });
}
