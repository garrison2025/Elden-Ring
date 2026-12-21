import {writeFile} from 'node:fs/promises';
import path from 'node:path';
import {deflateSync} from 'node:zlib';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const tasks={
 '':['Find the right calculator for your task','Plan eight attributes, budget levels and compare weapon or damage references.','build-planner','weapon-ar-calculator','damage-calculator','level-rune-calculator'],
 'build-planner':['How do I compare a character build?','Set the starting class and eight attributes; level equals origin level plus points allocated above origin minimums. Compare a second plan at the same target level before comparing weapons. Equipment and damage are separate calculations.','weapon-ar-calculator','class-optimizer','equip-load-calculator','damage-calculator'],
 'weapon-ar-calculator':['What is the difference between attack rating and damage?','Attack rating (AR) is nominal weapon attack power, not damage dealt to a target. Compare identical attribute, affinity, reinforcement and handedness inputs. The pinned v1.17 calculation and published 1.17.3 reference values have different verification boundaries.','weapon-compare','damage-calculator','build-planner','validation-status'],
 'damage-calculator':['How do enemy defenses affect weapon damage?','Nominal attack rating alone cannot determine damage. Enter the attack action or motion value, damage-type defense and negation; compare the same target with one input changed. The published four-action reference on this page is a scoped website comparison, not a current-game guarantee.','weapon-ar-calculator','weapon-compare','build-planner','validation-status'],
 'level-rune-calculator':['How do I budget runes for a target level?','Use the current and target level; add the cost of each individual level. The milestone chart and calculator use the same local arithmetic.','build-planner','class-optimizer'],
 'armor-optimizer':['How do I compare armor under a weight limit?','Lock the required slots, enter the maximum weight and choose a Poise or defense objective. Source coverage limits still apply.','equip-load-calculator','armor'],
 'spell-scaling-calculator':['How do I compare Sacred Seal scaling?','Compare two observed Incant Scaling readings or explicitly load the version-scoped source model. Scaling is not final damage.','spells','build-planner','spell-calculator']
};
const label=s=>({'weapon-ar-calculator':'Weapon AR Calculator','level-rune-calculator':'Level & Rune Calculator','weapon-compare':'Weapon Comparison','validation-status':'Accuracy & Sources'}[s]) || s.split('-').map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
export function addTaskLinks(html,slug){
 const task=tasks[slug];if(!task)return html;
 const [question,answer,...links]=task;
 const panel='<section class="panel info prose" id="geo-task-answer"><h2>'+esc(question)+'</h2><p>'+esc(answer)+'</p><p>Related tools: '+links.map(s=>'<a href="/'+s+'/">'+esc(label(s))+'</a>').join(' · ')+'</p></section>';
 if(!html.includes('</main>'))throw Error('Missing main for GEO answer');
 return html.replace('</main>',panel+'</main>');
}
export function canonicalizePresetLinks(html){
 return html.replace(/href="(\.\.\/(?:build-planner|weapon-database)\/)(\?[^"]+)"/g,(_,clean,query)=>'href="'+clean+'" data-state-href="'+clean+query+'"');
}
export function enrichGeoMetadata(html,slug,origin){
 const match=html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
 if(!match)throw Error('Missing public schema');
 const obj=JSON.parse(match[1]),graph=obj['@graph'],site=graph.find(x=>x['@type']==='WebSite');
 if(!site)throw Error('Missing WebSite');
 const brand=origin+'/#operator';
 site.publisher={'@id':brand};
 graph.push({'@type':'Organization','@id':brand,name:'Elden Ring Calculator',url:origin+'/',email:'contact@eldenringcalculator.com',description:'Independent fan-made browser tools; not affiliated with the game publisher.'});
 const page=graph.find(x=>x['@type']==='WebPage');page.publisher={'@id':brand};
 const tools=['armor-optimizer','damage-calculator','spell-calculator','stat-calculator','weapon-ar-calculator','weapon-compare','weapon-data-workbench','spell-scaling-calculator'];
 if(tools.includes(slug)&&!graph.some(x=>x['@type']==='WebApplication'))graph.push({'@type':'WebApplication','@id':page.url+'#tool',name:page.name,url:page.url,description:page.description,applicationCategory:'GameApplication',operatingSystem:'Any modern web browser',browserRequirements:'JavaScript enabled',isAccessibleForFree:true,offers:{'@type':'Offer',price:'0',priceCurrency:'USD'},mainEntityOfPage:{'@id':page['@id']},publisher:{'@id':brand}});
 for(const app of graph.filter(x=>x['@type']==='WebApplication'))app.publisher={'@id':brand};
 const json=JSON.stringify(obj).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
 return html.replace(match[0],'<script type="application/ld+json">'+json+'</script>').replace('<meta name="twitter:card" content="summary">','<meta name="twitter:card" content="summary_large_image"><meta property="og:image" content="'+esc(origin+'/assets/share-card.png')+'"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Elden Ring Calculator — independent browser tools">');
}
// Original, dependency-free geometric share card, with no official game art.
export function makeShareCard(){
 const w=1200,h=630,stride=w*3+1,pixels=Buffer.alloc(stride*h);
 function rect(x,y,ww,hh,r,g,b){for(let yy=Math.max(0,y);yy<Math.min(h,y+hh);yy++)for(let xx=Math.max(0,x);xx<Math.min(w,x+ww);xx++){let p=yy*stride+1+xx*3;pixels[p]=r;pixels[p+1]=g;pixels[p+2]=b;}}
 rect(0,0,w,h,13,16,21);rect(32,32,1136,566,28,34,43);rect(44,44,1112,542,13,16,21);rect(68,68,1064,4,216,181,112);
 const glyph={A:'01110100011000111111100011000110001',B:'11110100011000111110100011000111110',C:'01111100001000010000100001000001111',D:'11110100011000110001100011000111110',E:'11111100001000011110100001000011111',F:'11111100001000011110100001000010000',G:'01111100001000010111100011000101111',I:'11111001000010000100001000010011111',L:'10000100001000010000100001000011111',N:'10001110011010110011100011000110001',O:'01110100011000110001100011000101110',R:'11110100011000111110101001001010001',S:'01111100001000001110000010000111110',T:'11111001000010000100001000010000100',U:'10001100011000110001100011000101110',V:'10001100011000110001100010101000100',W:'10001100011000110101101011101110001',' ':'00000000000000000000000000000000000'};
 function lettering(str,x,y,scale,color){for(const ch of str){const g=glyph[ch]||glyph[' '];for(let j=0;j<35;j++)if(g[j]==='1')rect(x+(j%5)*scale,y+Math.floor(j/5)*scale,scale-1,scale-1,...color);x+=6*scale;}}
 lettering('ELDEN RING',86,145,12,[238,234,218]);lettering('CALCULATOR',86,245,12,[216,181,112]);lettering('BUILD  RUNES  AR',88,410,5,[178,190,201]);rect(87,472,740,2,80,89,99);
 for(let i=0;i<6;i++){rect(850+i*42,430-i*44,26,110+i*44,216,181,112);}
 function crc(buf){let c=0xffffffff;for(const b of buf){c^=b;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
 function chunk(type,data){const t=Buffer.from(type),n=Buffer.alloc(4),c=Buffer.alloc(4);n.writeUInt32BE(data.length);c.writeUInt32BE(crc(Buffer.concat([t,data])));return Buffer.concat([n,t,data,c]);}
 const hdr=Buffer.alloc(13);hdr.writeUInt32BE(w);hdr.writeUInt32BE(h,4);hdr[8]=8;hdr[9]=2;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hdr),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]);
}
export async function writeGeoAssets(dist,origin,urls){
 const indexed=new Set(urls);
 const routes=Object.keys(tasks).filter(s=>indexed.has(s?'/'+s+'/':'/'));
 const lines=['# Elden Ring Calculator','','> Independent, free, browser-based Elden Ring tools. Community source references are not independently certified current-game values.','','## Core tools',...routes.map(s=>'- ['+(s?label(s):'Home')+']('+origin+(s?'/'+s+'/':'/')+'): '+tasks[s][1]),'','## Evidence and contact','- [Accuracy and source record]('+origin+'/validation-status/)','- [Updates]('+origin+'/updates/)','- [About]('+origin+'/about/)','- [Privacy]('+origin+'/privacy/)','- Contact: contact@eldenringcalculator.com'];
 await writeFile(path.join(dist,'llms.txt'),lines.join('\n')+'\n');
 await writeFile(path.join(dist,'assets','share-card.png'),makeShareCard());
}
