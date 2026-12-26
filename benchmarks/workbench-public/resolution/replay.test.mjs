// SPDX-License-Identifier: Apache-2.0
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {queue,packetFor,projects} from './queue.mjs'
import {run} from './run.mjs'
import {audit} from './batch.mjs'
import {digest} from './match.mjs'
const get=(p,ext)=>read(new URL('data/'+p+ext,import.meta.url),'utf8')
test('all templates reproduce the original prospective engine exactly',()=>{
 for(const p of projects){
   const raw=get(p,'.txt'),q=queue(packetFor(p),raw)
   assert.equal(q.normalized,raw)
   assert.deepEqual(q.template,run(p,'template'))
   assert.equal(q.input,digest(raw))
   const screen=run(p,'screen')
   for(const [i,t] of q.tasks.entries()){
     assert.deepEqual(t.suggested,screen[i].suggested)
     assert.equal(t.unmatched.length+t.suggested.length,t.details.length)
   }
 }
})
test('frozen screening and exploratory typography evidence remain separate',()=>{
 for(const p of projects){
   const {index}=packetFor(p)
   const diagnostic=JSON.parse(get(p,'.typography.json'))
   assert.equal(index.length,diagnostic.length)
   for(const [i,r] of diagnostic.entries()){
     const doc=index[i]
     assert.equal(doc.abstractSHA256,r.original)
     for(const [row,off] of r.added){
       const a=doc.anchors.find(a=>a.row===row)
       assert.ok(a&&!a.occurrences.includes(off))
     }
   }
 }
})
test('each question has a single traceable judgement',()=>{
 const a=audit(projects)
 assert.equal(a.totals.count,projects.length*3)
 assert.throws(()=>audit([...projects,projects[0]]))
 for(const s of a.sections){
   assert.equal(s.rows.length,3)
   for(const r of s.rows){
     assert.ok(r.supportingKeys.length&&r.reason&&r.checks.length)
     assert.ok(['added','overlap','held'].includes(r.disposition))
     assert.ok(r.checks.every(c=>!c.aligned||c.flags.length===0))
   }
   assert.ok(s.strict<=s.added)
 }
})
