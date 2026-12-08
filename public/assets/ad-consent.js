/* Explicit opt-in, remembered on this browser for at most 180 days.
 * No vendor requests on shared/anchored URLs or without a current grant.
 * Third-party scripts share the document origin; this is not sandbox isolation.
 */
(()=>{'use strict';
 const allow=document.getElementById('ad-allow'),decline=document.getElementById('ad-decline'),status=document.getElementById('ad-status');
 if(!allow||!decline||!status)return;
 const key='er-social-bar-preference-v2',maxAge=180*24*60*60*1000;
 const panel=allow.closest('details');
 const eligible=()=>!location.search&&!location.hash;
 function preference(){
  try{const raw=JSON.parse(localStorage.getItem(key)||'null');const now=Date.now();
   if(raw&&['allow','decline'].includes(raw.choice)&&Number.isFinite(raw.expires)&&raw.expires>now&&raw.expires<=now+maxAge)return raw.choice;
  }catch{}
  return null;
 }
 function save(choice){try{localStorage.setItem(key,JSON.stringify({choice,expires:Date.now()+maxAge}));return true;}catch{return false;}}
 let requested=false;
 function load(){
  if(requested||!eligible())return;
  requested=true;allow.disabled=true;decline.disabled=false;
  decline.textContent='Withdraw advertising permission (reload page)';
  status.textContent='Advertising allowed on eligible pages. You can withdraw permission here.';
  const script=document.createElement('script');script.async=true;script.setAttribute('data-cfasync','false');script.referrerPolicy='no-referrer';script.src='https://bauval.org/14/c68d609480dba21463d833ed1ad8cca6';
  script.addEventListener('error',()=>{status.textContent='Advertising could not load. The calculator still works.';});
  document.body.appendChild(script);
 }
 const initial=preference();
 if(!eligible()){allow.disabled=true;status.textContent='Advertising stays off on shared or anchored URLs. You may withdraw permission here.';}
 else if(initial==='allow'){load();}
 else if(initial==='decline'){status.textContent='Advertising remains off. You can change your choice here.';}
 else if(panel){panel.open=true;}
 allow.addEventListener('click',()=>{
  if(!eligible()||requested)return;
  const saved=save('allow');load();
  if(!saved)status.textContent='Advertising allowed for this page only; browser storage is unavailable.';
 });
 decline.addEventListener('click',()=>{
  const saved=save('decline');
  if(!saved){
   try{localStorage.removeItem(key);}catch{}
   if(preference()==='allow'){status.textContent='Could not save your withdrawal. Clear this site’s browser storage and close this page to stop advertising.';return;}
  }
  if(requested){location.reload();return;}
  allow.disabled=!eligible();decline.disabled=false;
  status.textContent='Advertising remains off. You can change your choice here.';
 });
})();
