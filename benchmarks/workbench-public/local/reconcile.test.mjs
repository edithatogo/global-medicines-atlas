// SPDX-License-Identifier: Apache-2.0
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {assess,brief} from './assess.mjs'
import {run,saved} from '../reconcile.mjs'

// Synthetic contrasts only. Numbers below are test data, never findings.
function fixture() {
  const point = {population:'cohort',endpoint:'score',time:'week 8',measure:'percent',
    analysis:'assigned',n:100}
  const source = {family:'study',date:'2020-01-01',locator:'test table'}
  return {publicOnly:true,id:'M-test',cutoff:'2025-12-31',decision:'local text only',
    sources:[{...source,id:'x',identifier:'31562798'}, {...source,id:'y',identifier:'31879028'}],
    rows:[{...point,row:'first',ref:'x',value:20}, {...point,row:'second',ref:'y',value:25}]}
}
function reviewed(input=fixture()) {
  return {...input,review:{publicChecked:true,unresolved:true,kind:'conflict',
    publicTest:'Check the analysis in the appendix',wouldChange:'Reconsider the effect',
    fingerprint:assess(input).fingerprint}}
}

test('no-argument replay checks every local case and emits no requests', async () => {
  const output=JSON.parse(await run(['--json']))
  assert.equal(output.sent,0)
  assert.equal(output.items.length,3)
  for (const i of output.items) {
    assert.ok(['local','hold'].includes(i.route))
    assert.ok(i.reopen && i.groups.length === i.pairs.length)
    assert.equal(i.pairs.length,i.points.length*(i.points.length-1)/2)
    assert.ok((await run(['--question',i.id])).includes(i.decision))
    await assert.rejects(run(['--brief',i.id]),/No eligible/)
  }
  assert.equal(await run(['--json']),JSON.stringify(output,null,2))
  await assert.rejects(run(['--send']))
  await assert.rejects(run(['--question','missing']))
  const example=fileURLToPath(new URL('./example.json',import.meta.url))
  const sample=JSON.parse(await run(['--input',example,'--json']))
  assert.equal(sample.items.length,1)
  assert.equal(sample.items[0].route,output.project==='R'?'hold':'local')
  const prepare=()=>run(['--input',example,'--prepare'])
  if (output.project==='R') await assert.rejects(prepare(),/Resolve holds/)
  else {
    const draft=JSON.parse(await prepare())
    assert.equal(draft.review.fingerprint,sample.items[0].fingerprint)
    assert.throws(()=>brief(assess(draft)))
  }
})

test('unverified aligned conflict stays local, explicit review can print only public IDs and fixed instructions', () => {
  const local=assess(fixture())
  assert.equal(local.pairs[0].status,'review-conflict')
  assert.equal(local.route,'local')
  assert.throws(()=>brief(local))
  const eligible=assess(reviewed())
  assert.equal(eligible.route,'candidate')
  assert.match(brief(eligible),/PMID 31562798, PMID 31879028/)
  assert.doesNotMatch(brief(eligible),/local text|appendix|Reconsider|cohort|week 8/)
  for (const edit of [{unresolved:false},{publicChecked:false},{publicTest:''},{wouldChange:''},{kind:'arithmetic'}]) {
    const item=reviewed()
    Object.assign(item.review,edit)
    assert.throws(()=>brief(assess(item)))
  }
})

test('missing numbers, changes in scope, duplicate publications and late editions fail closed', () => {
  for (const edit of [{n:null},{n:120},{value:null},{analysis:null},{value:25},{time:'week 5'}]) {
    const item=fixture()
    Object.assign(item.rows[0],edit)
    assert.throws(()=>brief(assess(reviewed(item))))
  }
  for (const date of ['2026-01-01',null]) {
    const item=fixture()
    item.sources[0].date=date
    assert.equal(assess(reviewed(item)).route,'hold')
  }
  const item=fixture()
  item.sources[1].identifier='https://pubmed.ncbi.nlm.nih.gov/31562798/'
  assert.throws(()=>assess(item),/alias/)
  item.sources[1].identifier='https://www.ema.europa.eu/en/'
  assert.throws(()=>brief(assess(reviewed(item))))
  item.sources[1].identifier='https://clinicaltrials.gov/study/NCT05561140'
  item.rows[1].time='week 5'
  const timing=reviewed(item)
  timing.review.kind='timing'
  assert.match(brief(assess(timing)),/NCT05561140/)
})

test('invalid inputs cannot become candidates', () => {
  for (const values of [{value:101},{n:-1},{measure:'count',value:101},{measure:'HR',value:0},{row:'second'}]) {
    const item=fixture()
    Object.assign(item.rows[0],values)
    assert.throws(()=>assess(item))
  }
  assert.throws(()=>assess({...fixture(),publicOnly:false}))
  assert.throws(()=>assess({...fixture(),cutoff:'2025-02-29'}))
})

test('stale reviews and recorded challenges do not prompt another request', () => {
  const item=reviewed()
  const {evidence}=assess(item)
  item.rows[0].value++
  assert.match(assess(item).reason,/changed/)
  item.history=[{evidence,outcome:'sent'}]
  assert.match(assess(reviewed(item)).reason,/pending/)
  item.rows[0].value--
  item.decision='edited decision'
  item.rows.reverse()
  item.sources[0].identifier='PMID 31562798'
  item.history=[{evidence,outcome:'checked',locator:'table',disposition:'no change'}]
  assert.match(assess(reviewed(item)).reason,/Already challenged/)
})

test('project calculations remain bound to the public evidence',async () => {
  const cases=await saved()
  const map=Object.fromEntries(cases.map(x=>[x.id,x]))
  if (map.M2) {
    assert.deepEqual(map.M2.check.bounds.map(a=>[a.min,a.max]),[[3,71],[36,76]])
    assert.ok(map.M3.related.length)
  } else if (map.R3) {
    assert.equal(map.R3.check.bounds.reportedBeyondPairs,4)
    assert.ok(map.R3.related.length)
    assert.equal(map.R3.check.bounds.matchedOnlyEffect,'unresolved')
  } else {
    const c=map.A2.check.counts
    assert.equal(c.emaTotal,11)
    assert.equal(c.registryTotal,11)
    assert.deepEqual(c.daysBeyondNominalWindow,[119])
    assert.equal(c.eventLinkage,'unverified')
    assert.equal(c.postPauseArmAllocation,null)
    assert.equal(c.controlledExtension,false)
    assert.equal(c.causalEstimate,null)
    assert.ok(map.A1.check.bounds.allAssignedRange[0]<0)
  }
})
