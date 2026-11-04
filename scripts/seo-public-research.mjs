import {HUB_ROUTES} from './keyword-hubs.mjs';
/**
 * User-directed indexable research/reference pages. Search indexing permission is
 * independent of whether any combat model has been independently game-verified.
 * No reviews, ratings, patch certification or invented facts are added here.
 */
export const PUBLIC_RESEARCH_PAGE_DESCRIPTIONS=Object.freeze({
 'armor-optimizer':"Optimize user-supplied Elden Ring armor loadouts using weight, Poise, and custom scores; optional community references are version-limited and not certified in-game.",
 'damage-calculator':"Estimate Elden Ring per-hit damage and DPS from manually supplied attack rating, enemy defense and negation, with explicit limitations of the research model.",
 'game-evidence-queue':"Review 20 disputed Elden Ring game-data fields and locally record observations required to resolve conflicts; no game-client accuracy is presumed.",
 'spell-calculator':"Explore independently calculated Elden Ring spell scaling for a limited set of observed v1.17 scenarios, with source boundaries and uncertainty disclosed.",
 'stat-calculator':"Compare Elden Ring base HP, FP, stamina and equip load from source-attributed Wretch observations; combined-build and current-patch accuracy are limited.",
 'updates':"Read the Elden Ring Calculator changelog covering released tools, source-data provenance, gameplay accuracy audits and feature updates.",
 'validation-status':"Review evidence, game version limitations and unresolved source conflicts behind Elden Ring Calculator tools; independent game-client parity is not certified.",
 'weapon-ar-calculator':"Calculate source-limited Elden Ring v1.17 nominal weapon Attack Rating by weapon, reinforcement and attributes; current-game accuracy remains unverified.",
 'weapon-ar-lab':"Explore a local Elden Ring weapon Attack Rating formula research lab with fictional examples; this is not a verified in-game weapon calculator.",
 'weapon-ar-validation':"Compare user-supplied weapon Attack Rating observations with local experimental calculations; no test fixtures establish in-game certification.",
 'weapon-compare':"Compare two to four Elden Ring weapons using source-limited v1.17 nominal Attack Rating calculations; not an independently certified damage ranking.",
 'weapon-data-workbench':"Explore Elden Ring weapon affinity and reinforcement source parameters in a private browser workbench. Compare version-scoped AR inputs, audit JSON and review limitations.",
 'weapon-database':"Browse 487 source-attributed Elden Ring armaments, with field-level coverage, missing entries and source conflicts clearly marked; game-client verification is incomplete.",
 'weapon-source-review':"Compare 72 sourced Elden Ring weapon +0 references and eight named weapon conflicts with direct links to published evidence. No current-game client verification is implied.",
 'weapons':"Browse 487 Elden Ring armament references by category, with sourced Strength, Dexterity and Faith requirement examples, not fabricated weapon rankings.",
 'armor':"Explore Elden Ring armor sets and individual armor pieces by name, weight, Poise and slot. Optional pinned community dataset, no copied game images.",
 'talismans':"Compare 14 twice-observed Elden Ring talisman selections, stat bonuses, equipment weight, Wretch HP and stamina with clear stacking limitations.",
 'spells':"Learn how to use Elden Ring incantations with Sacred Seals and FP, browse historical spell references and calculate seven sourced sorcery FP budgets.",
 'great-runes':"Explore six Elden Ring Great Rune effects with reference links. Calculate Godrick active versus inactive eight-attribute bonuses with Rune Arc.",
 'builds':"Browse seven reproducible Elden Ring attribute plans, class and rune budgets, and realistic Strength, Faith and bleed build planning paths.",
 'spell-scaling-calculator':"Compare two user-entered Elden Ring Sacred Seal Incant Scaling readings and see absolute and percentage differences without invented game damage."
});
const htmlEscape=s=>s.replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const safeJson=s=>JSON.stringify(s).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
export function injectPublicResearchSeo(html,slug,origin){
 if(!Object.hasOwn(PUBLIC_RESEARCH_PAGE_DESCRIPTIONS,slug))throw Error('Unlisted public research page: '+slug);
 if(typeof html!=='string'||!origin.startsWith('https://'))throw Error('SEO metadata requires trusted HTML/HTTPS origin');
 const match=html.match(/<title>([^<]+)<\/title>/i);
 if(!match)throw Error('Research page missing title: '+slug);
 const title=match[1].replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>');
 const description=PUBLIC_RESEARCH_PAGE_DESCRIPTIONS[slug];
 const descriptionTag='<meta name="description" content="'+htmlEscape(description)+'">';
 const prior=html.match(/<meta\s+name=["']description["']\s+content=["'][^"']*["']\s*\/?>/i);
 if(prior)html=html.replace(prior[0],descriptionTag);
 else html=html.replace('</head>',descriptionTag+'</head>');
 const url=origin+'/'+slug+'/';
 const tags=[
  '<meta property="og:type" content="website">',
  '<meta property="og:site_name" content="Elden Ring Calculator">',
  '<meta property="og:title" content="'+htmlEscape(title)+'">',
  '<meta property="og:description" content="'+htmlEscape(description)+'">',
  '<meta property="og:url" content="'+htmlEscape(url)+'">',
  '<meta name="twitter:card" content="summary">'
 ].join('');
 const graph={'@context':'https://schema.org','@graph':[
  {'@type':'WebSite','@id':origin+'/#website',url:origin+'/',name:'Elden Ring Calculator',inLanguage:'en-US'},
  {'@type':'WebPage','@id':url+'#webpage',url,name:title,description,inLanguage:'en-US',isPartOf:{'@id':origin+'/#website'}}
 ]};
 // Google-supported BreadcrumbList only where a REAL accessible breadcrumb is
 // visible in the seven existing keyword hubs. No hidden fake hierarchy.
 if(HUB_ROUTES.includes(slug)){
  const expected='<nav class="seo-breadcrumb" aria-label="Breadcrumb"><ol><li><a href="../">Elden Ring Calculator</a></li><li aria-current="page">'+htmlEscape(title)+'</li></ol></nav>';
  if(!html.includes(expected)||html.split('class="seo-breadcrumb"').length!==2)
   throw Error('Keyword hub breadcrumb must match its exact page title: '+slug);
  graph['@graph'][1].breadcrumb={'@id':url+'#breadcrumbs'};
  graph['@graph'].push({
   '@type':'BreadcrumbList','@id':url+'#breadcrumbs',
   itemListElement:[
    {'@type':'ListItem',position:1,name:'Elden Ring Calculator',item:origin+'/'},
    {'@type':'ListItem',position:2,name:title,item:url}
   ]
  });
 }
 if(/<script\s+type=["']application\/ld\+json["']/i.test(html))throw Error('Duplicate JSON-LD on public page: '+slug);
 return html.replace('</head>',tags+'<script type="application/ld+json">'+safeJson(graph)+'</script></head>');
}
