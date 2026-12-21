// SPDX-License-Identifier: Apache-2.0
// Extract only the RESOLVE mortality table, with record date and window.
// The publication date of the first results cannot date a later revision.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {digest} from './match.mjs'
const registry='NCT05561140'
const groups=['Placebo, Blinded','Voxelotor, Blinded','Delayed Voxelotor, Open Label','Voxelotor, Open Label']
const date=x=>{
 assert.match(x,/^\d{4}-\d\d-\d\d$/)
 assert.equal(new Date(x+'T00:00:00Z').toISOString().slice(0,10),x)
 return x
}
export function selectEdition(first,updated,cutoff){
 assert.ok(date(first)<=date(updated))
 if(first>date(cutoff))return 'no results by cutoff'
 if(updated>cutoff)return 'need historical edition'
 return 'edition available'
}
export function extract(study){
 const {identificationModule:id,statusModule:status}=study.protocolSection
 assert.equal(id.nctId,registry)
 const ae=study.resultsSection.adverseEventsModule
 assert.match(ae.timeFrame,/16 weeks for double blinded randomized treatment/)
 assert.match(ae.timeFrame,/89\.43 weeks for open label treatment/)
 assert.equal(ae.eventGroups.length,4)
 return {registry,first:status.resultsFirstPostDateStruct.date,updated:status.lastUpdatePostDateStruct.date,
  timeFrameHash:digest(ae.timeFrame),counts:groups.map(title=>{
    const matches=ae.eventGroups.filter(g=>g.title===title)
    assert.equal(matches.length,1)
    const {deathsNumAffected:x,deathsNumAtRisk:n}=matches[0]
    return {title,x,n}
  })}
}
export function contrast(input,packet){
 assert.equal(input.registry,registry)
 assert.equal(selectEdition(input.first,input.updated,packet.cutoff),'edition available')
 assert.equal(input.counts.length,4)
 input.counts.forEach(({title,x,n},i)=>{
   assert.equal(title,groups[i])
   assert.ok(Number.isSafeInteger(n)&&n>0&&Number.isSafeInteger(x)&&x>=0&&x<=n)
 })
 const [control,active,delayed,continued]=input.counts
 const cited=packet.slots.find(s=>s.id==='A2').facts
 const deaths=id=>{
  const fact=cited.find(f=>f[0]===id)
  assert.equal(fact[1],'chmp')
  assert.equal(fact[2],'RESOLVE')
  return fact[7]
 }
 assert.equal(deaths('deaths2'),active.x)
 assert.equal(deaths('deaths3'),control.x)
 const x=delayed.x+continued.x,n=delayed.n+continued.n
 return {
  blinded:{active,control,maximumSafetyWeeks:16},
  open:{x,n,maximumSafetyWeeks:89.43,controlled:false},
  regulator:{x:deaths('deaths4'),period:'next 12 weeks'},
  differenceInReportedCounts:x-deaths('deaths4'),dateOfAdditionalEvents:null,
  inference:'No concurrent placebo comparison during open treatment. Patient-level dates and matching inclusion rules are needed to explain the count difference.'
 }
}
if(import.meta.main){
 const load=f=>JSON.parse(read(f,'utf8'))
 const data=f=>load(new URL('data/'+f,import.meta.url))
 if(process.argv[2])console.log(JSON.stringify(extract(load(process.argv[2])),null,2))
 else console.log(JSON.stringify(contrast(data('A.periods.json'),data('A.json')),null,2))
}
