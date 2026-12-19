// SPDX-License-Identifier: Apache-2.0
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {decimals,inspectTypography} from './typography.mjs'
import {projectIndex} from './index-sources.mjs'
test('a middle dot between digits can hide rates and create false integer matches',()=>{
 const packet={project:'M',cutoff:'2025-12-31',sources:[['a','12345678','A','2025-01-01','summary']],
   slots:[1,2,3].map(x=>({id:'M'+x,decision:'synthetic',facts:[1,2.1].map((v,i)=>['q'+x+i,'a','sample','E','5y','percent','group',v,null])}))}
 const provider=[{pmid:'12345678',abstract:'Risk 2·1%.',title:'Example',doi:'10.1000/example',publication_date:'2025'}]
 const index=projectIndex(packet,provider,'2026-12-18')
 const s=inspectTypography(packet,provider,index)[0]
 assert.deepEqual(s.added.map(a=>a[0]),['q11','q21','q31'])
 assert.deepEqual(s.removed.map(a=>a[0]),['q10','q20','q30'])
 assert.notEqual(s.original,s.normalised)
 assert.equal(decimals('x·y 0·4 5· 2'), 'x·y 0.4 5· 2')
 assert.equal(provider[0].abstract,'Risk 2·1%.')
 provider[0].abstract='Another edition'
 assert.throws(()=>inspectTypography(packet,provider,index),/drift/)
})
