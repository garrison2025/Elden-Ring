// Conservative computed-color diagnostic: only compare text against
// resolved opaque solid backgrounds. Unknown/gradient/filter cases stay
// unresolved, never silently pass. Not a complete WCAG evaluation.
export function rgbColor(value){
 const m=/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/.exec(value);
 if(!m)return null;const out=[Number(m[1]),Number(m[2]),Number(m[3]),m[4]===undefined?1:Number(m[4])];
 return out.every(Number.isFinite)&&out.slice(0,3).every(n=>n>=0&&n<=255)&&out[3]>=0&&out[3]<=1?out:null;
}
export function composite(fg,bg){return fg.slice(0,3).map((x,i)=>x*fg[3]+bg[i]*(1-fg[3])).concat(1);}
export function luminance(rgb){const [r,g,b]=rgb.slice(0,3).map(x=>{const v=x/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b;}
export function contrastRatio(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
export function threshold(size,weight){return size>=24||(size>=18.6667&&weight>=700)?3:4.5;}
export function inspectSolidContrast(){
 const root=document.querySelector('main');if(!root)return {checked:0,unresolved:0,low:[],unresolvedExamples:[]};
 const low=[],unresolvedExamples=[];let checked=0,unresolved=0;
 const describe=e=>({id:e.id||null,tag:e.tagName,cls:typeof e.className==='string'?e.className.slice(0,80):'',text:(e.value||e.textContent||'').trim().slice(0,80)});
 const reason=(e,why)=>{unresolved++;if(unresolvedExamples.length<20)unresolvedExamples.push({...describe(e),why});};
 const cache=new WeakMap();function style(e){if(!cache.has(e))cache.set(e,getComputedStyle(e));return cache.get(e);}
 for(const e of root.querySelectorAll('*')){
  if(!(e instanceof HTMLElement)||e.matches('script,style,svg *,[disabled],:disabled')||e.closest('[hidden],[inert],.brand,.sr-only,[aria-hidden="true"]'))continue;
  const hasText=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||e.matches('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]),select,textarea');
  if(!hasText||!e.getClientRects().length)continue;
  const s=style(e);if(s.visibility!=='visible'||s.display==='none')continue;
  const colors=[];let opaque=false,why='';
  for(let x=e;x;x=x.parentElement){
   const a=style(x);
   if(Number(a.opacity)!==1){why='ancestor opacity '+a.opacity;break;}
   if(a.filter&&a.filter!=='none'){why='ancestor filter '+a.filter;break;}
   if(a.mixBlendMode&&a.mixBlendMode!=='normal'){why='ancestor mix-blend '+a.mixBlendMode;break;}
   if(!opaque){
    // Computed background-blend-mode may list one "normal" per image
    // layer. A resolved opaque inner background hides outer gradients.
    if(a.backgroundBlendMode&&a.backgroundBlendMode.split(',').some(v=>v.trim()!=='normal')){why='background blending '+a.backgroundBlendMode;break;}
    if(a.backdropFilter&&a.backdropFilter!=='none'){why='backdrop filter';break;}
    if(a.backgroundImage!=='none'){why='image or gradient';break;}
    const b=rgbColor(a.backgroundColor);if(!b){why='unsupported background color';break;}
    if(b[3]>0)colors.push(b);if(b[3]===1)opaque=true;
   }
  }
  const fg=rgbColor(s.color);
  if(why||!opaque||!fg){reason(e,why||'unresolved foreground or canvas');continue;}
  let bg=colors.pop();for(const layer of colors.reverse())bg=composite(layer,bg);
  const ratio=contrastRatio(composite(fg,bg),bg),min=threshold(parseFloat(s.fontSize),Number(s.fontWeight));checked++;
  if(ratio+1e-8<min)low.push({...describe(e),foreground:s.color,background:bg.slice(0,3).map(n=>Math.round(n)),fontSize:s.fontSize,fontWeight:s.fontWeight,ratio:Number(ratio.toFixed(3)),required:min});
 }
 return {checked,unresolved,low:low.slice(0,100),lowCount:low.length,unresolvedExamples};
}
export function contrastProbeExpression(){return '(()=>{'+[rgbColor,composite,luminance,contrastRatio,threshold,inspectSolidContrast].map(f=>f.toString()).join('\n')+';return inspectSolidContrast()})()';}
