// SPDX-License-Identifier: Apache-2.0
// A screen can identify a number but attach the wrong denominator. Report
// proposal coverage, exact reviewed tuples and full alignment separately.
import {audit} from './batch.mjs'
import {projects} from './queue.mjs'
import assert from 'node:assert/strict'
const sum=(rows,k)=>rows.reduce((n,r)=>n+r[k],0)
export function measure(row){
 const expected=new Map(row.checks.map(c=>[c.point,c]))
 assert.equal(expected.size,row.checks.length)
 const proposals=new Map(row.suggested.map(x=>[x[0],x]))
 assert.equal(proposals.size,row.suggested.length)
 const screened=row.suggested.map(([point,unit,value,n])=>{
   const c=expected.get(point)
   const numerical=!!c&&c.value===value&&c.unit===unit
   const exact=numerical&&c.n===n
   const scope=!!c&&Object.keys(c.scope||{}).length>0
   return {point,numerical,exact,scope,aligned:exact&&c.aligned&&!scope,
     outcome:!c?'unused':!numerical?'unit or number changed':!exact?'denominator changed':
     scope?'scope annotation required':!c.aligned?'review flags remain':'aligned'}
 })
 const missing=[...expected.keys()].filter(k=>!proposals.has(k))
 return {id:row.id,proposed:screened.length,reviewed:expected.size,
   used:screened.filter(s=>s.numerical).length,exact:screened.filter(s=>s.exact).length,
   aligned:screened.filter(s=>s.aligned).length,missing,screened}
}
export function coverage(sections){
 const rows=sections.flatMap(s=>s.rows).map(measure)
 const counts=Object.fromEntries(['reviewed','proposed','used','exact','aligned'].map(k=>[k,sum(rows,k)]))
 const manual=counts.reviewed-counts.exact
 assert.ok(counts.aligned<=counts.exact&&counts.exact<=counts.used&&manual>=0)
 return {counts:{...counts,manual},rows}
}
if(import.meta.main)console.log(JSON.stringify(coverage(audit(projects).sections),null,2))
