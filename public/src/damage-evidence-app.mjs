/**
 * Local-only player combat evidence workbench. Receives calculated timeline
 * inputs from the existing damage UI; always recomputes the model on compare.
 * Does not upload or persist images, screenshots, records, or model values.
 */
import {makeUnreviewedHitEvidence} from './damage-observation-audit.mjs';
import {fingerprintLocalScreenshot} from './ar-screenshot-fingerprint.mjs';

const $=id=>document.getElementById('damage-evidence-'+id);
const el=(tag,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=String(text);return node};
let currentScenario=null,draft=null,busy=false;
const report=message=>{$('feedback').textContent=message};
function clearReport(){
 draft=null;$('rows').replaceChildren();$('summary').textContent='No observed evidence compared.';
 $('export').disabled=true;
}
document.addEventListener('damage:timeline-cleared',()=>{
 currentScenario=null;clearReport();
 $('status').textContent='Recalculate the hypothetical timeline above before comparing game readings.';
});
document.addEventListener('damage:timeline-calculated',event=>{
 // The event is just a transfer, not a trusted engine output.
 currentScenario=structuredClone(event.detail?.scenario??null);
 clearReport();
 $('status').textContent='Experimental timeline available: enter real observed hit values below and attach local evidence files.';
});
$('compare').addEventListener('click',async()=>{
 if(busy)return;
 if(!currentScenario){report('No matching current timeline. Calculate the sequence above first.');return;}
 busy=true;$('compare').disabled=true;clearReport();
 try{
  const titleFile=$('title-image').files?.[0],gameplayFile=$('gameplay-image').files?.[0];
  if(!titleFile||!gameplayFile)throw Error('Select separate original title and gameplay screenshots.');
  const [titleScreenshot,gameplayScreenshot]=await Promise.all([
   fingerprintLocalScreenshot(titleFile),fingerprintLocalScreenshot(gameplayFile)
  ]);
  draft=makeUnreviewedHitEvidence({
   scenario:currentScenario,
   observedHitDamageCsv:$('hit-values').value.trim(),
   observedProcHitsCsv:$('proc-hits').value.trim(),
   sampleId:$('sample-id').value.trim(),
   appVersion:$('app-version').value.trim(),
   regulationVersion:$('reg-version').value.trim(),
   platform:$('platform').value,
   observedAt:$('date').value,
   titleScreenshot,gameplayScreenshot
  });
  const {comparison,perHit}=draft;
  const total=el('p',
   'UNREVIEWED · '+comparison.comparedHitCount+' hits compared · '+
   comparison.alignedAtRoundedIntegerDisplay+' integer-rounded values align · '+
   'max absolute difference '+comparison.maxAbsoluteDifference+
   ' · expected proc positions: '+(comparison.predictedProcHitPositions.join(', ')||'none')+
   ' · transcribed positions: '+(comparison.observedProcHitPositions.join(', ')||'none')+
   '. Numeric alignment does NOT certify the model.');
  $('summary').replaceChildren(total);
  const table=$('rows');
  for(const row of perHit){
   const tr=el('tr');
   for(const value of [row.hit,row.move,row.predictedTotalWithBurst,
    row.observedTotalDamage,row.observedMinusPredicted,row.phase]){
    tr.append(el('td',value));
   }
   table.append(tr);
  }
  $('export').disabled=false;
  report('UNREVIEWED local transcription compared; version '+(draft.gameVersionMatchesTarget?
   'matches target':'does not match target')+
   '. Two SHA-256 hashes are recorded; screenshots remain on your device. '+
   'Independent evidence review is still required.');
 }catch(error){
  report('No evidence draft exported: '+String(error.message).slice(0,320));
 }finally{busy=false;$('compare').disabled=false;}
});
$('export').addEventListener('click',()=>{
 if(!draft){report('Nothing to export.');return;}
 const blob=new Blob([JSON.stringify(draft,null,2)+'\n'],{type:'application/json'});
 const url=URL.createObjectURL(blob);
 const a=el('a');a.href=url;a.download='damage-hit-'+draft.sampleId+'-UNREVIEWED.json';
 document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
 report('Exported locally as UNREVIEWED JSON. Keep both original images and game recordings for independent inspection.');
});
$('clear').addEventListener('click',()=>{
 if(busy)return;
 clearReport();currentScenario=null;
 for(const key of ['sample-id','app-version','reg-version','date','hit-values',
  'proc-hits','title-image','gameplay-image'])$(key).value='';
 $('platform').value='';
 $('status').textContent='Local evidence inputs cleared. Recalculate a scenario above.';
 report('No data is saved on a server or in persistent browser storage.');
});
