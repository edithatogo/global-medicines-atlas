// SPDX-License-Identifier: Apache-2.0
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {packetFor,projects} from './queue.mjs'
import {applyDiagnostic,compareSuggestions} from './candidate.mjs'
const changes=k=>JSON.parse(readFileSync(new URL('data/'+k+'.typography.json',import.meta.url)))
test('the exploratory branch cannot change the source offsets or original review',()=>{
 for(const p of projects){
   const pk=packetFor(p),d=changes(p)
   const snapshot=structuredClone(pk)
   const {candidate}=applyDiagnostic(pk.packet,pk.index,d)
   assert.deepEqual(pk,snapshot)
   for(const [i,rec] of candidate.entries()){
     assert.equal(rec.diagnostic.original,pk.index[i].abstractSHA256)
     assert.equal(rec.diagnostic.normalised,d[i].normalised)
   }
   const first=pk.index[0].anchors[0].row
   for(const mutate of [v=>v.pop(),v=>v[0].original='stale',v=>v[0].pmid='unknown',
     v=>v[0].added.push([first,-1]),v=>v[0].removed.push(['unknown',1])]){
     const copy=structuredClone(d)
     mutate(copy)
     assert.throws(()=>applyDiagnostic(pk.packet,pk.index,copy))
   }
 }
})
test('suggestions can change without granting credit to synthetic examples',()=>{
 for(const p of projects){
  const pk=packetFor(p)
  const rows=[1,2,3].map(n=>n+' | 2·35 HR | hypothesis | verify | PMID 34793745').join('\n')
  const r=compareSuggestions(pk,changes(p),rows)
  assert.equal(r.diagnosticOnly,true)
  assert.deepEqual(r.rows[2].additional,p==='M'?[['h1','HR',2.35,null]]:[])
  assert.ok(r.rows.every(t=>!('disposition' in t)))
 }
})
