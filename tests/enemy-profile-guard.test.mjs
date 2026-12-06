import test from 'node:test';
import assert from 'node:assert/strict';
import {ENEMY_TYPES} from '../public/src/damage-reference-model.mjs';
import {parseEnemyProfiles,analyzeEnemyWeakness} from '../public/src/enemy-profile-library.mjs';
import {compareShieldGuard,GUARD_CHANNELS} from '../public/src/shield-guard-compare.mjs';
const profile=()=>({id:'fictional',name:'Fictional QA target',phase:'1',journey:'NG',source:'Invented test values only',enemy:Object.fromEntries(ENEMY_TYPES.map(k=>[k,{defense:100,negation:k==='fire'?-20:k==='holy'?80:0}]))});
test('eight-channel profile validates explicit fields and computes equal-AR weakness',()=>{
 const p=profile(),loaded=parseEnemyProfiles(JSON.stringify({schemaVersion:1,profiles:[p]}));
 const result=analyzeEnemyWeakness(loaded[0],500);
 assert.equal(result.rows.length,8);assert.equal(result.rows[0].channel,'fire');assert.equal(result.rows.at(-1).channel,'holy');assert.equal(result.gameClientVerified,false);
 p.enemy.magic.negation=null;assert.throws(()=>parseEnemyProfiles(JSON.stringify({schemaVersion:1,profiles:[p]})),/magic/);
 assert.throws(()=>parseEnemyProfiles(JSON.stringify({schemaVersion:1,profiles:[profile(),profile()]})),/Duplicate/);
});
test('profile strength is modeled from both defense and negation, not percentage alone',()=>{
 const p=profile();p.enemy.fire.defense=100000;
 assert.notEqual(analyzeEnemyWeakness(p,500).rows[0].channel,'fire');
});
test('guard boost computes stamina cost and per-channel chip independently',()=>{
 const negation=Object.fromEntries(GUARD_CHANNELS.map(k=>[k,k==='physical'?100:50]));
 const shields=[{name:'Fictional A',guardBoost:61,weight:7,negation},{name:'Fictional B',guardBoost:80,weight:10,negation}];
 const attack={physical:100,magic:20,fire:0,lightning:0,holy:0};
 const r=compareShieldGuard({shields,attack,staminaDamage:100,availableStamina:30});
 assert.equal(r.rows[0].staminaCost,39);assert.equal(r.rows[1].staminaCost,20);
 assert.equal(r.rows[0].modeledChip,10);assert.equal(r.rows[0].staminaExhausted,true);assert.equal(r.rows[1].staminaExhausted,false);
 assert.throws(()=>compareShieldGuard({shields:[{...shields[0],guardBoost:101},shields[1]],attack,staminaDamage:100,availableStamina:30}),/Guard boost/);
});

test('community NG encounter format maps shared physical defense and does not import status or tempo',()=>{
 const row={id:'fictional-community',name:'Fictional (Phase 2)',label:'Fictional (Phase 2)',wiki:'https://example.invalid/fictional',defense:{physical:100,magic:120,fire:130,lightning:140,holy:150},negation:{standard:10,strike:20,slash:30,pierce:40,magic:50,fire:-20,lightning:60,holy:80},status:{bleed:null},tempo:'standard'};
 const pack={meta:{cycle:'New Game (journey 1)',bossCount:1},bosses:[row]};
 const [p]=parseEnemyProfiles(JSON.stringify(pack));assert.equal(p.phase,'Phase 2');assert.equal(p.journey,'NG');assert.equal(p.enemy.strike.defense,100);assert.equal(p.enemy.physical.negation,10);assert.equal(p.enemy.fire.negation,-20);assert.equal(p.gameClientVerified,false);assert.equal(p.status,undefined);assert.equal(p.tempo,undefined);
 row.negation.strike=null;assert.throws(()=>parseEnemyProfiles(JSON.stringify(pack)),/strike/);
});
