// SPDX-License-Identifier: Apache-2.0
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {history} from '../lib/history.mjs'
import h from '../examples/history.json' with {type:'json'}
const state=(market,asOf,knownBy)=>history({...h,asOf,knownBy}).groups.find(g=>g.market===market)
test('EU order, suspension, reinstatement and historical knowledge',()=>{
 assert.equal(state('EU','2024-08-29'),undefined)
 assert.equal(state('EU','2024-08-30').state,'revocation effective')
 assert.equal(state('EU','2024-09-04').state,'revocation suspended')
 assert.equal(state('EU','2024-11-25').state,'revocation suspended')
 assert.equal(state('EU','2024-11-26').state,'revocation effective')
 assert.equal(state('EU','2024-11-26','2024-12-02'),undefined)
 assert.equal(state('EU','2024-11-26','2024-12-03').trail.length,3)
})
test('US warning and sponsor request do not equal withdrawal',()=>{
 assert.equal(state('US','2025-11-23').order,null)
 assert.equal(state('US','2025-11-23').trail.length,2)
 assert.equal(state('US','2025-11-23','2025-11-23').trail.length,1)
 assert.equal(state('US','2025-11-24').state,'withdrawal effective')
 assert.deepEqual(history({...h,events:h.events.toReversed()}),history(h))
})
test('reject inconsistent or impossible timelines',()=>{
 for(const patch of [{market:'US'},{product:'Other'},{target:'EU-revoke'},{date:'2024-09-04'},{date:'2024-02-30'},{kind:'other'}]){
  const copy=structuredClone(h)
  Object.assign(copy.events[2],patch)
  assert.throws(()=>history(copy))
 }
 assert.throws(()=>history({...h,asOf:'2026-01-01'}))
})
