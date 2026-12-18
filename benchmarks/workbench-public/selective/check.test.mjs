// SPDX-License-Identifier: Apache-2.0
import {fileURLToPath} from 'node:url'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {latest,reconcile} from './check.mjs'
import {run} from '../reconcile.mjs'

const load=f=>JSON.parse(readFileSync(new URL(f+'.json',import.meta.url)))
const input=load('input'),record=load('record')

test('new result is first in text and separate from the historical JSON cases',async()=>{
  const current=latest()
  const overview=JSON.parse(await run(['--json']))
  const selected=JSON.parse(await run(['--json','--question',current.id]))
  assert.deepEqual(overview.current,selected.items[0])
  assert.equal(overview.sent,0)
  assert.equal(overview.items.length,3)
  assert.ok(overview.items.every(i=>i.cutoff<current.cutoff))
  const output=await run([])
  assert.ok(output.includes(current.decision))
  assert.ok(output.indexOf(current.decision)<output.indexOf(overview.items[0].decision))
  await assert.rejects(run(['--brief',current.id]),/No eligible/)
})
test('stale decisions, source aliases, missing citations and late editions are blocked',()=>{
  assert.throws(()=>reconcile({...input,decision:'altered'},record),/changed/)
  const bad=structuredClone(record)
  const [s,t]=Object.values(bad.sources)
  t.url=s.url
  assert.throws(()=>reconcile(input,bad),/Repeated/)
  assert.throws(()=>reconcile(input,{...record,blocks:[]}),/Unreferenced/)
  const late=structuredClone(record)
  Object.values(late.sources)[0].asOf='2027-01-01'
  assert.throws(()=>reconcile(input,late),/Later/)
})
test('case-specific comparison respects what the evidence can identify',()=>{
  const {check}=latest()
  const bad=structuredClone(record)
  const v=bad.observations
  if (input.id==='M4') {
    assert.equal(check.protocol.intervalsDifferOnNull,true)
    assert.equal(check.hybrid.intervalsDifferOnNull,false)
    assert.equal(check.shiftInDisplayedDifferencePoints,1.7)
    assert.equal(check.sameDirection,true)
    assert.equal(check.definitionInteraction,null)
    assert.equal(check.fullyHarmonised,false)
    v.definitions.push('NOBLE')
  } else if (input.id==='R4') {
    assert.equal(check.likeTotal,168)
    assert.equal(check.otherTotal,496)
    assert.equal(check.contrastPoints,2.111)
    assert.ok(check.sensitivity.every(s=>s.lower<0 && s.upper>0))
    assert.equal(check.interactionTest,null)
    v.other.n.reverse()
  } else {
    assert.equal(check.postCutoffKeptSeparate,2)
    assert.equal(check.pooledCount,null)
    assert.deepEqual(check.efficacyDenominatorGaps,[6,8])
    assert.equal(check.descriptiveDifferencePoints,4.943)
    v.snapshot.arms[0].mortalityN=v.snapshot.arms[0].evaluableN
  }
  assert.throws(()=>reconcile(input,bad))
})
test('repeated prompt or missing public evidence cannot open a new challenge',async()=>{
  if(input.id==='M4') {
    const changed=structuredClone(record)
    changed.challenge.history.evidence='a'.repeat(64)
    assert.throws(()=>reconcile(input,changed))
    assert.equal(latest().check.challenge.history.evidence,latest().initial.evidence)
  } else {
    assert.equal(record.challenge,undefined)
    assert.equal(record.initialRoute,'hold')
  }
  const result=JSON.parse(await run(['--input',fileURLToPath(new URL('./input.json',import.meta.url)),'--json']))
  assert.equal(result.items[0].route,'hold')
})
