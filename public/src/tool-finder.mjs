const trigger=document.getElementById('erc-finder-trigger'),dialog=document.getElementById('erc-finder');
if(trigger&&dialog&&typeof dialog.showModal==='function'){
 const input=document.getElementById('erc-finder-query'),links=[...dialog.querySelectorAll('#erc-finder-links a')],count=document.getElementById('erc-finder-count');
 const filter=()=>{const terms=input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);let n=0;
  for(const a of links){a.hidden=!terms.every(t=>(a.textContent+' '+a.dataset.search).toLowerCase().includes(t));if(!a.hidden)n++;}
  count.textContent=n+' tools found';};
 const open=()=>{if(dialog.open)return;input.value='';filter();dialog.showModal();input.focus();};
 trigger.hidden=false;trigger.addEventListener('click',open);
 document.getElementById('erc-finder-close').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>trigger.focus());input.addEventListener('input',filter);
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
 document.addEventListener('keydown',e=>{if(e.defaultPrevented||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.key!=='/'||dialog.open||e.target.closest?.('input,textarea,select,[contenteditable],button,a'))return;e.preventDefault();open();});
 input.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){const a=links.find(x=>!x.hidden);if(a){e.preventDefault();a.focus();}}else if(e.key==='Enter'){const visible=links.filter(x=>!x.hidden);if(visible.length===1){e.preventDefault();visible[0].click();}}});
 for(const a of links)a.addEventListener('keydown',e=>{if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;const visible=links.filter(x=>!x.hidden);const i=visible.indexOf(a);if(i<0)return;e.preventDefault();if(e.key==='ArrowUp'&&i===0){input.focus();return;}const next=e.key==='Home'?0:e.key==='End'?visible.length-1:e.key==='ArrowDown'?Math.min(i+1,visible.length-1):i-1;visible[next]?.focus();});
}
