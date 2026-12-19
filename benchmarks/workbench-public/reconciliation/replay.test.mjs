// SPDX-License-Identifier: Apache-2.0
import {readdirSync,readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {run} from './run.mjs'
import {audit} from './batch.mjs'
import {prepare} from './prepare.mjs'

const files=readdirSync(new URL('data/',import.meta.url))
const projects=['M','R','A'].filter(p=>files.includes(p+'.json'))
test('all included evidence packets are complete',()=>{
  assert.ok(projects.length)
  for(const p of projects){
    const read=f=>readFileSync(new URL('data/'+p+f,import.meta.url),'utf8')
    const d=JSON.parse(read('.json')),index=JSON.parse(read('.index.json'))
    assert.equal(index.length,{M:3,R:2,A:2}[p])
    assert.equal(index.flatMap(s=>s.anchors).filter(a=>a.occurrences.length).length,{M:9,R:6,A:5}[p])
    const raw=read('.txt')
    assert.equal(prepare(d,index,raw).normalized,raw)
    const reviews=run(p,'review')
    assert.equal(reviews.length,3)
    assert.ok(reviews.every(r=>r.supportingKeys.length&&r.reason&&!r.disposition.startsWith('awaiting')))
    const template=run(p,'template')
    assert.ok(template.decisions.every(d=>d.status===null&&d.repair===null))
    assert.equal(run(p,'screen').length,3)
  }
})
test('each packet contributes exactly once and each issue has exactly one decision',()=>{
  const a=audit(projects)
  assert.equal(a.totals.count,3*projects.length)
  assert.throws(()=>audit([projects[0],...projects]))
  assert.ok(a.totals.strict<=a.totals.added)
})
test('the repeated studies remain linked across issues',()=>{
  for(const g of audit(projects).sections){
    const expected={M:'DANISH',R:'LAVENDER',A:'ANNEXA-I'}[g.project]
    assert.ok(g.sharedFamilies.includes(expected))
    if(g.project==='M')assert.ok(g.rows.find(s=>s.id==='M3').checks.every(c=>c.flags.includes('different time')))
    if(g.project==='A')assert.equal(g.rows.flatMap(s=>s.rates).filter(t=>t.agrees).length,7)
  }
})
