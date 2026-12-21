import {answer,renderDecision} from '../public/src/gear-decisions.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
test('Equipment and spell decision boundaries',()=>{
 const cases=[
 ['weapons',[60,40,3,5],'Remove 0.1'],['weapons',[60,40,3,4.9],'Within budget'],['weapons',[60.1,40,3,5],'Within budget'],
 ['weapons',[60,40,41,1],'positive maximum'],['armor',[48,8,12,51],'1 to spare'],['armor',[48,8,10,51],'short by 1'],
 ['talismans',[1500,1200,400,100,10],'lethal (short by 1 HP'],['talismans',[1500,1200,400,100,10],'20 HP left'],['talismans',[1,0,0,1,101],'between'],
 ['spells',[120,20,12,18,15],'2 complete combos'],['spells',[125,20,12,18,15],'3 complete combos'],['spells',[10,20,12,18,15],'25 more'],['spells',[10,'',12,18,15],'Fill in']]
 for(const [key,v,expected] of cases) assert.ok(answer(key,v).includes(expected),answer(key,v))
 for(const key of ['weapons','armor','talismans','spells']) assert.ok(renderDecision(key).includes('role="status"'))
 assert.equal(renderDecision('builds'),'')
})