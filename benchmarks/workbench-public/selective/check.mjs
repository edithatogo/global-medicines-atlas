// SPDX-License-Identifier: Apache-2.0
// The first-pass result is retained separately from the primary-source amendment.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {digest,identity} from '../resolution/match.mjs'
import {assess} from '../local/assess.mjs'
import {calculate} from './study.mjs'

const date = x => {
  assert.match(x,/^\d{4}-\d\d-\d\d$/)
  assert.equal(new Date(x).toISOString().slice(0,10),x)
  return x
}
export function reconcile(input, record) {
  const first=assess(input)
  assert.equal(record.id,first.id)
  assert.equal(record.fingerprint,first.fingerprint,'Initial evidence changed')
  assert.equal(record.initialRoute,first.route)
  assert.ok(record.decision && record.reopen && record.title)
  assert.ok(['local','hold'].includes(record.route))
  const used=new Set()
  for (const [id,s] of Object.entries(record.sources)) {
    const key=identity(s.url)
    assert.ok(!used.has(key),'Repeated source identity')
    used.add(key)
    assert.ok(s.locator && s.basis && s.family && s.type)
    assert.ok(date(s.asOf)<=date(input.cutoff),'Later source edition')
    assert.ok(date(s.accessed)>=s.asOf)
    assert.match(s.sha256,/^[\da-f]{64}$/)
    assert.ok(record.blocks.some(b=>b.sources.includes(id)),'Unreferenced source')
  }
  const seen=new Set()
  for(const block of record.blocks) {
    assert.ok(block.name && !seen.has(block.name))
    seen.add(block.name)
    assert.ok(block.sources.length && block.sources.every(k=>Object.hasOwn(record.sources,k)))
    assert.ok(block.scope && block.limit)
  }
  if (record.challenge) {
    assert.equal(first.route,'local')
    const prepared=assess({...input,review:record.challenge.review})
    assert.equal(prepared.route,'candidate')
    const closed=assess({...input,review:record.challenge.review,history:[record.challenge.history]})
    assert.equal(closed.route,'hold')
    assert.equal(record.challenge.history.evidence,first.evidence)
    assert.ok(['checked','inconclusive'].includes(record.challenge.history.outcome))
    assert.ok(record.challenge.independence && record.challenge.disposition)
  } else assert.equal(first.route,'hold')
  const check=calculate(record.observations)
  return {id:first.id,title:record.title,cutoff:input.cutoff,route:record.route,
    decision:record.decision,reopen:record.reopen,
    initial:{decision:first.decision,route:first.route,evidence:first.evidence,pairs:first.pairs},
    points:first.points, sources:record.sources,blocks:record.blocks,observations:record.observations,
    check:{...check,challenge:record.challenge},sent:0}
}

export function latest() {
  const read=f=>readFileSync(new URL(f,import.meta.url))
  const pins=JSON.parse(read('pins.json'))
  const load=name=>{
    const bytes=read(name)
    assert.equal(digest(bytes),pins[name],'Changed review file '+name)
    return JSON.parse(bytes)
  }
  return reconcile(load('input.json'),load('record.json'))
}
if (import.meta.main) console.log(JSON.stringify(latest(),null,2))
