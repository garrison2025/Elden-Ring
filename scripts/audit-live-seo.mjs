/**
 * Live production SEO smoke. Run on demand AFTER deployment:
 *   npm run audit:live-seo
 * Zero APIs/keys, read-only HTTP requests, no GSC/index/ranking claims.
 *
 * Purpose: catch CDN/DNS/Cloudflare routing failures which static dist
 * verification can never see. www and legacy Pages hosts are informational.
 */
const SITE='https://eldenringcalculator.com';
const OLD_PAGES='https://elden-ring-5i9.pages.dev';
export const INDEX_PATHS=Object.freeze([
 '/','/about/','/build-planner/','/class-optimizer/','/equip-load-calculator/',
 '/level-rune-calculator/','/privacy/','/respec-planner/','/soft-caps/',
 '/weapon-upgrade-calculator/'
]);
const LAB_PATHS=Object.freeze(['/weapon-ar-calculator/','/damage-calculator/']);
const matchAll=(body,re)=>[...body.matchAll(re)].map(m=>m[1]);
const meta=(html,name)=>[...html.matchAll(/<meta\s+name=["']([^"']+)["']\s+content=["']([^"']+)["']/gi)].filter(m=>m[1].toLowerCase()===name.toLowerCase()).map(m=>m[2]);
const canonical=html=>matchAll(html,/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/gi);
const ogUrl=html=>matchAll(html,/<meta\s+property=["']og:url["']\s+content=["']([^"']+)["']/gi);
const jsonLd=html=>matchAll(html,/<script\s+type=["']application\/ld\+json["']>([\s\S]*?)<\/script>/gi);
const normalize=s=>String(s||'').trim();
const unique=(arr,target)=>arr.length===1&&normalize(arr[0])===target;
const compare=(actual,expected)=>JSON.stringify(actual.slice().sort())===JSON.stringify(expected.slice().sort());

export async function auditLiveSeo({
 fetchFn=fetch,origin=SITE,oldPagesOrigin=OLD_PAGES,timeoutMs=12000,
 includeAliasChecks=true
}={}){
 if(!/^https:\/\/[a-z0-9.-]+$/i.test(origin)||origin.endsWith('/'))
  throw new TypeError('Live SEO origin must be a plain HTTPS hostname');
 if(typeof fetchFn!=='function')throw new TypeError('Expected fetch function');
 const report={origin,reviewedPages:[],researchPages:[],
  errors:[],warnings:[],checks:{robots:false,sitemap:false,notFound:false},
  note:'HTTP/HTML technical audit only. Google indexing, rankings, GSC data and CWV are not measured.'};
 async function request(path,host=origin){
  const url=host+path;
  try{
   const response=await fetchFn(url,{redirect:'manual',signal:AbortSignal.timeout(timeoutMs),
    headers:{'accept':'text/html, application/xml, text/plain;q=0.9'}});
   const body=await response.text();
   return{url,status:response.status,body,location:response.headers.get('location')||'',
    xRobots:response.headers.get('x-robots-tag')||''};
  }catch(err){return{url,status:0,body:'',location:'',xRobots:'',error:String(err?.message||err)}}
 }
 const checked=await Promise.all([
  request('/robots.txt'),request('/sitemap.xml'),
  ...INDEX_PATHS.map(x=>request(x)),
  ...LAB_PATHS.map(x=>request(x)),
  request('/seo-audit-known-missing-route-20261103/'),
  ...(includeAliasChecks?[
   request('/build-planner/',oldPagesOrigin),
   request('/','https://www.eldenringcalculator.com')
  ]:[])
 ]);
 const [robots,sitemap]=checked;
 if(robots.status!==200||!/User-agent:\s*\*/i.test(robots.body)||
    !/Allow:\s*\//i.test(robots.body)||
    !robots.body.includes('Sitemap: '+origin+'/sitemap.xml'))
  report.errors.push('Live robots.txt is missing, blocks crawlers, or advertises the wrong sitemap');
 else report.checks.robots=true;

 const urls=matchAll(sitemap.body,/<loc>([^<]+)<\/loc>/g);
 if(sitemap.status!==200||!compare(urls,INDEX_PATHS.map(x=>origin+x)))
  report.errors.push('Live sitemap.xml is not exactly the approved 10 canonical URLs');
 else report.checks.sitemap=true;

 const pageOffset=2;
 for(let i=0;i<INDEX_PATHS.length;i++){
  const path=INDEX_PATHS[i],page=checked[pageOffset+i],wanted=origin+path;
  const issues=[];
  if(page.status!==200)issues.push('HTTP '+page.status);
  if(!unique(canonical(page.body),wanted))issues.push('self canonical');
  if(!unique(ogUrl(page.body),wanted))issues.push('og:url');
  if(!unique(meta(page.body,'robots'),'index,follow'))issues.push('robots index,follow');
  if(/\bnoindex\b/i.test(page.xRobots))issues.push('X-Robots-Tag noindex');
  const titles=matchAll(page.body,/<title>([^<]+)<\/title>/gi);
  if(titles.length!==1||titles[0].trim().length<20)issues.push('one descriptive title');
  const graphs=jsonLd(page.body);
  if(graphs.length!==1)issues.push('one JSON-LD graph');
  else try{
   const graph=JSON.parse(graphs[0])['@graph'];
   const web=graph?.find(x=>x['@type']==='WebPage');
   const site=graph?.find(x=>x['@type']==='WebSite');
   if(web?.url!==wanted)issues.push('WebPage URL parity');
   if(site?.name!=='Elden Ring Calculator'||site?.url!==origin+'/')issues.push('WebSite branding');
   if(path==='/'){
    if(graph?.some(x=>x['@type']==='BreadcrumbList'))issues.push('homepage breadcrumb');
   }else{
    const crumb=graph?.find(x=>x['@type']==='BreadcrumbList');
    if(crumb?.itemListElement?.[1]?.item!==wanted||
     !page.body.includes('aria-label="Breadcrumb"'))
     issues.push('breadcrumb URL and visible HTML');
   }
  }catch{issues.push('parseable JSON-LD')}
  if(issues.length)report.errors.push(path+': '+issues.join(', '));
  report.reviewedPages.push({path,status:page.status,pass:issues.length===0});
 }
 const researchOffset=pageOffset+INDEX_PATHS.length;
 for(let i=0;i<LAB_PATHS.length;i++){
  const path=LAB_PATHS[i],page=checked[researchOffset+i];
  const pass=page.status===200&&
   meta(page.body,'robots').length===1&&
   meta(page.body,'robots')[0].startsWith('noindex')&&
   canonical(page.body).length===0;
  if(!pass)report.errors.push(path+': research noindex/canonical or HTTP status changed');
  report.researchPages.push({path,status:page.status,pass});
 }
 const notFound=checked[researchOffset+LAB_PATHS.length];
 if(notFound.status!==404)report.errors.push('Missing route returns '+notFound.status+' rather than HTTP 404 (soft 404 risk)');
 else report.checks.notFound=true;

 if(includeAliasChecks){
  const old=checked.at(-2);
  if([301,308].includes(old.status)){
   const goal=origin+'/build-planner/';
   if(!old.location.startsWith(goal))
    report.warnings.push('Old pages.dev redirected, but target differs from the canonical path');
  }else if(old.status===200&&unique(canonical(old.body),origin+'/build-planner/'))
   report.warnings.push('Old pages.dev still serves HTTP 200: canonical is correct, but a host-specific 301 is a stronger migration signal');
  else report.warnings.push('Old pages.dev redirect/canonical needs manual review (HTTP '+old.status+')');
  const www=checked.at(-1);
  if(www.status===0)report.warnings.push('www hostname could not be fetched: configure only if visitors use www');
  else if([301,308].includes(www.status)){
   if(!www.location.startsWith(origin+'/'))
    report.warnings.push('www hostname redirect target is not the canonical apex');
  }else if(www.status===200)
   report.warnings.push('www hostname serves separate HTTP 200 content: prefer 301 to apex');
  else report.warnings.push('www hostname returned HTTP '+www.status+'; check DNS/TLS if serving www');
 }
 report.passed=report.errors.length===0;
 return report;
}

if(process.argv[1]&&process.argv[1].endsWith('/audit-live-seo.mjs')){
 auditLiveSeo().then(report=>{
  console.log(JSON.stringify(report,null,2));
  if(!report.passed)process.exitCode=1;
 }).catch(err=>{console.error(err);process.exitCode=1});
}
