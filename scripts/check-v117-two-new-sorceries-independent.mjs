#!/usr/bin/env node
/** Independently compute newly measured 8 site cases using pinned catalyst graph.
 * Reproduce actual same-input reference UI via distinct source coefficients.
 */
import {downloadV117Source} from '../public/src/upstream-regulation-v117.mjs';
import {calculatePinnedV117SimpleSorceryMagic,V117_SIMPLE_SORCERIES}
 from '../public/src/v117-spell-scaling-engine.mjs';
import {V117_TWO_NEW_SORCERIES_DOUBLE_SITE} from '../public/src/v117-two-new-sorceries-direct.mjs';
const root=JSON.parse((await downloadV117Source(fetch)).text);
const all=[];
for(const s of V117_TWO_NEW_SORCERIES_DOUBLE_SITE){
 if(V117_SIMPLE_SORCERIES[s.spell].magic!==s.coefficient||
    V117_SIMPLE_SORCERIES[s.spell].chargedMagic!==s.chargedCoefficient)
   throw Error('Independent attack coefficient changed: '+s.spell);
 for(const row of s.rows){
  for(const charged of [false,true]){
   const actual=charged?row.chargedMagic:row.magic;
   const calc=calculatePinnedV117SimpleSorceryMagic(root,{spell:s.spell,
    charged,staff:"Astrologer's Staff",reinforcement:25,strength:10,
    intelligence:row.int,defense:0,negation:0});
   if(calc.damage!==actual||calc.referenceCompared?.publicSiteMagic!==actual||
      calc.status!=='INDEPENDENT_MODEL_MATCHES_TARNISHED_V117_SCENE')
    throw Error('Source vs independent v1.17 numeric mismatch '+JSON.stringify({
     spell:s.spell,charged,int:row.int,site:actual,model:calc.damage,status:calc.status}));
   all.push({spell:s.spell,charged,int:row.int,site:actual,model:calc.damage});
  }
 }
}
if(all.length!==8)throw Error('Expected eight exact real-site independent matches');
console.log('[V117 TWO NEW SORCERIES: 8/8 FRESH INDEPENDENT NUMERIC MATCHES]',JSON.stringify(all));
