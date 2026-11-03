import test from 'node:test';
import assert from 'node:assert/strict';
import {INDEX_PATHS,auditLiveSeo} from '../scripts/audit-live-seo.mjs';

const origin='https://eldenringcalculator.com';
const docs=INDEX_PATHS.map(path=>origin+path);
const textResponse=(body,status=200,headers={})=>new Response(body,{status,headers});
function fixture({badSitemap=false,badCanonical=false,bad404=false,unindex=false}={}){
 const visited=[];
 const fetchFn=async(url,options)=>{
  visited.push(url);
  assert.equal(options.redirect,'manual');
  const u=new URL(url),slug=u.pathname;
  if(u.hostname==='www.eldenringcalculator.com')
   return textResponse('',301,{location:origin+'/'});
  if(u.hostname==='elden-ring-5i9.pages.dev')
   return textResponse('<link rel="canonical" href="'+origin+slug+'">');
  if(slug==='/robots.txt')
   return textResponse('User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n');
  if(slug==='/sitemap.xml')
   return textResponse('<urlset>'+docs.slice(badSitemap?1:0)
    .map(x=>'<url><loc>'+x+'</loc></url>').join('')+'</urlset>');
  if(slug.includes('seo-audit-known-missing-route'))
   return textResponse('<h1>Not found</h1>',bad404?200:404);
  if(slug==='/weapon-ar-calculator/'||slug==='/damage-calculator/')
   return textResponse('<html><head><meta name="robots" content="'+(unindex?'index,follow':'noindex,nofollow')+'"></head></html>',
    200,{'x-robots-tag':'noindex'});
  if(!INDEX_PATHS.includes(slug))throw Error('Unexpected fetch '+url);
  const canonical=badCanonical&&slug==='/build-planner/'?origin+'/wrong/':origin+slug;
  const graph=[
   {'@type':'WebSite',name:'Elden Ring Calculator',url:origin+'/'},
   {'@type':'WebPage',name:'Elden Ring tool page',url:canonical}
  ];
  if(slug!=='/')graph.push({'@type':'BreadcrumbList',itemListElement:[
   {'@type':'ListItem',position:1,item:origin+'/'},
   {'@type':'ListItem',position:2,item:canonical}
  ]});
  const html='<html lang="en"><head><title>Elden Ring Reviewed Calculator Guide</title>'+
   '<meta name="robots" content="index,follow">'+
   '<link rel="canonical" href="'+canonical+'">'+
   '<meta property="og:url" content="'+canonical+'">'+
   '<script type="application/ld+json">'+
   JSON.stringify({'@context':'https://schema.org','@graph':graph})+
   '</script></head><body><main>'+(slug==='/'?'':'<nav aria-label="Breadcrumb">Tool</nav>')+
   '<h1>Elden Ring Calculator</h1></main></body></html>';
  return textResponse(html);
 };
 return{fetchFn,visited};
}

test('live audit verifies 10 indexable canonicals, research noindex, sitemap, robots and true 404',async()=>{
 const {fetchFn,visited}=fixture();
 const report=await auditLiveSeo({fetchFn});
 assert.equal(report.passed,true,report.errors.join('; '));
 assert.equal(report.reviewedPages.length,10);
 assert.equal(report.researchPages.length,2);
 assert.deepEqual(report.checks,{robots:true,sitemap:true,notFound:true});
 assert.equal(report.warnings.length,1,'Alias 200 should be disclosed, not make indexed pages fail');
 assert.match(report.warnings[0],/pages.dev still serves HTTP 200/);
 assert.equal(visited.length,17,'ten reviewed, two lab, robots, sitemap, 404, aliases');
 assert.ok(report.note.includes('GSC'));
});

test('sitemap disagreement, wrong page canonical and soft 404 independently block deployment readiness',async()=>{
 for(const bad of [{badSitemap:true},{badCanonical:true},{bad404:true},{unindex:true}]){
  const {fetchFn}=fixture(bad);
  const report=await auditLiveSeo({fetchFn,includeAliasChecks:false});
  assert.equal(report.passed,false,JSON.stringify(bad));
  assert.ok(report.errors.length>0,JSON.stringify(bad));
 }
});

test('unavailable optional www is a warning; main pages continue to pass',async()=>{
 const {fetchFn:raw}=fixture();
 const fetchFn=async(url,options)=>{
  if(url.startsWith('https://www.'))throw new Error('DNS not configured');
  return raw(url,options);
 };
 const r=await auditLiveSeo({fetchFn});
 assert.equal(r.passed,true);
 assert.match(r.warnings.join(' '),/www hostname could not be fetched/);
});

test('the live audit is read-only, manual and cannot claim GSC results',async()=>{
 const {fetchFn,visited}=fixture();
 const report=await auditLiveSeo({fetchFn,includeAliasChecks:false});
 assert.equal(report.passed,true);
 assert.equal(visited.length,15);
 assert.ok(!JSON.stringify(report).includes('rankings found'));
});
