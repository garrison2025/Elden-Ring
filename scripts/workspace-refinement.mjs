/** Static navigation only: links to EXISTING section IDs, no scripts,
 * no altered headings or index routes. Curated task ordering avoids menus
 * full of implementation notes. Check source IDs before emitting links. */
const NAV=Object.freeze({
 'damage-calculator':[['damage-enemy-fields','Enemy defense'],['enemy-profile-library','Enemy profiles & weaknesses'],['damage-frame-sequence','Move sequence & DPS'],['damage-first-proc-timeline','Status proc timeline'],['scadutree-workspace','Scadutree Blessing'],['direct-skill-workspace','Weapon skill damage'],['timed-status-workspace','Timed status buildup']],
 'spell-calculator':[['spell-math-staff','Sorcery model'],['spell-efficiency-title','Sorcery FP efficiency'],['incantation-workspace','Incantation calculator'],['projectile-sorcery','Multi-hit sorcery & FP plan']],
 'weapon-ar-calculator':[['qar-source-heading','Load weapon data'],['qar-weapon-heading','Weapon & affinity'],['qar-attributes-heading','Attributes & reinforcement']],
 'weapon-database':[['catalog-v117-load','Versioned source data'],['catalog-v117-weight-view','Observed weights'],['catalog-list','Weapon results'],['catalog-details','Weapon details']],
 'weapon-compare':[['shield-compare','Shield guard comparison']],
 'armor-optimizer':[['armor-csv','Armor inventory'],['optimize-armor','Optimize sets'],['armor-summary','Results']],
});
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
export function refineWorkspace(html,uri){
 if(typeof html!=='string'||!html.includes('</head>')||html.includes('assets/workspace-refinement.css'))return html;
 const prefix=uri?'../':'';
 let result=html.replace('</head>','<link rel="stylesheet" href="'+prefix+'assets/workspace-refinement.css">\n</head>');
 // A native fragment link makes the main landmark keyboard-focusable without
 // adding it to the normal Tab sequence or loading another script.
 const main=result.match(/<main\b[^>]*>/);
 if(main&&!/\bid=/.test(main[0])&&!/\btabindex=/.test(main[0])&&!result.includes('id="erc-main-content"')){
  result=result.replace(main[0],main[0].slice(0,-1)+' id="erc-main-content" tabindex="-1">');
  result=result.replace(/(<body\b[^>]*>)/,'$1<a class="erc-skip-link" href="#erc-main-content">Skip to main content</a>');
 }
 const links=(NAV[uri]??[]).filter(([id])=>html.includes('id="'+id+'"'));
 if(links.length<2)return result;
 const hero=result.match(/<section\b[^>]*class="hero(?:\s[^"]*)?"[^>]*>[\s\S]*?<\/section>/);
 if(!hero)return result;
 const nav='<details class="erc-section-index" id="erc-section-index"><summary>Jump to a calculation</summary><nav aria-label="Calculation sections">'+links.map(([id,label],i)=>'<a href="#'+id+'"><span aria-hidden="true">'+String(i+1).padStart(2,'0')+'</span>'+esc(label)+'</a>').join('')+'</nav></details>';
 return result.replace(hero[0],hero[0]+nav);
}
