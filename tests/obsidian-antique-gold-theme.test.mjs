import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const css=read('public/assets/style.css');
const equip=read('public/assets/build-loadout.css');
const favicon=read('public/favicon.svg');
const build=read('scripts/build.mjs');
const root=/^:root\{([^}]+)\}/.exec(css)?.[1];
assert.ok(root,'Theme variables must be declared at the beginning of style.css');
const token=name=>{
 const found=root.match(new RegExp('(?:^|;)'+name+':(#[0-9a-fA-F]{6})(?:;|$)'));
 assert.ok(found,'Missing root color token '+name);return found[1].toUpperCase();
};
const linear=x=>x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4;
const luminance=hex=>{
 const n=parseInt(hex.slice(1),16);
 return [n>>16,(n>>8)&255,n&255].map(v=>linear(v/255))
  .reduce((acc,v,i)=>acc+v*[0.2126,0.7152,0.0722][i],0);
};
const contrast=(a,b)=>{
 const aa=luminance(a),bb=luminance(b);
 return (Math.max(aa,bb)+.05)/(Math.min(aa,bb)+.05);
};

test('one canonical obsidian palette and readable semantic tokens',()=>{
 assert.equal(token('--bg'),'#0D1015');
 assert.equal(token('--panel'),'#191D22');
 assert.equal(token('--line'),'#3B4042');
 assert.equal(token('--text'),'#F4ECDD');
 assert.equal(token('--muted'),'#ABB3AF');
 assert.equal(token('--gold'),'#D6B678');
 assert.equal(token('--accent'),'#83BA9D');
 assert.equal(token('--danger'),'#E18C84');
 for(const [text,bg] of [
  ['--text','--bg'],['--text','--panel'],['--muted','--panel'],
  ['--muted','--bg'],['--gold','--bg'],['--gold','--panel'],
  ['--accent','--panel'],['--danger','--panel']
 ]){
  assert.ok(contrast(token(text),token(bg))>=4.5,
   'WCAG AA normal-text contrast missing for '+text+' on '+bg+
   ': '+contrast(token(text),token(bg)).toFixed(2));
 }
 assert.ok(contrast('#15171A',token('--gold'))>=4.5,'Primary CTA ink must be readable');
 assert.equal((css.match(/--bg:/g)||[]).length,1,'No competing root background declaration');
 assert.equal((css.match(/--gold:/g)||[]).length,1,'No competing root brand gold declaration');
});

test('site-wide palette covers all high-traffic surfaces and preserves semantic states',()=>{
 const block=css.slice(css.indexOf('/* OBSIDIAN / ANTIQUE GOLD'));
 assert.ok(block.startsWith('/* OBSIDIAN / ANTIQUE GOLD'));
 for(const key of [
  '.site-header{','.site-footer{','.panel{',
  'main .tool-layout>.panel.results','main .feedback.bad',
  'main :is(.field,.stat-field) :is(input,select)',
  'body[data-page="home"] .tool-card',
  'body[data-page="build"] .build-inline-preview',
  'body[data-page="home"] .home-intent-grid>div',
  '.seo-breadcrumb a'
 ])assert.ok(block.includes(key),'Missing color normalization for '+key);
 assert.match(block,/main \.feedback\.bad[^}]*var\(--danger\)/);
 assert.match(block,/\.status-dot\{background:var\(--accent\)/);
 assert.equal((block.match(/@keyframes/g)||[]).length,0,'Final recolor must not introduce any animation');
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
 assert.match(equip,/\.build-loadout-panel\{[^}]*#242723/);
 assert.match(equip,/#build-loadout-status\[data-state=error\]\{color:var\(--danger\)\}/);
 assert.match(favicon,/fill="#0D1015"/);
 assert.match(favicon,/stroke="#D6B678"/);
 assert.match(build,/meta name="theme-color" content="#0D1015"/);
});
