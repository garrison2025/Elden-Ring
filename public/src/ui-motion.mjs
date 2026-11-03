/**
 * Progressive enhancement for small, purely visual result feedback.
 * No calculator data, arithmetic, state, URL, storage, or DOM content changes.
 * Activated after existing calculator initialization. CSS handles the hero
 * orbit and input/card states; this module only observes visible result text.
 */
const OUTPUTS=Object.freeze({
 build:['build-level'],
 class:['best-class'],
 rune:['rune-total'],
 equip:['load-tier'],
 respec:['respec-state'],
 upgrade:['upgrade-total','multi-missing']
});

export function installResultMicrofeedback(){
 if(typeof document==='undefined'||typeof window==='undefined')return 0;
 const outputIds=OUTPUTS[document.body?.dataset?.page]??[];
 if(!outputIds.length||typeof MutationObserver==='undefined')return 0;
 // Honor the browser preference at setup AND immediately before each effect.
 const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 if(reduce?.matches)return 0;
 let count=0;
 for(const id of outputIds){
  const element=document.getElementById(id);
  if(!element)continue;
  let previous=element.textContent;
  const observer=new MutationObserver(()=>{
   const current=element.textContent;
   if(current===previous)return;
   previous=current;
   if(!current.trim()||current.trim()==='—'||reduce?.matches||
    document.visibilityState==='hidden'||typeof element.animate!=='function')return;
   // Short, interruptible compositor-only feedback: never animate the
   // actual number or introduce a placeholder/counter/incorrect intermediate.
   element.animate([
    {opacity:.65,transform:'translateY(2px)'},
    {opacity:1,transform:'translateY(0)'}
   ],{duration:210,easing:'cubic-bezier(.22,1,.36,1)'});
  });
  observer.observe(element,{childList:true,characterData:true,subtree:true});
  count++;
 }
 return count;
}
