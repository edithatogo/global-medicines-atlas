// SPDX-License-Identifier: Apache-2.0
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {evidenceMap} from './lineage.mjs'
import {digest} from './match.mjs'
const f=(k,g)=>[k,g,'eligible','response','48w','HR','survival',0.88,100]
const packet={project:'M',cutoff:'2025-12-31',sources:['a','b','c'].map((k,i)=>[k,String(12000000+i),k,'2020-01-01','table']),slots:[1,2,3].map(i=>({id:'M'+i,decision:'Test',facts:[f('x'+i,'a'),f('y'+i,i===3?'c':'b')]}))}
const profile=(treated,controls,origins,design='randomised')=>({treated,controls,origins,design,note:'Public example'})
const A=()=>({direct:digest(JSON.stringify(packet)),sources:{a:profile(['T'],['C'],['A']),b:profile(['T'],['E'],['A','B'],'external'),c:profile(['F'],['G'],['D'])},override:{y2:profile(['C'],[],['A'],'extension')}})
test('shared treated participants with a new comparator still link records',()=>{
 const {pairs}=evidenceMap(packet,A())
 assert.equal(pairs.length,15)
 assert.equal(pairs[0].relation,'linked arms')
 assert.ok(pairs[0].flags.includes('design changed'))
 assert.deepEqual(pairs[0].shared.controls,[])
 assert.deepEqual(pairs.find(r=>r.left==='x1'&&r.right==='y2').cross,['C'])
 assert.equal(pairs.at(-1).relation,'independence unestablished')
})
test('a shared source with unknown arm overlap does not imply participant overlap',()=>{
 const a=A()
 a.sources.b.treated=[]
 assert.equal(evidenceMap(packet,a).pairs[0].relation,'linked records')
})
test('schema drift, orphaned overrides and duplicate arm names fail closed',()=>{
 for(const m of [v=>delete v.sources.a,v=>v.direct='stale',v=>v.override.zz={},v=>v.sources.a.controls.push('C')]){
   const a=A()
   m(a)
   assert.throws(()=>evidenceMap(packet,a))
 }
})
