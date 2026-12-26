// SPDX-License-Identifier: Apache-2.0
// Aggregate sensitivity calculations. No participant data or imputation.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {inspect,digest} from './match.mjs'

const count=(n,total=1e7)=>assert.ok(Number.isSafeInteger(n)&&n>=0&&n<=total)
export function switches(n,a,b){
 count(n);assert.ok(n>0);count(a,n);count(b,n)
 const commonMin=Math.max(0,a+b-n),commonMax=Math.min(a,b)
 return {min:a+b-2*commonMax,max:a+b-2*commonMin,step:2}
}
export function matchFlow({eligible,original,pairs,shown}){
 count(eligible);count(original);count(pairs,Math.min(eligible,original));count(shown,original)
 assert.ok(original>0&&pairs>0&&shown>=pairs)
 return {unmatched:original-pairs,unusedControls:eligible-pairs,reportedBeyondPairs:shown-pairs,
   sharesOriginalArm:true,matchedOnlyEffect:'unresolved'}
}
export function missingBounds(a,b){
 function arm({events,observed,total}){
  count(total);count(observed,total);count(events,observed);assert.ok(observed>0)
  const missing=total-observed
  return {min:events/total,max:(events+missing)/total,missing}
 }
 const x=arm(a),y=arm(b)
 const more=Math.ceil((a.events*b.total-b.events*a.total)/a.total)
 return {first:x,second:y,observedDifference:a.events/a.observed-b.events/b.observed,
   allAssignedRange:[x.min-y.max,x.max-y.min],
   controlsNeededIfMissingTreatedFail:more>y.missing?null:Math.max(0,more)}
}
export function calculateBounds(packet,spec){
 const byId=new Map(inspect(packet).flatMap(s=>s.rows).map(r=>[r.row,r]))
 assert.equal(spec.direct,digest(JSON.stringify(packet)),'Direct packet changed')
 const point=(id,ref,measure)=>{
   const r=byId.get(id)
   assert.ok(r&&r.source.id===ref&&r.measure===measure,'Wrong source or measure')
   return r
 }
 const agrees=(r,x,n)=>assert.ok(r.n===n&&Math.abs(r.value-100*x/n)<=spec.halfUnit,'Printed rate mismatch')
 switch(packet.project){
 case 'M':{
   assert.equal(spec.halfUnit,0.05);assert.equal(spec.arms.length,2)
   return spec.arms.map(({p,u,protocol,universal},i)=>{
    const a=point(p,'pmi','percent'),b=point(u,'pmi','percent')
    assert.ok(p==='p'+i&&u==='u'+i&&a.analysis===b.analysis&&a.n===b.n)
    agrees(a,protocol,a.n);agrees(b,universal,b.n)
    return {arm:a.analysis,...switches(a.n,protocol,universal)}
   })
 }
 case 'R':{
   const a=point('t','matched','months'),b=point('c','matched','months')
   assert.equal(a.n,spec.shown);assert.equal(b.n,spec.pairs)
   return matchFlow(spec)
 }
 case 'A':{
   assert.equal(spec.halfUnit,0.5);assert.equal(spec.arms.length,2)
   const arms=spec.arms.map(({events},i)=>{
    const r=point('cgi'+i,'long','percent'),d=point('hb'+i,'hope','percent')
    assert.equal(r.analysis,d.analysis)
    agrees(r,events,r.n)
    return {events,observed:r.n,total:d.n}
   })
   return missingBounds(...arms)
 }
 }
}
if(import.meta.main){
 const k=process.argv[2]
 assert.match(k,/^[MRA]$/)
 const load=ext=>JSON.parse(read(new URL('data/'+k+ext,import.meta.url)))
 console.log(JSON.stringify(calculateBounds(load('.json'),load('.bounds.json')),null,2))
}
