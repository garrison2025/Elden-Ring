/**
 * Original, truthful SEO metadata for a narrow reviewed public route set.
 * This is not a Search rich-results entitlement and must never fabricate
 * ratings, reviews, price comparisons, authors or in-game accuracy claims.
 * All pages/queries outside approved index routes remain unchanged.
 */
export const SEO_PAGE_INTENT=Object.freeze({
 '':Object.freeze({name:'Elden Ring Calculators – Build, Rune & Equip Load Tools',kind:'homepage',
  description:'Free Elden Ring calculators for character builds, rune and level costs, starting classes and equip-load tiers. Browser-only tools with clear source limitations.'}),
 'build-planner':Object.freeze({name:'Elden Ring Build Calculator & Character Planner',kind:'tool',
  description:'Free Elden Ring build calculator: plan eight stats, compare characters and see points left at levels 125, 150 or 200. Calculate runes and share builds.'}),
 'class-optimizer':Object.freeze({name:'Elden Ring Starting Class Calculator & Optimizer',kind:'tool',
  description:'Compare all ten Elden Ring starting classes by lowest final level or fewest rune costs from a new character. Eight-stat calculator with side-by-side origin costs.'}),
 'level-rune-calculator':Object.freeze({name:'Elden Ring Level & Rune Calculator – Costs by Level',kind:'tool',
  description:'Calculate Elden Ring level-up rune costs from level 1 to 713. View a static cost-per-level milestone chart and use the interactive rune budget calculator.'}),
 'equip-load-calculator':Object.freeze({name:'Elden Ring Equip Load Calculator – Roll Thresholds',kind:'tool',
  description:'Calculate light, medium and heavy roll tiers using your equipped weight and in-game max load. View strict 30% and 70% limits and a safe-weight example table.'}),
 'about':Object.freeze({name:'About Elden Ring Calculator',kind:'editorial',
  description:'How the independent Elden Ring Calculator calculates levels, runes and equip load, checks community references, and separates research tools from published tools.'}),
 'soft-caps':Object.freeze({name:'Elden Ring Soft Caps – All Stat Breakpoints',kind:'editorial',
  description:'Elden Ring soft caps for all eight attributes. Compare HP, FP, stamina, equip load, weapon and spell scaling separately, with official 2023 source limitations.'}),
 'weapon-upgrade-calculator':Object.freeze({name:'Elden Ring Smithing Stone Calculator – Regular & Somber',kind:'tool',
  description:'Calculate regular and somber Smithing Stone needs, subtract owned inventory once across up to eight weapons, and copy missing-only stone checklists without an API.'}),
 'respec-planner':Object.freeze({name:'Elden Ring Respec Calculator – Reallocate Stats',kind:'tool',
  description:'Transfer points between character attributes without gaining levels. Fix remaining or over-budget respec points, compare builds and review starting class minimums.'}),
 'weapon-requirements':Object.freeze({name:'Elden Ring Weapon Requirements Calculator – 1H & 2H STR',kind:'tool',
  description:'Check one-handed and two-handed Elden Ring weapon stat requirements. Enter STR, DEX, INT, FAI and ARC to find missing attributes and minimum Strength.'}),
 'privacy':Object.freeze({name:'Privacy Policy | Elden Ring Calculator',kind:'editorial',
  description:'How browser-only Elden Ring Calculator tools handle user-entered stats, local saves, shareable URL parameters, hosting requests and external links.'})
});
const xmlEscape=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const safeJson=s=>JSON.stringify(s).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
export function injectReviewedSeo(html,route,origin){
 if(typeof html!=='string'||!Object.hasOwn(SEO_PAGE_INTENT,route)||
  typeof origin!=='string'||!/^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(origin))
  throw new RangeError('SEO enrichment requires reviewed route and HTTPS origin.');
 const meta=SEO_PAGE_INTENT[route];
 const pathname=route?'/'+route+'/':'/';
 const canonical=origin+pathname;
 const titleMatch=html.match(/<title>([\s\S]*?)<\/title>/i);
 const h1Match=html.match(/<h1(?:\s[^>]*)?>([\s\S]*?)<\/h1>/i);
 if(!titleMatch||!h1Match)throw new Error('Index route needs a visible H1 and title: '+pathname);
 const descriptionTags=[...html.matchAll(/<meta\s+name=["']description["']\s+content=["']([^"']+)["']\s*\/?>/gi)];
 if(descriptionTags.length!==1||!descriptionTags[0][1]||
  descriptionTags[0][1].length<65||descriptionTags[0][1].length>260)
  throw new Error('Index route needs exactly one descriptive search snippet: '+pathname);
 // Production HTML, social previews and schema must express the same
 // reviewed scope. Source file descriptions remain available in noindex
 // previews, but release metadata is owned by SEO_PAGE_INTENT.
 if(meta.description.length<65||meta.description.length>260)
  throw new Error('Reviewed release description is not sufficiently descriptive: '+pathname);
 if(!html.includes('lang="en"'))throw new Error('Index route requires English language metadata: '+pathname);
 const graph=[
  {
   '@type':'WebSite','@id':origin+'/#website',
   url:origin+'/',name:'Elden Ring Calculator',
   inLanguage:'en-US',
   description:'Independent free Elden Ring character-planning and calculation tools.'
  },
  {
   '@type':'WebPage','@id':canonical+'#webpage',
   url:canonical,name:meta.name,
   description:meta.description,inLanguage:'en-US',
   isPartOf:{'@id':origin+'/#website'},
   ...(route?{breadcrumb:{'@id':canonical+'#breadcrumbs'}}:{})
  }
 ];
 if(route)graph.push({
  '@type':'BreadcrumbList','@id':canonical+'#breadcrumbs',
  itemListElement:[
   {'@type':'ListItem',position:1,name:'Elden Ring Calculator',item:origin+'/'},
   {'@type':'ListItem',position:2,name:meta.name,item:canonical}
  ]
 });
 if(meta.kind==='tool')graph.push({
  '@type':'WebApplication','@id':canonical+'#tool',
  name:meta.name,url:canonical,
  description:meta.description,
  applicationCategory:'GameApplication',
  operatingSystem:'Any modern web browser',
  browserRequirements:'JavaScript enabled',
  isAccessibleForFree:true,
  offers:{'@type':'Offer',price:'0',priceCurrency:'USD'},
  mainEntityOfPage:{'@id':canonical+'#webpage'}
 });
 const jsonLd='<script type="application/ld+json">'+
  safeJson({'@context':'https://schema.org','@graph':graph})+'</script>';
 // Canonical and robots are build-owned elsewhere, before this injection.
 const cards=[
  '<meta property="og:type" content="website">',
  '<meta property="og:site_name" content="Elden Ring Calculator">',
  '<meta property="og:title" content="'+xmlEscape(meta.name)+'">',
  '<meta property="og:description" content="'+xmlEscape(meta.description)+'">',
  '<meta property="og:url" content="'+xmlEscape(canonical)+'">',
  '<meta name="twitter:card" content="summary">'
 ].join('');
 // We intentionally omit image tags; there is no owned OG image asset.
 if(/<script\s+type=["']application\/ld\+json["']/i.test(html))
  throw new Error('Unexpected existing JSON-LD; review duplicate schema before injecting: '+pathname);
 // Visible navigation and BreadcrumbList are one release-owned unit. Never
 // assert a structured breadcrumb without its accessible HTML counterpart.
 let result=html.replace(descriptionTags[0][0],
  '<meta name="description" content="'+xmlEscape(meta.description)+'">');
 result=result.replace('</head>',cards+jsonLd+'</head>');
 if(route){
  const main='<main class="container">';
  if(result.split(main).length!==2||result.includes('class="seo-breadcrumb"'))
   throw new Error('Reviewed page must have one main and no duplicate breadcrumb: '+pathname);
  const nav='<nav class="seo-breadcrumb" aria-label="Breadcrumb"><ol>'+
   '<li><a href="../">Elden Ring Calculator</a></li>'+
   '<li aria-current="page">'+xmlEscape(meta.name)+'</li>'+
   '</ol></nav>';
  result=result.replace(main,main+nav);
 }
 return result;
}
