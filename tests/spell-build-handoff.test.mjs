import test from 'node:test';
import assert from 'node:assert/strict';
import {makeBuildIncantationBrowseUrl,parseBuildIncantationContext,makeReturnToBuildUrl,
 filterHistoricalSpellRecords} from '../public/src/spell-build-handoff.mjs';
const base='https://eldenringcalculator.com/build-planner/';
const character={origin:'Samurai',stats:[30,11,21,12,30,9,8,8]};
test('character → spells → character keeps the exact eight attributes and content flags',()=>{
 const link=makeBuildIncantationBrowseUrl(base,character);
 const u=new URL(link);
 assert.equal(u.pathname,'/spells/');
 assert.deepEqual([...u.searchParams.keys()],['origin','stats']);
 const ctx=parseBuildIncantationContext(u.search);
 assert.equal(ctx.status,'valid');
 assert.equal(ctx.level,50);
 assert.deepEqual([...ctx.stats],character.stats);
 const returning=new URL(makeReturnToBuildUrl(link,ctx));
 assert.equal(returning.pathname,'/build-planner/');
 assert.equal(returning.searchParams.get('origin'),'Samurai');
 assert.equal(returning.searchParams.get('stats'),character.stats.join(','));
 assert.equal(returning.searchParams.has('weapon'),false);
 assert.equal(returning.searchParams.has('spell'),false);
});
test('invalid/duplicate/extra/under-class/too-long stats fail closed',()=>{
 for(const search of [
  '?origin=Samurai&stats=30,11,21,12,30,9,8,7',
  '?origin=Samurai&stats=30,11,21,12,30,9,8,8&stats=1',
  '?origin=Samurai&stats=30,11,21,12,30,9,8,8&spell=Black+Flame',
  '?origin=Samurai&stats=30,11,21,12,30,9,8,8&tarnished=0',
  '?origin=Unknown&stats=30,11,21,12,30,9,8,8',
  '?origin=Samurai&stats='+ '9'.repeat(300)
 ])assert.equal(parseBuildIncantationContext(search).status,'invalid',search);
 assert.equal(parseBuildIncantationContext('?category=incantations').status,'absent');
 assert.throws(()=>makeBuildIncantationBrowseUrl(base,{...character,stats:[0,11,21,12,30,9,8,8]}));
});
test('historical roster filters keep unknown and conflicting fields separate',()=>{
 const entries=[
  {name:'Black Flame',kind:'incantations',fp:15,slots:1,
   requirements:{int:0,fai:20,arc:0},currentReferenceFpConflict:{communityFp:15,public1173Fp:18}},
  {name:'Unknown Incantation',kind:'incantations',fp:null,slots:null,
   requirements:null,currentReferenceFpConflict:null},
  {name:'Known Sorcery',kind:'sorceries',fp:7,slots:1,
   requirements:{int:10,fai:0,arc:0},currentReferenceFpConflict:null}
 ];
 assert.deepEqual(filterHistoricalSpellRecords(entries,{kind:'incantations'}).map(x=>x.name),
  ['Black Flame','Unknown Incantation']);
 assert.deepEqual(filterHistoricalSpellRecords(entries,{kind:'incantations',maxFp:20,
  maxSlots:1,minFaith:15}).map(x=>x.name),['Black Flame']);
 assert.deepEqual(filterHistoricalSpellRecords(entries,{castableOnly:true,
  stats:[10,8,10]}).map(x=>x.name),['Known Sorcery']);
 assert.deepEqual(filterHistoricalSpellRecords(entries,{castableOnly:true,
  stats:[10,20,10],kind:'incantations',conflictsOnly:true}).map(x=>x.name),['Black Flame']);
 assert.deepEqual(filterHistoricalSpellRecords(entries,{knownFpOnly:true}).map(x=>x.name),
  ['Black Flame','Known Sorcery']);
 assert.throws(()=>filterHistoricalSpellRecords(entries,{castableOnly:true,stats:[10,NaN,10]}));
});
