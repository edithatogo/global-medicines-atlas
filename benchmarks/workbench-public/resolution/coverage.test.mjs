// SPDX-License-Identifier: Apache-2.0
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {measure,coverage} from './coverage.mjs'
test('a retained number may still need a denominator or a scope repair',()=>{
 const row={id:'A1',suggested:['a','b','c','unused'].map(k=>[k,'percent',50,100]),
   checks:['a','b','c','manual'].map((point,i)=>({point,unit:'percent',value:50,
     n:i===0?120:100,scope:i===1?{time:'5y'}:{},aligned:i!==1}))}
 const x=coverage([{rows:[row]}])
 assert.deepEqual(x.counts,{reviewed:4,proposed:4,used:3,exact:2,aligned:1,manual:2})
 assert.deepEqual(x.rows[0].missing,['manual'])
 assert.deepEqual(x.rows[0].screened.map(t=>t.outcome),['denominator changed','scope annotation required','aligned','unused'])
 assert.throws(()=>measure({...row,suggested:[...row.suggested,row.suggested[0]]}))
 assert.throws(()=>measure({...row,checks:[...row.checks,row.checks[0]]}))
})
test('an empty proposal set never produces a coverage pass',()=>{
 const x=measure({id:'M3',suggested:[],checks:[{point:'manual',unit:'p',value:0.03,n:null}]})
 assert.equal(x.aligned,0)
 assert.equal(x.missing.length,1)
})
