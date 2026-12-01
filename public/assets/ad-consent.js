/* Local consent control. No third-party request before a deliberate click.
 * Do not persist a grant across pages. A query/hash may contain build state.
 * Third-party scripts share the document origin; this is not sandbox isolation.
 */
(()=>{'use strict';
 const allow=document.getElementById('ad-allow'),decline=document.getElementById('ad-decline'),status=document.getElementById('ad-status');
 if(!allow||!decline||!status)return;
 if(location.search||location.hash){allow.disabled=true;status.textContent='Advertising stays off on shared or anchored URLs.';return;}
 let requested=false;
 allow.addEventListener('click',()=>{
  if(requested||location.search||location.hash)return;
  requested=true;allow.disabled=true;decline.textContent='Turn off advertising (reload page)';
  status.textContent='Advertising allowed for this page. Reload to stop future script execution.';
  const script=document.createElement('script');script.async=true;script.setAttribute('data-cfasync','false');script.referrerPolicy='no-referrer';script.src='https://bauval.org/14/c68d609480dba21463d833ed1ad8cca6';
  script.addEventListener('error',()=>{status.textContent='Advertising could not load. The calculator still works.';});
  document.body.appendChild(script);
 });
 decline.addEventListener('click',()=>{if(requested){location.reload();return;}allow.disabled=true;decline.disabled=true;status.textContent='Advertising remains off.';});
})();
