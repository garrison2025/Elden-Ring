// Derive evidence only from the ordinary UA responses of the existing production audit.
export function pageEvidence(origin,route,status,body,robots){
 const page={route,http_status:status,final_url:origin+route};
 if(status!==200)return page;
 const matches=re=>[...body.matchAll(re)].map(x=>x[1]);
 page.canonical=matches(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/gi);
 page.robots_meta=matches(/<meta\b[^>]*name="(?:robots|googlebot)"[^>]*content="([^"]*)"/gi);
 if(robots)page.robots_meta.push(robots);
 const title=matches(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)[0];if(title!==undefined)page.title=title.trim();
 return page;
}
export function seoEvidence(origin,revision,expected,passed,pages,listed){
 const observations=[...pages.values()].map(p=>({...p,sitemap_listed:listed===null?null:listed.has(origin+p.route)}));
 const complete=listed!==null&&observations.length===listed.size&&observations.every(p=>p.http_status===200&&p.sitemap_listed&&p.canonical?.length===1&&p.canonical[0]===origin+p.route&&!p.robots_meta.some(x=>/\bnoindex\b/i.test(x)));
 return {kind:'seo-live',production:origin,status:!passed?'FAIL':expected&&expected===revision&&complete&&observations.length?'PASS':'PARTIAL',revision,pages:observations,scope:'Existing ordinary-UA production observations only; not verified bot access or indexation'};
}
