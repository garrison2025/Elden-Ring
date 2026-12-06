/**
 * Build-time Google-facing navigation. Put reviewed, fully usable tools first.
 * Research/limited-data tools remain discoverable in the clearly labeled
 * homepage section and their relevant contextual links, not on every page's
 * main mobile/desktop navigation. This is NOT a change in noindex policy.
 */
export const REVIEWED_MORE_NAV=Object.freeze([
 ['respec-planner/','Respec Planner'],
 ['soft-caps/','Soft Caps Guide'],
 ['weapon-upgrade-calculator/','Smithing Stones'],
 ['weapon-requirements/','Weapon Requirements']
]);
// Keep a single accessible route to the homepage's distinct research section.
const additional=[...REVIEWED_MORE_NAV,['#research-title','All research tools']];

export function injectToolNavigation(html,uri=''){
 if(typeof html!=='string')throw new TypeError('Expected HTML string.');
 if(html.includes('class="header-more"'))return html;
 const start=html.indexOf('<header class="site-header">'),end=html.indexOf('</header>',start);
 if(start<0||end<0)return html;
 let header=html.slice(start,end+9);
 const prefix=uri?'../':'';
 const links=additional.map(([href,label])=>{
  return '<a href="'+prefix+href+'">'+label+'</a>';
 }).join('');
 // Legacy headers without a mobile disclosure previously lost all navigation
 // below the desktop breakpoint. Reuse their actual links, not guessed URLs.
 if(!header.includes('class="mobile-menu"')){
  const primary=header.match(/<nav\b[^>]*class="nav"[^>]*>([\s\S]*?)<\/nav>/);
  if(primary){
   const mobile='<details class="mobile-menu"><summary aria-label="Open main navigation">Menu ☰</summary><nav aria-label="Mobile navigation">'+primary[1]+'</nav></details>';
   header=header.replace(primary[0],primary[0]+mobile);
  }
 }
 const marker='</nav><details class="mobile-menu">';
 if(!header.includes(marker))return html;
 header=header.replace(marker,
  '</nav><details class="header-more"><summary>More tools</summary><div class="header-more-list">'+
  links+'</div></details><details class="mobile-menu">');
 const mobile=header.match(/<details class="mobile-menu">[\s\S]*?<\/details>/);
 if(!mobile||!mobile[0].includes('</nav>'))throw new Error('Mobile navigation is missing.');
 header=header.replace(mobile[0],mobile[0].replace('</nav>',links+'</nav>'));
 return html.slice(0,start)+header+html.slice(end+9);
}
