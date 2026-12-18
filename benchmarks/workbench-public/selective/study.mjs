// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {digest} from '../resolution/match.mjs'
const names=['Voxelotor','Placebo']
const integer=(v,n)=>assert.ok(Number.isSafeInteger(v) && v>=0 && v<=n)
export function extract(study) {
  const p=study.protocolSection,r=study.resultsSection
  assert.equal(p.identificationModule.nctId,'NCT04218084')
  const ae=r.adverseEventsModule
  assert.match(ae.timeFrame,/post-randomization HU initiation/)
  assert.match(ae.timeFrame,/maximum up to 110 weeks/)
  assert.match(ae.description,/all randomized participants/)
  assert.equal(ae.eventGroups.length,2)
  const outcome=r.outcomeMeasuresModule.outcomeMeasures.filter(m=>/TAMMV.*at Week 24$/.test(m.title))
  assert.equal(outcome.length,1)
  const [measure]=outcome
  const only=(list,fn)=>{
    const hit=list.filter(fn)
    assert.equal(hit.length,1)
    return hit[0]
  }
  const denominators=only(measure.denoms,g=>g.units==='Participants').counts
  return {registry:p.identificationModule.nctId,edition:p.statusModule.lastUpdatePostDateStruct.date,
    first:p.statusModule.resultsFirstPostDateStruct.date,randomised:p.designModule.enrollmentInfo.count,
    window:digest(ae.timeFrame),arms:names.map(name=>{
      const a=only(ae.eventGroups,g=>g.title===name)
      const id=only(measure.groups,g=>g.title===name).id
      const n=only(denominators,x=>x.groupId===id).value
      assert.match(n,/^[1-9]\d*$/)
      return {name,events:a.deathsNumAffected,mortalityN:a.deathsNumAtRisk,evaluableN:Number(n)}
    })}
}

export function calculate({snapshot,assessment,article}) {
  assert.equal(snapshot.registry,'NCT04218084')
  assert.equal(snapshot.edition,'2026-03-10')
  assert.equal(snapshot.randomised,236)
  assert.equal(snapshot.arms.length,2)
  const rates=snapshot.arms.map(({name,events,mortalityN,evaluableN},i)=>{
    assert.equal(name,names[i])
    integer(events,mortalityN)
    integer(mortalityN,snapshot.randomised)
    integer(evaluableN,mortalityN)
    assert.ok(mortalityN>0)
    assert.deepEqual([events,mortalityN],article[i])
    assert.equal(events,assessment.events[i])
    return events/mortalityN
  })
  assert.equal(snapshot.arms.reduce((sum,a)=>sum+a.mortalityN,0),snapshot.randomised)
  assert.deepEqual(assessment.postCutoffMonths,[3,5])
  const pct=x=>Number((x*100).toFixed(3))
  return {reportedPercents:rates.map(pct),descriptiveDifferencePoints:pct(rates[0]-rates[1]),
    efficacyDenominatorGaps:snapshot.arms.map(a=>a.mortalityN-a.evaluableN),
    postCutoffKeptSeparate:assessment.postCutoffMonths.length,pooledCount:null,
    matchedEvents:null,causalEffect:null,
    limit:'Group totals agree in this edition. Do not substitute efficacy denominators, pool later events or assume identical at-risk periods.'}
}

if(import.meta.main) {
  const bytes=readFileSync(process.argv[2])
  const record=JSON.parse(readFileSync(new URL('./record.json',import.meta.url)))
  assert.equal(digest(bytes),record.sources.registry.sha256,'Changed registry edition or serialization')
  assert.deepEqual(extract(JSON.parse(bytes)),record.observations.snapshot)
  console.log('Paediatric registry edition and extracted fields match.')
}
