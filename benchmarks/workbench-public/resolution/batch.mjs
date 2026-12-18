// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {run} from './run.mjs'
import {digest} from './match.mjs'

export function audit(projects){
  const folder=new URL('data/',import.meta.url)
  assert.ok(projects.length&&projects.length===new Set(projects).size)
  const sections=projects.map(p=>{
    const rows=run(p,'review')
    const inputs=['.json','.txt','.index.json','.review.json'].map(ext=>p+ext)
    const fingerprints=Object.fromEntries(inputs.map(k=>[k,digest(readFileSync(new URL(k,folder)))]))
    const shared=rows.flatMap(r=>r.families).filter((f,i,a)=>a.indexOf(f)!==i)
    const status=k=>rows.filter(r=>r.disposition===k).length
    return {project:p,fingerprints,sharedFamilies:[...new Set(shared)],count:rows.length,
      added:status('added'),overlap:status('overlap'),held:status('held'),
      strict:rows.filter(r=>r.disposition==='added'&&!r.repair).length,
      repairs:rows.filter(r=>r.repair).length,rows}
  })
  const all=sections.flatMap(p=>p.rows)
  const checks=all.flatMap(r=>r.checks)
  const pairs=all.flatMap(r=>r.pairs)
  const sum=k=>sections.reduce((a,r)=>a+r[k],0)
  const totals=Object.fromEntries(['count','added','strict','overlap','repairs','held'].map(k=>[k,sum(k)]))
  assert.equal(totals.count,projects.length*3)
  assert.equal(totals.added+totals.overlap+totals.held,totals.count)
  return {totals,screening:{
    slotsWithKnownReferences:all.filter(r=>r.known.length>0).length,
    anchorsFound:all.flatMap(r=>r.evidence).filter(a=>a.occurrences.length).length,
    suggestions:all.flatMap(r=>r.suggested).length,
    suggestionsUsed:all.reduce((count,r)=>count+r.suggested.filter(([id,m,v])=>
      r.checks.some(c=>c.point===id&&c.unit===m&&c.value===v)).length,0),
    reviewedChecks:checks.length,unverifiedDenominators:checks.filter(c=>c.flags.includes('denominator unverified')).length,
    fullyAligned:checks.filter(c=>c.aligned).length,
    directPairs:pairs.length,noncomparable:pairs.filter(c=>c.status==='review-scope').length,
    withinFamily:pairs.filter(c=>c.sameFamily).length,
    possibleConflicts:pairs.filter(c=>c.status==='review-conflict').length
  },sections}
}

if(import.meta.main){
  const projects=['M','R','A'].filter(p=>readdirSync(new URL('data/',import.meta.url)).includes(p+'.json'))
  console.log(JSON.stringify(audit(projects),null,2))
}
