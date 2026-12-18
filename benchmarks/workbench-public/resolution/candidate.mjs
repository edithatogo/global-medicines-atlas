// SPDX-License-Identifier: Apache-2.0
// Optional diagnostic with explicit provenance. Does not write the active
// index or replay signed reviews against a changed representation.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {digest,screen} from './match.mjs'
import {decimals} from './typography.mjs'
import {packetFor} from './queue.mjs'
export function applyDiagnostic(packet,index,deltas){
 assert.ok(deltas.length===index.length)
 const candidate=structuredClone(index)
 for(const [i,doc] of candidate.entries()){
   const d=deltas[i]
   assert.equal(doc.pmid,d.pmid)
   assert.equal(doc.abstractSHA256,d.original)
   assert.match(d.normalised,/^[a-f0-9]{64}$/)
   if(d.added.length||d.removed.length)assert.notEqual(d.original,d.normalised)
   const seen=new Set()
   for(const key of ['removed','added']){
     for(const [id,at] of d[key]){
       assert.ok(Number.isSafeInteger(at)&&at>=0)
       const row=doc.anchors.find(t=>t.row===id)
       assert.ok(row&&row.value!==null,'Unknown numeric anchor')
       const pair=JSON.stringify([id,at])
       assert.ok(!seen.has(pair),'Repeated diagnostic change')
       seen.add(pair)
       const pos=row.occurrences.indexOf(at)
       if(key==='removed'){
         assert.ok(pos>=0,'Offset absent')
         row.occurrences.splice(pos,1)
       }else{
         assert.equal(pos,-1,'Offset already present')
         row.occurrences.push(at)
         row.occurrences.sort((a,b)=>a-b)
       }
     }
   }
   doc.diagnostic={original:d.original,normalised:d.normalised,offsetsOnly:true}
 }
 return {direct:digest(JSON.stringify(packet)),original:digest(JSON.stringify(index)),
   delta:digest(JSON.stringify(deltas)),candidate}
}
export function compareSuggestions(pk,deltas,body){
 const {packet,index}=pk
 const {candidate,...traces}=applyDiagnostic(packet,index,deltas)
 const first=screen(packet,body,index)
 const comparison=screen(packet,decimals(body),candidate)
 const minus=(a,b)=>a.filter(x=>!b.some(y=>JSON.stringify(x)===JSON.stringify(y)))
 return {traces,reply:digest(body),diagnosticOnly:true,rows:first.map((r,i)=>{
   const b=comparison[i]
   assert.equal(r.id,b.id)
   return {id:r.id,before:r.suggested.length,after:b.suggested.length,
     additional:minus(b.suggested,r.suggested),withdrawn:minus(r.suggested,b.suggested)}
 })}
}
if(import.meta.main){
 const k=process.argv[2]
 const pk=packetFor(k)
 const get=ext=>read(new URL('data/'+k+ext,import.meta.url),'utf8')
 console.log(JSON.stringify(compareSuggestions(pk,JSON.parse(get('.typography.json')),get('.txt')),null,2))
}
