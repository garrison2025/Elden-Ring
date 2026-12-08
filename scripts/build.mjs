import {cp,mkdir,rm,readFile,writeFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {injectToolNavigation} from './navigation.mjs';
import {injectToolFinder} from './tool-finder.mjs';
import {refineWorkspace} from './workspace-refinement.mjs';
import {enrichGeoMetadata,addTaskLinks,writeGeoAssets,canonicalizePresetLinks} from './geo-release.mjs';
import {injectContactFooter} from './site-contact.mjs';
import {injectReviewedSeo,SEO_PAGE_INTENT} from './seo-reviewed-metadata.mjs';
import {injectPublicResearchSeo,PUBLIC_RESEARCH_PAGE_DESCRIPTIONS} from './seo-public-research.mjs';
import {injectRuneMilestoneChart} from './rune-level-chart.mjs';
import {injectBuildSeoExamples} from './build-seo-examples.mjs';
import {injectBuildTargetBudgetReference} from './build-target-budget-seo.mjs';
import {injectClassEquipTables} from './seo-class-equip-tables.mjs';
import {injectClassRuneScenarios} from './class-rune-seo.mjs';
import {injectEnduranceSeoExamples} from './equip-endurance-seo.mjs';
import {injectEquipGoalExamples} from './equip-goal-seo-content.mjs';
import {injectRespecSeoContent} from './respec-seo-content.mjs';
import {injectSoftCapsReference} from './soft-caps-seo-page.mjs';
import {injectSmithingSeoContent} from './smithing-seo-content.mjs';
import {injectStatSourceMilestones} from './stat-source-seo.mjs';
import {HUB_ROUTES,renderKeywordHub} from './keyword-hubs.mjs';
import {NONINDEX_RESEARCH_ROUTES} from './seo-index-policy.mjs';
import {injectPublicWeaponSourceGuide,injectPublicWeaponWorkbenchGuide} from './seo-public-weapon-audit-content.mjs';
import {injectCombatEvidence} from './combat-evidence-panels.mjs';
import {getCatalogCoverage,injectCatalogCoverageIntoHomepage} from './home-catalog-coverage.mjs';
import {getCatalogEvidence,injectCatalogEvidence} from './catalog-evidence.mjs';
import {validateConflictEvidence,injectConflictDossier} from './weapon-conflict-dossier.mjs';
const root=process.cwd(),dist=path.join(root,'dist'),source=path.join(root,'public');
// Owner-approved production indexing for search-ready HTML routes only.
// Source/game-data confidence remains distinct from index permission.
// Local builds, CI and every Cloudflare preview remain noindex by default.
// Cloudflare injects CF_PAGES and CF_PAGES_BRANCH automatically on its builds.
const PRODUCTION_ORIGIN='https://eldenringcalculator.com';
// Public HTML remains available at every route; only search-ready tasks enter the index.
const RELEASE_INDEX_ROUTES=Object.freeze([
 '', 'build-planner', 'class-optimizer', 'level-rune-calculator', 'equip-load-calculator', 'about', 'privacy', 'respec-planner', 'soft-caps', 'weapon-upgrade-calculator', 'weapon-requirements', 'armor-optimizer', 'damage-calculator', 'spell-calculator', 'stat-calculator', 'updates', 'validation-status', 'weapon-ar-calculator', 'weapon-compare', 'weapon-database', 'weapon-data-workbench', 'weapon-source-review', 'weapons', 'armor', 'talismans', 'spells', 'great-runes', 'builds', 'spell-scaling-calculator'
]);
if(NONINDEX_RESEARCH_ROUTES.some(x=>RELEASE_INDEX_ROUTES.includes(x)))
 throw Error('Developer-only research route accidentally index-eligible');
const productionDeployment=process.env.CF_PAGES==='1'&&process.env.CF_PAGES_BRANCH==='main';
const indexApproved=process.env.RELEASE_INDEX_APPROVED==='1';
const url=(productionDeployment?PRODUCTION_ORIGIN:(process.env.SITE_URL||'')).trim().replace(/\/$/,'');
const releaseEnabled=!!url&&(productionDeployment||(process.env.CF_PAGES!=='1'&&indexApproved));
if(url&&!/^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(url))throw Error('SITE_URL must be an HTTPS origin, e.g. https://example.com');
await rm(dist,{force:true,recursive:true});await cp(source,dist,{recursive:true});
const catalog=JSON.parse(await readFile(path.join(source,'data/community-weapon-catalog.json'),'utf8'));
const coverage=getCatalogCoverage(catalog);
const evidence=getCatalogEvidence(catalog);
const ledger=JSON.parse(await readFile(path.join(source,'data/weapon-conflict-evidence.json'),'utf8'));
const conflictEvidence=validateConflictEvidence(catalog,ledger);
// The status page and JSON evidence are generated from the *same* validated
// bundled catalog as the homepage. Never maintain these numbers by hand.
await writeFile(path.join(dist,'catalog-evidence.json'),
 JSON.stringify(evidence,null,2)+'\n','utf8');
const validationPage=path.join(dist,'validation-status','index.html');
await writeFile(validationPage,
 injectConflictDossier(injectCatalogEvidence(await readFile(validationPage,'utf8'),evidence),conflictEvidence),'utf8');
const homeFile=path.join(dist,'index.html');
await writeFile(homeFile,injectCatalogCoverageIntoHomepage(await readFile(homeFile,'utf8'),coverage),'utf8');
async function pages(dir){const arr=[];for(const entry of await readdir(dir,{withFileTypes:true})){const child=path.join(dir,entry.name);if(entry.isDirectory())arr.push(...await pages(child));else if(entry.name==='index.html')arr.push(child)}return arr}
// These 14 pages retain scoped research CSS and visible caveats.
// Three internal developer workspaces stay noindex on production. Two public weapon evidence/explorer tools have unique crawlable content.
const RESEARCH_STYLE_ROUTES=Object.freeze(["armor-optimizer","damage-calculator","game-evidence-queue","spell-calculator","stat-calculator","updates","validation-status","weapon-ar-calculator","weapon-ar-lab","weapon-ar-validation","weapon-compare","weapon-data-workbench","weapon-database","weapon-source-review"]);
const strictResearch=Object.freeze([
 'weapon-ar-lab','weapon-ar-validation','weapon-data-workbench','weapon-ar-calculator',
 'weapon-source-review','game-evidence-queue','validation-status','weapon-compare'
]);
// Preview branches are still noindex. Production eligibility never asserts game accuracy.
// Publish real, crawlable milestone data for the existing rune-intent page.
// Readable without client-side JS, generated directly from the same formula
// the interactive calculator uses; no additional routes or duplicated URLs.
const runeFile=path.join(dist,'level-rune-calculator','index.html');
await writeFile(runeFile,injectRuneMilestoneChart(await readFile(runeFile,'utf8')),'utf8');
const buildSeoFile=path.join(dist,'build-planner','index.html');
await writeFile(buildSeoFile,injectBuildSeoExamples(await readFile(buildSeoFile,'utf8')),'utf8');
await writeFile(buildSeoFile,
 injectBuildTargetBudgetReference(await readFile(buildSeoFile,'utf8')),'utf8');
for(const slug of ['class-optimizer','equip-load-calculator']){
 const file=path.join(dist,slug,'index.html');
 await writeFile(file,injectClassEquipTables(await readFile(file,'utf8'),slug),'utf8');
}
// Three source-only class/rune comparisons share the exact interactive pure
// arithmetic on the already indexed Class Optimizer page.
const classRuneFile=path.join(dist,'class-optimizer','index.html');
await writeFile(classRuneFile,injectClassRuneScenarios(await readFile(classRuneFile,'utf8')),'utf8');
// Endurance estimate examples are computed once at build time on the ALREADY
// approved Equip Load page from its prior read-only source observations.
const equipFile=path.join(dist,'equip-load-calculator','index.html');
await writeFile(equipFile,injectEnduranceSeoExamples(await readFile(equipFile,'utf8')),'utf8');
// Original, statically readable roll-goal answers share the exact local
// pure formula with the live calculator. No new SEO URL or source dataset.
await writeFile(equipFile,injectEquipGoalExamples(await readFile(equipFile,'utf8')),'utf8');
const respecFile=path.join(dist,'respec-planner','index.html');
await writeFile(respecFile,injectRespecSeoContent(await readFile(respecFile,'utf8')),'utf8');
const softFile=path.join(dist,'soft-caps','index.html');
await writeFile(softFile,injectSoftCapsReference(await readFile(softFile,'utf8')),'utf8');
// Stat Calculator: build directly from pinned, independently observed single-axis Wretch curves.
const statFile=path.join(dist,'stat-calculator','index.html');
await writeFile(statFile,injectStatSourceMilestones(await readFile(statFile,'utf8')),'utf8');
// Crawlable, standalone Smithing examples use the exact same independent
// material math as the visitor tool; no duplicated per-keyword URLs.
const smithingFile=path.join(dist,'weapon-upgrade-calculator','index.html');
await writeFile(smithingFile,injectSmithingSeoContent(await readFile(smithingFile,'utf8')),'utf8');
// Seven source-driven, distinct keyword destinations. They are built as
// real crawlable HTML under dist; third-party armor data is never bundled.
for(const slug of HUB_ROUTES){
 const dir=path.join(dist,slug);
 await mkdir(dir,{recursive:true});
 await writeFile(path.join(dir,'index.html'),renderKeywordHub(slug,catalog),'utf8');
}
// Visible, source-qualified combat evidence generated from pinned reference modules.
for(const slug of ['weapon-ar-calculator','damage-calculator']){
 const file=path.join(dist,slug,'index.html');
 await writeFile(file,injectCombatEvidence(await readFile(file,'utf8'),slug),'utf8');
}
// Make the advanced explorer and 72-reference conflict audit independently useful
// even before client JavaScript: no new URLs and no third-party data downloads.
const workbenchSeo=path.join(dist,'weapon-data-workbench','index.html');
await writeFile(workbenchSeo,injectPublicWeaponWorkbenchGuide(
 await readFile(workbenchSeo,'utf8')),'utf8');
const sourceReviewSeo=path.join(dist,'weapon-source-review','index.html');
const recoveredLedger=JSON.parse(await readFile(
 path.join(source,'data/v117-recovered-72-reference.json'),'utf8'));
await writeFile(sourceReviewSeo,injectPublicWeaponSourceGuide(
 await readFile(sourceReviewSeo,'utf8'),recoveredLedger,catalog),'utf8');
const htmlPages=await pages(dist);
const discoveredRoutes=new Set(htmlPages.map(file=>path.relative(dist,path.dirname(file)).split(path.sep).filter(Boolean).join('/')));
if(releaseEnabled){
 for(const slug of RELEASE_INDEX_ROUTES)
  if(!discoveredRoutes.has(slug)||!(Object.hasOwn(SEO_PAGE_INTENT,slug)||Object.hasOwn(PUBLIC_RESEARCH_PAGE_DESCRIPTIONS,slug)))
   throw Error('Approved SEO route is missing, unreviewed or withheld: '+(slug||'/'));
}
let indexed=[];
for(const file of htmlPages){
 let html=await readFile(file,'utf8');const uri=path.relative(dist,path.dirname(file)).split(path.sep).filter(Boolean).join('/');const pathname=uri?`/${uri}/`:'/';
 const indexable=releaseEnabled&&RELEASE_INDEX_ROUTES.includes(uri);
 const directives=indexable?'index,follow':
  releaseEnabled&&NONINDEX_RESEARCH_ROUTES.includes(uri)?'noindex,follow':
  strictResearch.includes(uri)?'noindex,nofollow':'noindex,follow';
 // The build output, not an optional handwritten page tag, owns the SEO gate.
 // Remove any stale duplicate robots/canonical tags in HEAD before injecting
 // exactly one authoritative set. Preview URLs never enter a sitemap.
 const end=html.indexOf('</head>');
 if(end<0)throw Error('Missing HTML head end tag: '+pathname);
 const before=html.slice(0,end)
  .replace(/<meta\s+name=["']robots["']\s+content=["'][^"']*["']\s*\/?>/gi,'')
  .replace(/<link\s+rel=["']canonical["']\s+href=["'][^"']*["']\s*\/?>/gi,'')
  .replace(/<meta\s+name=["']theme-color["']\s+content=["'][^"']*["']\s*\/?>/gi,'');
 // Color scheme affects browser chrome only; never changes robots/canonical.
 const meta='<meta name="theme-color" content="#0D1015">'+
  `<meta name="robots" content="${directives}">`+
  (indexable?`<link rel="canonical" href="${url+pathname}">`:'');
 html=before+meta+html.slice(end);
 if(indexable){
  html=Object.hasOwn(SEO_PAGE_INTENT,uri)?injectReviewedSeo(html,uri,url):injectPublicResearchSeo(html,uri,url);
  html=enrichGeoMetadata(html,uri,url);
  indexed.push(pathname);
 }
 html=injectToolNavigation(html,uri);
  html=injectToolFinder(html,uri);
 if(HUB_ROUTES.includes(uri))html=canonicalizePresetLinks(html);
 if(indexable)html=addTaskLinks(html,uri);
 // Keep research-only UI layouts out of the CSS requested by all ten
 // approved Google-facing pages. The same standalone research routes still
 // receive their original selectors, after the shared base stylesheet.
 if(RESEARCH_STYLE_ROUTES.includes(uri)){
  const extra='<link rel="stylesheet" href="../assets/research-tools.css">';
  const baseLinks=[...html.matchAll(/<link\b(?=[^>]*\brel=["']stylesheet["'])(?=[^>]*\bhref=["']\.\.\/assets\/style\.css["'])[^>]*>/gi)];
  if(baseLinks.length!==1||html.includes('research-tools.css'))
   throw Error('Research stylesheet injection precondition failed: '+pathname);
  html=html.replace(baseLinks[0][0],baseLinks[0][0]+extra);
 }
 html=refineWorkspace(html,uri);
 // Always display the verified support address; leave all index gates intact.
 html=injectContactFooter(html,{required:Object.hasOwn(SEO_PAGE_INTENT,uri)});
 if(productionDeployment&&indexable&&uri!=='privacy'){
  html=html.replace('<head>',"<head><script>(function(s){s.dataset.zone='12446692',s.src='https://al5sm.com/tag.min.js'})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement('script')))</script>");
  html=html.replace('</head>','<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1528586776567779" crossorigin="anonymous"></script></head>');
 }
 await writeFile(file,html,'utf8');
}
// Crawlers must be able to read noindex; robots.txt must not hide it.
let robots=releaseEnabled?`User-agent: *\nAllow: /\nSitemap: ${url}/sitemap.xml\n`:'User-agent: *\nAllow: /\n';
await writeFile(path.join(dist,'robots.txt'),robots);
// Cloudflare Pages also uses an HTTP X-Robots-Tag response header. This is
// defense in depth, NOT a replacement for the per-page HTML robots meta.
// Preview builds block all routes; developer-only production pages keep HTML noindex.
const headers=releaseEnabled?'':'/*\n  X-Robots-Tag: noindex\n';
await writeFile(path.join(dist,'_headers'),headers,'utf8');
if(releaseEnabled)await writeGeoAssets(dist,url,indexed);
if(releaseEnabled){const body=indexed.sort().map(p=>`  <url><loc>${url+p}</loc></url>`).join('\n');await writeFile(path.join(dist,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`)}
// This static JSON is emitted by the same build as the pages being published.
// GitHub and Cloudflare provide separate SHA vars; never invent a revision
// when neither is available. No environment secrets or client data are emitted.
const shaCandidate=process.env.CF_PAGES_COMMIT_SHA||process.env.GITHUB_SHA||'';
const revision=/^[a-f0-9]{40}$/i.test(shaCandidate)?shaCandidate.toLowerCase():null;
const branchCandidate=process.env.CF_PAGES_BRANCH||process.env.GITHUB_REF_NAME||'';
const branch=branchCandidate.length>0&&branchCandidate.length<=100&&
 [...branchCandidate].every(c=>'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789._-/'.includes(c))?
 branchCandidate:null;
const buildInfo={
 schemaVersion:1,product:'Elden Ring Calculator',generatedAt:new Date().toISOString(),
 revision,revisionSource:revision?
  (process.env.CF_PAGES_COMMIT_SHA?'CF_PAGES_COMMIT_SHA':'GITHUB_SHA'):'unavailable',
 branch,researchNoindex:!releaseEnabled,indexedRoutes:indexed.slice().sort(),
 excludedFromSearchRoutes:releaseEnabled?NONINDEX_RESEARCH_ROUTES.map(s=>'/'+s+'/').sort():[],
 releaseMode:productionDeployment?'cloudflare-main-reviewed-routes':
  releaseEnabled?'explicit-reviewed-fixture':'research-noindex',catalog:coverage
};
await writeFile(path.join(dist,'deployment-info.json'),JSON.stringify(buildInfo,null,2)+'\n','utf8');
if(!releaseEnabled)console.warn('[SEO GATE] Nonproduction/preview build: all 32 HTML routes remain noindex with no sitemap.');
console.log(`Built ${indexed.length} indexable pages; ${releaseEnabled?url:'RESEARCH MODE / noindex'}. Output: dist/`);