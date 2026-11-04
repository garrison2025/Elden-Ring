import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectCommunityRoster,loadCommunityRoster,
 COMMUNITY_ROSTER_COUNTS,CURRENT_FP_DISAGREEMENTS,COMMUNITY_ROSTER_SHA}
 from '../public/src/optional-community-rosters.mjs';
const data=(kind,n)=>JSON.stringify(Array.from({length:n},(_,i)=>({
 id:'record-'+String(i).padStart(6,'0'),name:kind+' row '+i,
 ...(kind==='talismans'?{effect:'Raises defense'}:{cost:7,slots:1,requires:[
  {name:'Intelligence',amount:10},{name:'Faith',amount:0},{name:'Arcane',amount:0}
 ]})
})));
test('historical optional rosters preserve version, rights and missing-game-proof boundaries',()=>{
 assert.equal(COMMUNITY_ROSTER_SHA,'3d9cefcfcda7066796b9553825449039c2073926');
 for(const [kind,count] of Object.entries(COMMUNITY_ROSTER_COUNTS)){
  const parsed=inspectCommunityRoster(kind,data(kind,count));
  assert.equal(parsed.count,count);assert.equal(parsed.records.length,count);
  assert.equal(parsed.currentGameClientVerified,false);
  assert.equal(parsed.currentRegulationVerified,false);
  assert.equal(parsed.fullCurrentGameCatalog,false);
  assert.equal(parsed.rightsVerified,false);
  assert.ok(parsed.records.every(x=>x.dataTier==='PINNED_COMMUNITY_REFERENCE_ONLY'));
 }
});
test('legacy FP disagreements are disclosed without overwriting historical numeric data',()=>{
 const dataRows=JSON.parse(data('incantations',98));
 dataRows[0].name='Black Flame';dataRows[0].cost=15;
 dataRows[1].name="Ranni's Dark Moon";dataRows[1].cost=62;
 delete dataRows[2].requires;
 const parsed=inspectCommunityRoster('incantations',JSON.stringify(dataRows));
 assert.equal(parsed.records[0].fp,15);
 assert.deepEqual(parsed.records[0].currentReferenceFpConflict,
  {communityFp:15,public1173Fp:18});
 assert.equal(parsed.records[1].currentReferenceFpConflict.public1173Fp,57);
 assert.equal(parsed.records[2].requirements,null);
 dataRows[0].cost=18;
 assert.equal(inspectCommunityRoster('incantations',JSON.stringify(dataRows))
  .records[0].currentReferenceFpConflict,null);
 assert.equal(CURRENT_FP_DISAGREEMENTS['Black Flame'].public1173,18);
});
test('unexpected source changes are blocked and network is never fetched without explicit call',async()=>{
 assert.throws(()=>inspectCommunityRoster('sorceries','[]'),/count changed/);
 const duplicate=JSON.parse(data('talismans',87));duplicate[1].id=duplicate[0].id;
 assert.throws(()=>inspectCommunityRoster('talismans',JSON.stringify(duplicate)),/duplicate/);
 let calls=0;
 const fetcher=async(url,opts)=>{calls++;assert.match(url,/raw\.githubusercontent\.com\/deliton\/eldenring-api\//);
  assert.equal(opts.credentials,'omit');return {ok:true,headers:{get:()=>null},text:async()=>data('talismans',87)}};
 const got=await loadCommunityRoster('talismans',fetcher);
 assert.equal(calls,1);assert.equal(got.count,87);
 await assert.rejects(loadCommunityRoster('talismans',async()=>({ok:false,status:403})),/HTTP 403/);
});
