// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'

const day=s=>{
 assert.ok(typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&
   new Date(s+'T00:00Z').toISOString().slice(0,10)===s,'Invalid calendar date')
 return s
}
const text=s=>typeof s==='string'&&s.length>0&&s===s.trim()
const kinds=new Set(['revocation','withdrawal','suspend','lift','request','warning','recommendation'])
export function history({events,through,asOf,knownBy=through}){
 day(through);day(asOf);day(knownBy)
 assert.ok(asOf<=through&&knownBy<=through,'Outside evidence horizon')
 assert.ok(Array.isArray(events)&&events.length,'No events supplied')
 const ids=new Map(),order=new Set()
 for(const e of events){
  day(e.date);day(e.recorded)
  assert.ok(e.date<=through&&e.recorded<=through,'Source outside evidence horizon')
  assert.ok(kinds.has(e.kind)&&[e.id,e.market,e.product,e.source].every(text),'Event fields required')
  assert.ok(!ids.has(e.id),'Repeated event ID')
  assert.ok(Number.isSafeInteger(e.sequence)&&e.sequence>=0)
  const key=JSON.stringify([e.market,e.product,e.date,e.sequence])
  assert.ok(!order.has(key),'Declare explicit within-day order')
  order.add(key);ids.set(e.id,e)
 }
 const groups=new Map()
 const compare=(a,b)=>a.date.localeCompare(b.date)||a.sequence-b.sequence||a.id.localeCompare(b.id)
 for(const e of [...events].sort(compare)){
   const link={suspend:'revocation',lift:'suspend'}[e.kind]
   if(link){
     const t=ids.get(e.target)
     assert.ok(t&&t.kind===link&&t.market===e.market&&t.product===e.product&&compare(t,e)<0,'Incompatible order or jurisdiction')
   }else assert.ok(e.target===undefined,'Unexpected target')
   if(e.date>asOf||e.recorded>knownBy)continue
   const key=JSON.stringify([e.market,e.product])
   if(!groups.has(key))groups.set(key,{market:e.market,product:e.product,
     state:'no exit decision established',order:null,stay:null,trail:[]})
   const g=groups.get(key)
   if(e.kind==='revocation'||e.kind==='withdrawal'){
      assert.equal(g.order,null,'Separate later authorisation episodes')
      g.order=e.id;g.state=e.kind+' effective'
   }else if(e.kind==='suspend'){
      assert.ok(g.order===e.target&&!g.stay,'Missing or already suspended order')
      g.stay=e.id;g.state='revocation suspended'
   }else if(e.kind==='lift'){
      assert.equal(g.stay,e.target,'Suspension absent from available evidence')
      g.stay=null;g.state='revocation effective'
   }
   g.trail.push({date:e.date,event:e.id,kind:e.kind,source:e.source,state:g.state})
 }
 return {asOf,knownBy,groups:[...groups.values()],
   scope:'Tracks selected exit decisions and stays. No inference about continued supply, reimbursement, initial approval or current status. Recording dates refer to the included evidence.'}
}
