/**
 * Strict offline recheck of an exported UNREVIEWED player combat transcription.
 *
 * Recalculate the original timeline, hit residuals, proc positions and
 * fingerprint metadata. Reject internally inconsistent derived fields,
 * missing evidence or claimed review. Original record inputs and fingerprints
 * have NO cryptographic authentication without external originals/anchors.
 * The output only establishes that the document is self-consistent against
 * the current community calculator, NOT that the game produced those hits.
 */
import {makeUnreviewedHitEvidence} from './damage-observation-audit.mjs';
import {compareLocalScreenshotToFingerprint}
 from './ar-screenshot-fingerprint.mjs';
const fail=m=>{throw new RangeError(m)};
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&
 (Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
const dump=(v,depth=0)=>{
 if(depth>30)fail('Evidence JSON nesting exceeds the safe limit.');
 if(v===null||typeof v==='string'||typeof v==='boolean')return JSON.stringify(v);
 if(typeof v==='number'&&Number.isFinite(v))return JSON.stringify(v);
 if(Array.isArray(v)){
  if(v.length>250)fail('Evidence JSON array exceeds the review limit.');
  return '['+v.map(x=>dump(x,depth+1)).join(',')+']';
 }
 if(!plain(v))fail('Evidence JSON must contain plain structured data only.');
 const keys=Object.keys(v).sort();
 if(keys.length>100)fail('Evidence JSON object has unexpected additional fields.');
 if(keys.some(k=>['__proto__','constructor','prototype'].includes(k)))
  fail('Evidence JSON contains a forbidden property name.');
 return '{'+keys.map(k=>JSON.stringify(k)+':'+dump(v[k],depth+1)).join(',')+'}';
};
export const MAX_DAMAGE_EVIDENCE_JSON_BYTES=1_000_000;
export function recheckUnreviewedHitEvidence(record){
 if(!plain(record)||record.schemaVersion!==1||
  record.recordType!=='UNREVIEWED-PLAYER-COMBAT-TRANSCRIPTION'||
  record.reviewStatus!=='UNREVIEWED'||
  record.independentlyReviewedScreenshotCount!==0||
  record.screenshotReviewed!==false||
  record.gameClientVerified!==false||
  record.publicationApproved!==false)
  fail('Only original UNREVIEWED v1 combat transcription exports are accepted. No review or game-client claim is allowed.');
 if(!plain(record.comparison)||!Array.isArray(record.perHit)||
  !plain(record.screenshots)||!plain(record.inputScenario))
  fail('Missing source scenario, per-hit readings or screenshot fingerprints.');
 const hits=record.perHit.map(p=>{
  if(!plain(p)||!Number.isSafeInteger(p.observedTotalDamage)||
    p.observedTotalDamage<0||p.observedTotalDamage>1_000_000)
   fail('Observed hit readings must be explicit game-display integers.');
  return p.observedTotalDamage;
 });
 const procs=record.comparison.observedProcHitPositions;
 if(!Array.isArray(procs)||!procs.every(n=>Number.isSafeInteger(n)&&n>=1&&n<=200))
  fail('Observed status-proc positions must be an integer list.');
 // This generator recomputes model predictions and all comparison statistics.
 // It independently validates sample metadata, game versions, date and BOTH
 // screenshot fingerprint shapes. It NEVER authenticates screenshot contents.
 const regenerated=makeUnreviewedHitEvidence({
  scenario:record.inputScenario,
  observedHitDamageCsv:hits.join(','),
  observedProcHitsCsv:procs.length?procs.join(','):'none',
  sampleId:record.sampleId,appVersion:record.appVersion,
  regulationVersion:record.regulationVersion,
  platform:record.platform,observedAt:record.observedAt,
  titleScreenshot:record.screenshots.titleScreen,
  gameplayScreenshot:record.screenshots.gameplayFrame
 });
 if(dump(record)!==dump(regenerated))
  fail('Imported JSON differs from a fresh recomputation: one or more metadata, observed-hit, model, residual, screenshot or safety fields changed.');
 return{
  status:'SELF_CONSISTENT_UNREVIEWED_DOCUMENT',
  recordType:record.recordType,sampleId:record.sampleId,
  comparedHits:regenerated.comparison.comparedHitCount,
  roundedDisplayMatches:regenerated.comparison.alignedAtRoundedIntegerDisplay,
  maxAbsoluteDifference:regenerated.comparison.maxAbsoluteDifference,
  gameVersionMatchesTarget:regenerated.gameVersionMatchesTarget,
  expectedTitleScreenshot:regenerated.screenshots.titleScreen,
  expectedGameplayScreenshot:regenerated.screenshots.gameplayFrame,
  originalScreenshotBytesChecked:false,
  independentlyReviewed:false,gameClientVerified:false,
  publicationApproved:false,
  note:'The stored experimental predictions and derived results were recomputed against the imported input values. Original metadata and screenshot hashes are NOT independently authenticated by JSON-only consistency. No original screenshots have been compared yet. This is NOT game-client evidence or formula verification.'
 };
}
export async function recheckOriginalDamageScreenshots({
 record,titleFile,gameplayFile,fingerprintOptions
}={}){
 const check=recheckUnreviewedHitEvidence(record);
 if(!titleFile||!gameplayFile)fail('Reselect both original title and gameplay screenshots for byte comparison.');
 const [title,gameplay]=await Promise.all([
  compareLocalScreenshotToFingerprint(titleFile,check.expectedTitleScreenshot,
   fingerprintOptions),
  compareLocalScreenshotToFingerprint(gameplayFile,check.expectedGameplayScreenshot,
   fingerprintOptions)
 ]);
 const bothMatch=title.status==='bytes-match'&&gameplay.status==='bytes-match';
 return{
  status:bothMatch?'UNREVIEWED_DOCUMENT_AND_TWO_FILE_HASHES_MATCH':
   'UNREVIEWED_DOCUMENT_FILE_HASH_MISMATCH',
  sampleId:check.sampleId,
  comparedHits:check.comparedHits,
  roundedDisplayMatches:check.roundedDisplayMatches,
  titleScreenshot:title,gameplayScreenshot:gameplay,
  originalScreenshotBytesChecked:true,
  bothFilesByteIdentical:bothMatch,
  independentlyReviewed:false,gameClientVerified:false,
  publicationApproved:false,
  note:bothMatch?
   'Both selected image files are byte-identical to the hashes in this self-consistent UNREVIEWED export. Byte identity does not prove original game provenance, model validity or independent review.':
   'At least one selected image differs from the exported screenshot fingerprints. The UNREVIEWED document remains structurally consistent, but the supplied original evidence files DO NOT match. No gameplay or model validation is possible.'
 };
}
