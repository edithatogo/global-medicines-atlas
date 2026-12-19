// SPDX-License-Identifier: Apache-2.0
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {queue,packetFor,projects} from './queue.mjs'
import {digest,decide} from './match.mjs'
const lines=[1,2,3].map(k=>k+' | unknown | cannot infer | needs verification | unknown').join('\n')
test('unidentified inputs remain unresolved and bring forward all fields',()=>{
 assert.ok(projects.length)
 for(const p of projects){
   const pk=packetFor(p)
   const q=queue(pk,lines)
   assert.equal(q.tasks.length,3)
   for(const r of q.tasks){
     assert.ok(r.alerts.includes('no local source match'))
     assert.equal(r.details.length,r.unmatched.length)
     assert.equal(r.suggested.length,0)
   }
   assert.ok(q.template.decisions.every(t=>t.status===null&&t.repair===null))
   assert.throws(()=>decide(pk.packet,q.normalized,q.template,pk.index))
   assert.equal(q.template.reply,digest(q.normalized))
 }
})
test('project-specific links survive changes of paper or endpoint',()=>{
 for(const p of projects){
   const pk=packetFor(p),q=queue(pk,lines)
   const links=q.tasks.map(r=>r.otherSlots)
   assert.deepEqual(links,{
     M:[['M2','M3'],['M1','M3'],['M1','M2']],
     R:[['R2','R3'],['R1','R3'],['R1','R2']],
     A:[[],['A3'],['A2']]
   }[p])
 }
})
test('reordered rows are read by question and every packet can be reviewed separately',()=>{
 for(const p of projects){
  const q=queue(packetFor(p),lines.split('\n').reverse().join('\r\n'))
  assert.deepEqual(q.tasks.map(r=>r.id),[p+'1',p+'2',p+'3'])
  assert.throws(()=>queue(packetFor(p),lines+'\n4 | extra'))
 }
 assert.throws(()=>packetFor('../outside'))
})
