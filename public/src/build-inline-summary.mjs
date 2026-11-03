/**
 * Visual-only mirror of the existing Build Planner output.
 * The canonical render in app.mjs remains the only calculator.
 * This observer never calculates, changes inputs, saves, or creates URLs.
 */
export function installBuildInlineSummary(){
 if(typeof document==='undefined'||typeof MutationObserver==='undefined')return 0;
 if(document.body?.dataset?.page!=='build')return 0;
 const mappings=[
  ['build-level','build-inline-level'],
  ['build-runecost','build-inline-runes']
 ];
 const pairs=mappings.map(([fromId,toId])=>[
  document.getElementById(fromId),document.getElementById(toId)
 ]);
 if(pairs.some(([source,target])=>!source||!target))return 0;
 for(const [source,target] of pairs){
  const sync=()=>{
   // Mirror unknown/invalid states as an em dash. Never show a stale value.
   const text=source.textContent.trim();
   target.textContent=text&&text!=='—'?text:'—';
  };
  sync();
  new MutationObserver(sync).observe(source,{characterData:true,childList:true,subtree:true});
 }
 return pairs.length;
}
