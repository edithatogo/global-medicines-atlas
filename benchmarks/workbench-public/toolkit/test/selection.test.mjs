// SPDX-License-Identifier: Apache-2.0
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {selection} from '../lib/selection.mjs'
import x from '../examples/selection.json' with {type:'json'}

test('selection alone outside the proposed range can produce a target ratio',()=>{
 const s=selection(x)
 assert.ok(Math.abs(s.requiredExternalHighRiskFraction-.45)<1e-12)
 assert.equal(s.feasibleInRange,false)
 assert.equal(s.feasibleAnywhere,true)
 assert.equal(selection({...x,target:.1}).feasibleAnywhere,false)
})
test('invert every cell in an independent grid of mixed cohorts including boundaries',()=>{
 for(let i=0;i<=10;i++)for(let j=0;j<=10;j++){
  const t=(10-i)*5+i*25, c=(10-j)*5+j*25
  const s=selection({...x,treated:i/10,external:[j/10,j/10],target:t/c})
  assert.equal(s.feasibleInRange,true)
  assert.ok(Math.abs(s.nullRiskRatio[0]-t/c)<1e-12)
 }
})
test('reject incompatible measures, horizons, inputs and unordered risks',()=>{
 for(const patch of [{measure:'HR'},{measure:'odds ratio'},{days:0},{target:Infinity},{external:[.2,.1]},{high:x.low},{low:0},{treated:1.1}]){
  assert.throws(()=>selection({...x,...patch}))
 }
})
