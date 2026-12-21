/**
 * Google-facing static build integrity audit. This audits documents and
 * internal links, not field Core Web Vitals, search ranking or GSC indexing.
 */
import {readFile,stat,access,readdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {PUBLIC_RESEARCH_PAGE_DESCRIPTIONS} from './seo-public-research.mjs';
import {HUB_ROUTES} from './keyword-hubs.mjs';
import {NONINDEX_RESEARCH_ROUTES} from './seo-index-policy.mjs';
const retiredAdvertising=/ad-consent\.js|bauval\.org|al5sm\.com|12446692|id=["']ad-(?:allow|decline|preferences)["']/i;
const origin='https://eldenringcalculator.com';
const adsenseTag='<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1528586776567779" crossorigin="anonymous"></script>';
const socialBarTag='<script data-cfasync="false" src="https://bauval.org/14/c68d609480dba21463d833ed1ad8cca6"></script>';
const adsenseScriptUrl='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
const routes=['','about','build-planner','class-optimizer','equip-load-calculator','level-rune-calculator','privacy','respec-planner','soft-caps','weapon-upgrade-calculator','weapon-requirements'];
const allRoutes=[...routes,...Object.keys(PUBLIC_RESEARCH_PAGE_DESCRIPTIONS)];
const routePath=s=>s?'/'+s+'/':'/';
const decode=s=>String(s).replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>');
const clean=s=>decode(s.replace(/<[^>]*>/g,'')).replace(/\s+/g,' ').trim();
const exact=(html,re,label)=>{
 const matches=[...html.matchAll(re)];
 if(matches.length!==1)throw Error('[SEO AUDIT] '+label+' expected once; found '+matches.length);
 return decode(matches[0][1]);
};
export async function auditSearchBuild(directory='dist'){
 const root=path.resolve(directory);
 const load=p=>readFile(path.join(root,p),'utf8');
 const exists=async p=>{try{await access(path.join(root,p));return true}catch{return false}};
 const info=JSON.parse(await load('deployment-info.json'));
 const released=!info.researchNoindex;
 const production=info.releaseMode==='cloudflare-main-reviewed-routes';
 const expected=allRoutes.filter(slug=>!NONINDEX_RESEARCH_ROUTES.includes(slug)).map(routePath).sort();
 const result={releaseMode:released?'full-reviewed-routes':'preview-noindex',
  reviewedPages:[],researchIndexedPages:[],researchWithheldPages:[],internalLinks:0,verifiedFragments:0,unindexedLinks:0,
  missing:[],assetBytes:{},sections:null,limit:'No measured CWV/ranking claims'};
 if(released){
  if(JSON.stringify(info.indexedRoutes.slice().sort())!==JSON.stringify(expected))
   throw Error('[SEO AUDIT] Unexpected published routes');
  const sitemap=await load('sitemap.xml');
  const mapped=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>x[1]).sort();
  if(JSON.stringify(mapped)!==JSON.stringify(expected.map(x=>origin+x).sort()))
   throw Error('[SEO AUDIT] Published sitemap differs from reviewed canonical URLs');
 }
 const titles=new Set(),descs=new Set();
 for(const slug of routes){
  const key=routePath(slug),html=await load((slug?slug+'/':'')+'index.html');
  const title=clean(exact(html,/<title>([\s\S]*?)<\/title>/gi,'title '+key));
  const desc=exact(html,/<meta\s+name="description"\s+content="([^"]+)"/gi,'description '+key);
  const h1=clean(exact(html,/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi,'H1 '+key));
  const robots=exact(html,/<meta\s+name="robots"\s+content="([^"]+)"/gi,'robots '+key);
  const browserTheme=exact(html,/<meta\s+name="theme-color"\s+content="([^"]+)"/gi,'theme-color '+key);
  if(browserTheme!=='#0D1015')throw Error('[SEO AUDIT] Browser theme-color differs from approved palette '+key);
  if(html.includes('assets/research-tools.css'))
   throw Error('[SEO AUDIT] Reviewed page unexpectedly loads research-only CSS '+key);
  if(title.length<18||title.length>90||h1.length<12||desc.length<70||desc.length>260)
   throw Error('[SEO AUDIT] Non-descriptive public title, H1 or description '+key);
  if(titles.has(title)||descs.has(desc))throw Error('[SEO AUDIT] Duplicate titles/descriptions '+key);
  titles.add(title);descs.add(desc);
  if(!html.includes('lang="en"'))throw Error('[SEO AUDIT] Missing document language '+key);
  const canon=[...html.matchAll(/<link\s+rel="canonical"\s+href="([^"]+)"/g)];
  const og=[...html.matchAll(/<meta\s+property="og:url"\s+content="([^"]+)"/g)];
  const schemas=[...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if(!released){
   if(!robots.startsWith('noindex')||canon.length||og.length||schemas.length)
    throw Error('[SEO AUDIT] Preview is leaking public release metadata '+key);
  }else{
   if(robots!=='index,follow'||canon.length!==1||canon[0][1]!==origin+key||
     og.length!==1||og[0][1]!==origin+key||schemas.length!==1)
    throw Error('[SEO AUDIT] Canonical/robots/social/schema discrepancy '+key);
   const graph=JSON.parse(schemas[0][1])['@graph'];
   const webPage=graph?.find(x=>x['@type']==='WebPage');
   if(webPage?.url!==origin+key)
    throw Error('[SEO AUDIT] WebPage schema canonical mismatch '+key);
   // Google's title links can draw from the HTML title, Open Graph, and
   // visible content. Reject divergent metadata names at release time.
   const ogTitle=exact(html,/<meta\s+property="og:title"\s+content="([^"]+)"/gi,'og:title '+key);
   const ogSiteName=exact(html,/<meta\s+property="og:site_name"\s+content="([^"]+)"/gi,'og:site_name '+key);
   const ogDescription=exact(html,/<meta\s+property="og:description"\s+content="([^"]+)"/gi,'og:description '+key);
   const toolDescription=graph.find(x=>x['@type']==='WebApplication')?.description;
   if(ogDescription!==desc||webPage.description!==desc||
      (toolDescription!==undefined&&toolDescription!==desc))
    throw Error('[SEO AUDIT] HTML, Open Graph and page/tool schema descriptions differ '+key);
   if(ogTitle!==title||webPage.name!==title||
      ogSiteName!=='Elden Ring Calculator'||
      graph.find(x=>x['@type']==='WebSite')?.name!==ogSiteName)
    throw Error('[SEO AUDIT] HTML title, Open Graph and WebPage/WebSite names differ '+key);
   // BreadcrumbList is permitted only when a corresponding visible,
   // crawlable and keyboard-accessible breadcrumb is in main content.
   const visible=[...html.matchAll(/<nav class="seo-breadcrumb" aria-label="Breadcrumb"><ol><li><a href="\.\.\/">([^<]+)<\/a><\/li><li aria-current="page">([^<]+)<\/li><\/ol><\/nav>/g)];
   const structured=graph.filter(x=>x['@type']==='BreadcrumbList');
   const pageGraph=graph.find(x=>x['@type']==='WebPage');
   if(!slug){
    if(visible.length||structured.length||pageGraph?.breadcrumb)
     throw Error('[SEO AUDIT] Homepage must not claim a breadcrumb trail');
   }else{
    const items=structured[0]?.itemListElement??[];
    if(visible.length!==1||structured.length!==1||items.length!==2||
      items[0].position!==1||items[1].position!==2||
      items[0].name!=='Elden Ring Calculator'||items[0].item!==origin+'/'||
      items[1].name!==pageGraph.name||items[1].item!==origin+key||
      pageGraph.breadcrumb?.['@id']!==origin+key+'#breadcrumbs'||
      decode(visible[0][1])!==items[0].name||
      decode(visible[0][2])!==items[1].name)
     throw Error('[SEO AUDIT] Visible breadcrumb does not match JSON-LD '+key);
   }
  }
  // Global navigation is intentionally compact: only fully reviewed routes
  // plus a clearly labeled homepage research hub. Research tool cards remain
  // discoverable in their own separate homepage section, not sitewide menus.
  const headerMore=html.match(/<details class="header-more">([\s\S]*?)<\/details>/)?.[1];
  const mobileMenu=html.match(/<details class="mobile-menu">([\s\S]*?)<\/details>/)?.[1];
  const prefix=slug?'../':'';
  const extraDestinations=['respec-planner/','soft-caps/',
   'weapon-upgrade-calculator/','weapon-requirements/','#research-title'].map(dest=>prefix+dest);
  if(!headerMore||!mobileMenu)
   throw Error('[SEO AUDIT] Missing reviewed-tool menus '+key);
  const extraMenuLinks=[...headerMore.matchAll(/<a href="([^"]+)">/g)].map(m=>m[1]);
  if(JSON.stringify(extraMenuLinks)!==JSON.stringify(extraDestinations)||
     extraDestinations.some(dest=>!mobileMenu.includes('href="'+dest+'"')))
   throw Error('[SEO AUDIT] Global menu promotes unreviewed tools or drops reviewed links '+key);
  const contact='<a href="mailto:contact@eldenringcalculator.com">Contact</a>';
  if(!html.includes('<div class="footer-links">')||!html.includes(contact))
   throw Error('[SEO AUDIT] Missing standard support contact on '+key);
  result.reviewedPages.push({path:key,title,h1,descriptionLength:desc.length,robots});
 }
 // Cloudflare Pages serves the root index as a 200 SPA fallback when
 // top-level 404.html is absent. Explicit static 404 prevents soft-404
 // duplicate URLs; runtime HTTP response still requires live verification.
 if(!await exists('404.html'))throw Error('[SEO AUDIT] Missing Cloudflare 404.html fallback');
 const notFound=await load('404.html');
 if(!/<meta name="robots" content="noindex,nofollow">/.test(notFound)||
    !/<title>Page not found \(404\)/.test(notFound)||
    !notFound.includes('<meta name="theme-color" content="#0D1015">')||
    /<link[^>]+rel="canonical"/i.test(notFound))
  throw Error('[SEO AUDIT] Custom 404 page could be indexed or misrepresented');
 const authorizedSellers=(await load('ads.txt')).split(/\r?\n/).map(line=>line.trim());
 if(authorizedSellers.filter(line=>line==='google.com, pub-1528586776567779, DIRECT, f08c47fec0942fa0').length!==1)
  throw Error('[SEO AUDIT] Missing or duplicate AdSense ads.txt record');
 const home=await load('index.html');
 // The homepage is a crawlable, content-first tool directory, not a
 // calculator screen. Loading app.mjs here would parse every calculator's
 // build/weapon dependency graph without any corresponding home controls.
 // Allow static JSON-LD and the approved production ad tags without loading app modules.
 if(retiredAdvertising.test(notFound)||await exists('assets/ad-consent.js'))throw Error('[SEO AUDIT] Retired ad integration found');
 if(/<script\b[^>]*\bsrc\s*=/.test(home.replace(adsenseTag,'').replace(socialBarTag,''))||
    /<script\b[^>]*type=["']module["']/i.test(home)||
    /<link\b[^>]*rel=["']modulepreload["']/i.test(home))
  throw Error('[SEO AUDIT] Homepage loads unused executable JS/module preloads');
 const reviewed=home.match(/<div class="tool-cards">([\s\S]*?)<\/div>/);
 const research=home.match(/<div class="tool-cards research-cards">([\s\S]*?)<\/div>/);
 const cardLinks=part=>[...part.matchAll(/<a\b([^>]+)>/g)].filter(x=>/class="panel tool-card"/.test(x[1])).map(x=>x[1].match(/\bhref="([^"]+)"/)?.[1]);
 if(!reviewed||!research||!home.includes('id="research-title"')||
  !home.includes('clearly disclosed source and validation limits'))
  throw Error('[SEO AUDIT] Homepage has no explicit reviewed/research distinction');
 const primary=cardLinks(reviewed[1]),secondary=cardLinks(research[1]);
 if(JSON.stringify(primary)!==JSON.stringify(['build-planner/','class-optimizer/','level-rune-calculator/','equip-load-calculator/','respec-planner/','soft-caps/','weapon-upgrade-calculator/','weapon-requirements/'])||
  secondary.length!==4||secondary.some(x=>routes.includes(x.replaceAll('/',''))))
  throw Error('[SEO AUDIT] Home reviewed tool priority changed or research incorrectly promoted');
 result.sections={reviewedCards:primary.length,researchCards:secondary.length};
 // Production release indexes genuine search destinations, while developer-only
 // pages stay accessible with noindex and outside the submitted sitemap.
 for(const slug of Object.keys(PUBLIC_RESEARCH_PAGE_DESCRIPTIONS)){
  const pathname=routePath(slug);
  const html=await load(slug+'/index.html');
  const robots=exact(html,/<meta\s+name="robots"\s+content="([^"]+)"/gi,'robots '+pathname);
  const canon=[...html.matchAll(/<link\s+rel="canonical"\s+href="([^"]+)"/g)];
  const searchable=released&&!NONINDEX_RESEARCH_ROUTES.includes(slug);
  const desc=searchable?exact(html,/<meta\s+name="description"\s+content="([^"]+)"/gi,'description '+pathname):null;
  const metas=[...html.matchAll(/<meta\s+property="og:url"\s+content="([^"]+)"/g)];
  const graphs=[...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if(searchable){
   if(robots!=='index,follow'||canon.length!==1||canon[0][1]!==origin+pathname||
     desc.length<70||desc.length>260||metas.length!==1||metas[0][1]!==origin+pathname||graphs.length!==1)
    throw Error('[SEO AUDIT] Research page failed open-index SEO metadata: '+pathname);
   const title=clean(exact(html,/<title>([\s\S]*?)<\/title>/gi,'title '+pathname));
   const h1=clean(exact(html,/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi,'H1 '+pathname));
   if(title.length<18||title.length>90||h1.length<12||titles.has(title)||descs.has(desc))
    throw Error('[SEO AUDIT] Duplicate or invalid research title, H1 or description: '+pathname);
   titles.add(title);descs.add(desc);
   const ogTitle=exact(html,/<meta\s+property="og:title"\s+content="([^"]+)"/gi,'og:title '+pathname);
   if(ogTitle!==title)throw Error('[SEO AUDIT] Research OG title drift: '+pathname);
   const graph=JSON.parse(graphs[0][1])['@graph'];
   if(graph.find(x=>x['@type']==='WebPage')?.url!==origin+pathname)
    throw Error('[SEO AUDIT] Research structured WebPage canonical mismatch: '+pathname);
  }else if(released){
   if(robots!=='noindex,follow'||canon.length||metas.length||graphs.length)
    throw Error('[SEO AUDIT] Developer-only research leaked into search: '+pathname);
   result.researchWithheldPages.push({path:pathname,robots});
  }else if(!robots.startsWith('noindex')||canon.length||metas.length||graphs.length){
   throw Error('[SEO AUDIT] Preview leaked public SEO metadata: '+pathname);
  }
  if(searchable)result.researchIndexedPages.push({path:pathname,robots});
 }
 const headers=await load('_headers');
 if(released&&headers.includes('X-Robots-Tag: noindex'))
  throw Error('[SEO AUDIT] Production release still sends noindex response headers');

 const dirs=['',...(await readdir(root,{withFileTypes:true})).filter(x=>x.isDirectory()).map(x=>x.name)];
 for(const slug of dirs){
  const htmlFile=(slug?slug+'/':'')+'index.html';
  if(!await exists(htmlFile))continue;
  const html=await load(htmlFile),base=new URL(routePath(slug),origin);
  const adExpected=production&&slug!=='privacy'&&expected.includes(routePath(slug));
  if(retiredAdvertising.test(html.replace(socialBarTag,'')))
   throw Error('[SEO AUDIT] Retired ad integration found: '+slug);
  const socialBarLoads=html.split(socialBarTag).length-1;
  if(socialBarLoads!==(adExpected?1:0)||(adExpected&&!html.includes(socialBarTag+'</body>')))
   throw Error('[SEO AUDIT] Incorrect Social Bar installation: '+routePath(slug));
  const adsenseLoads=html.split(adsenseScriptUrl).length-1;
  const head=html.slice(html.indexOf('<head>'),html.indexOf('</head>'));
  if(adsenseLoads!==(adExpected?1:0)||(adExpected&&!head.includes(adsenseTag)))
   throw Error('[SEO AUDIT] Incorrect AdSense installation: '+routePath(slug));
  if(released&&expected.includes(routePath(slug))){
   if(!html.includes('property="og:image"')||!html.includes('"@id":"'+origin+'/#operator"'))throw Error('[SEO AUDIT] Missing brand/OG evidence: '+slug);
  }
  if(Object.hasOwn(PUBLIC_RESEARCH_PAGE_DESCRIPTIONS,slug)){
   if(HUB_ROUTES.includes(slug)){
    const hubCss=[...html.matchAll(/<link\s+rel="stylesheet"\s+href="\.\.\/assets\/keyword-hubs\.css(?:\?v=[a-f0-9]{7,40})?">/g)];
    if(hubCss.length!==1||html.includes('research-tools.css'))
     throw Error('[SEO AUDIT] New search hub lost its dedicated stylesheet or imported unrelated research CSS: '+slug);
   }else{
   const researchStyles=[...html.matchAll(/<link\s+rel="stylesheet"\s+href="\.\.\/assets\/research-tools\.css">/g)];
   if(researchStyles.length!==1)
    throw Error('[SEO AUDIT] Research page lost its dedicated CSS: '+slug);
   }
  }
  for(const x of html.matchAll(/<a\b[^>]*\shref=["']([^"']*)["']/g)){
   const href=decode(x[1]).trim();
   if(/^(?:mailto:|tel:|\/\/)/i.test(href))continue;
   if(/^(?:javascript:|data:)/i.test(href)){result.missing.push([slug,href,'unsafe href']);continue}
   let url;try{url=new URL(href,base)}catch{result.missing.push([slug,href,'malformed URL']);continue}
   if(url.origin!==origin)continue;
   const target=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname;
   let file;try{file=decodeURIComponent(target).replace(/^\/+/,'')}catch{
    result.missing.push([slug,href,'invalid encoding']);continue}
   result.internalLinks++;
   if(!await exists(file)){result.missing.push([slug,href,'missing page/file']);continue}
   if(!expected.includes(url.pathname))result.unindexedLinks++;
   if(url.hash&&allRoutes.map(routePath).includes(url.pathname)){
    const anchor=decodeURIComponent(url.hash.slice(1)),content=await load(file);
    if(!content.includes('id="'+anchor+'"')&&!content.includes("id='"+anchor+"'"))
     result.missing.push([slug,href,'missing target fragment']);
    else result.verifiedFragments++;
   }
  }
  for(const x of html.matchAll(/<(?:script|link)\b[^>]*(?:src|href)="([^"]+)"/g)){
   const href=decode(x[1]).trim();if(!href||href.startsWith('#'))continue;
   let url;try{url=new URL(href,base)}catch{result.missing.push([slug,href,'invalid asset URL']);continue}
   if(url.origin!==origin)continue;
   const asset=decodeURIComponent(url.pathname).replace(/^\/+/,'');
   if(!await exists(asset)){result.missing.push([slug,href,'missing asset']);continue}
   if(/\.(?:css|mjs|js)$/i.test(asset))
    result.assetBytes[asset]=(await stat(path.join(root,asset))).size;
  }
 }
 if(result.missing.length)throw Error('[SEO AUDIT] Broken links, fragments or assets: '+JSON.stringify(result.missing.slice(0,22)));
 result.performanceNote='JS/CSS bytes are file-size inventory only. Need measured mobile LCP, INP, CLS (CrUX/PageSpeed) for actual Web Vitals.';
 return result;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 auditSearchBuild(process.argv[2]||'dist').then(result=>{
  console.log('[SEO AUDIT] PASS '+JSON.stringify(result,null,2));
 }).catch(error=>{console.error(error.message);process.exitCode=1});
}
