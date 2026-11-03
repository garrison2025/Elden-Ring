/**
 * Shared lightweight DOM helpers for reviewed interactive calculators.
 * These only read/write presentation; all game math remains in core.mjs.
 */
export const $=s=>document.querySelector(s);
export const status=(text,bad=false)=>{
 const el=$('#feedback');
 if(el){el.textContent=text;el.className=bad?'feedback bad':'feedback'}
};
export function number(id){
 const s=$(id).value.trim();
 if(s==='')throw Error('Please fill out every number field.');
 const v=Number(s);
 if(!Number.isFinite(v))throw Error('Enter valid numbers.');
 return v;
}
export function clearValues(ids){
 for(const id of ids){const e=$(id);if(e)e.textContent='—'}
}
