/**
 * Local-only v1 UNREVIEWED Damage hit export verifier.
 * No uploads, persistence, original footage authentication, or model promotion.
 * User-selected originals are hashed on-device; exports never include bytes.
 */
import {MAX_DAMAGE_EVIDENCE_JSON_BYTES,recheckUnreviewedHitEvidence,
 recheckOriginalDamageScreenshots} from './damage-evidence-recheck.mjs';
const $=id=>document.getElementById('damage-recheck-'+id);
let busy=false;
function clearResult(message='Selection changed. Recheck the current files again.'){
 $('results').hidden=true;
 $('integrity').textContent='—';
 $('title-status').textContent='—';
 $('gameplay-status').textContent='—';
 $('summary').textContent='';
 $('feedback').textContent=message;
 $('feedback').dataset.state='unverified';
}
for(const id of ['json','title','gameplay'])
 $(id).addEventListener('change',()=>clearResult());
const safeFile=()=>{
 const f=$('json').files?.[0];
 if(!f||!f.name.toLowerCase().endsWith('.json')||
  !Number.isInteger(f.size)||f.size<12||
  f.size>MAX_DAMAGE_EVIDENCE_JSON_BYTES||
  typeof f.text!=='function')
  throw Error('Select an exported UNREVIEWED .json file under 1 MB.');
 return f;
};
async function parseExport(){
 const file=safeFile();
 const raw=await file.text();
 if(new TextEncoder().encode(raw).byteLength>MAX_DAMAGE_EVIDENCE_JSON_BYTES)
  throw Error('Exported JSON exceeds the byte-size limit.');
 let candidate;
 try{candidate=JSON.parse(raw)}catch{throw Error('Selected .json cannot be parsed.');}
 return candidate;
}
async function run(withFiles){
 if(busy)return;
 clearResult('Checking local input against the current experimental model…');
 busy=true;
 $('math').disabled=true;$('originals').disabled=true;
 try{
  const record=await parseExport();
  // Always recompute original scenario and compare EVERY exported field.
  const check=recheckUnreviewedHitEvidence(record);
  let title='Not checked',gameplay='Not checked',integrity='Consistent';
  let detail='Stored model residuals, proc positions and safety flags agree with a fresh current-model recomputation. Imported original values and screenshot hashes are NOT independently authenticated by the JSON itself.';
  if(withFiles){
   const r=await recheckOriginalDamageScreenshots({
    record,titleFile:$('title').files?.[0],
    gameplayFile:$('gameplay').files?.[0]
   });
   title=r.titleScreenshot.status==='bytes-match'?'Bytes match':'Mismatch';
   gameplay=r.gameplayScreenshot.status==='bytes-match'?'Bytes match':'Mismatch';
   if(!r.bothFilesByteIdentical)integrity='Files differ';
   detail+=' '+r.note;
  }else detail+=' Original screenshot bytes were NOT checked; select both original image files to compare their hashes.';
  $('integrity').textContent=integrity;
  $('title-status').textContent=title;
  $('gameplay-status').textContent=gameplay;
  $('summary').textContent='Record '+check.sampleId+
   ' · '+check.comparedHits+' landed hits · '+check.roundedDisplayMatches+
   ' rounded-number matches to the community model · maximum residual '+
   check.maxAbsoluteDifference+'. '+detail+
   ' App/Regulation matches the currently named target: '+
   (check.gameVersionMatchesTarget?'yes':'no')+'.';
  $('results').hidden=false;
  $('feedback').dataset.state=integrity==='Files differ'?'error':'unverified';
  $('feedback').textContent=integrity==='Files differ'?
   'UNREVIEWED: the record recomputed successfully but one or both ORIGINAL screenshot files DIFFER from stored SHA-256 hashes. No source/game validation.':
   withFiles?
   'UNREVIEWED: JSON recomputed and both local screenshot file hashes match. This proves byte identity only, NOT genuine game evidence.':
   'UNREVIEWED: JSON recomputation is consistent with its own inputs. Original metadata and screenshot hashes are NOT authenticated; game-client evidence is NOT certified.';
 }catch(error){
  clearResult('Recheck rejected: '+String(error.message).slice(0,330)+
   ' No record or screenshot was certified.');
  $('feedback').dataset.state='error';
 }finally{
  busy=false;$('math').disabled=false;$('originals').disabled=false;
 }
}
$('math').addEventListener('click',()=>run(false));
$('originals').addEventListener('click',()=>run(true));
$('clear').addEventListener('click',()=>{
 if(busy)return;
 for(const id of ['json','title','gameplay'])$(id).value='';
 clearResult('Selected files cleared. Original evidence remains on your device.');
});
