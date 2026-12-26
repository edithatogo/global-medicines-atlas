// SPDX-License-Identifier: Apache-2.0
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {contrast,selectEdition} from './periods.mjs'
const data=f=>JSON.parse(readFileSync(new URL('data/'+f,import.meta.url)))
test('a first results date cannot authenticate a later registry snapshot',()=>{
 assert.equal(selectEdition('2025-06-13','2026-03-10','2025-12-31'),'need historical edition')
 assert.equal(selectEdition('2026-01-01','2026-02-15','2025-12-31'),'no results by cutoff')
 assert.throws(()=>selectEdition('2025-11-31','2025-12-31','2025-12-31'))
})
test('periods are distinct and open follow-up has no placebo arm',()=>{
 const a=data('A.periods.json'),p=data('A.json')
 const r=contrast(a,p)
 assert.deepEqual([r.blinded.active.x,r.blinded.control.x,r.open.x,r.open.n,r.regulator.x],[1,0,10,86,8])
 assert.equal(r.open.controlled,false)
 assert.equal(r.dateOfAdditionalEvents,null)
 for(const mutate of [s=>s.counts.reverse(),s=>s.counts.pop(),s=>s.updated='2026-01-14',
   s=>s.counts[3].x=1000,s=>s.counts[1].x=2]){
   const altered=structuredClone(a)
   mutate(altered)
   assert.throws(()=>contrast(altered,p))
 }
})
