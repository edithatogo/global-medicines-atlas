// SPDX-License-Identifier: Apache-2.0
// Source and intervention-arm ancestry are distinct. Different labels never
// certify independence. Group names and denominators come from annotations.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {inspect,digest} from './match.mjs'
const tags=['treated','controls','origins']
const designs=['randomised','external','adjusted','extension','regulatory','pooled','unknown']
const valid=s=>typeof s==='string'&&s.trim()===s&&s.length>0
const common=(a,b)=>a.filter(k=>b.includes(k))
export function evidenceMap(packet,annotation){
 const slots=inspect(packet)
 assert.equal(annotation.direct,digest(JSON.stringify(packet)),'Stale annotations')
 const sources=packet.sources.map(r=>r[0])
 assert.deepEqual(Object.keys(annotation.sources).sort(),sources.sort(),'Unmapped evidence')
 const byId=new Map(slots.flatMap(s=>s.rows.map(r=>[r.row,r])))
 const nodes=[...byId].map(([id,r])=>{
   const source=r.source.id
   const profile={...annotation.sources[source],...annotation.override?.[id]}
   for(const k of tags){
     const value=profile[k]
     assert.ok(Array.isArray(value)&&value.every(valid)&&new Set(value).size===value.length,'Invalid evidence group')
   }
   assert.ok(designs.includes(profile.design)&&valid(profile.note),'Design and locator required')
   return {id,source,...Object.fromEntries([...tags,'design','note'].map(k=>[k,profile[k]]))}
 })
 assert.ok(Object.keys(annotation.override||{}).every(k=>byId.has(k)),'Orphan override')
 const pairs=[]
 for(const [i,a] of nodes.entries())for(const b of nodes.slice(i+1)){
   const left=byId.get(a.id),right=byId.get(b.id)
   const shared=Object.fromEntries(tags.map(k=>[k,common(a[k],b[k])]))
   const cross=[...new Set([...common(a.treated,b.controls),...common(a.controls,b.treated)])]
   const flags=[]
   if(a.source===b.source)flags.push('one document')
   if(shared.treated.length)flags.push('shared treated cohort')
   if(shared.controls.length)flags.push('shared comparator')
   if(cross.length)flags.push('arm used in another role')
   if(shared.origins.length)flags.push('shared evidence source')
   if(a.design!==b.design)flags.push('design changed')
   for(const key of ['population','endpoint','time','measure','analysis','n']){
     if(left[key]===null||right[key]===null)flags.push(key+' unconfirmed')
     else if(left[key]!==right[key])flags.push(key+' differs')
   }
   const overlap=!!(cross.length||shared.treated.length||shared.controls.length)
   const relation=overlap?'linked arms':shared.origins.length||a.source===b.source?'linked records':'independence unestablished'
   pairs.push({left:a.id,right:b.id,shared,cross,relation,flags})
 }
 return {project:packet.project,nodes,pairs}
}
if(import.meta.main){
 const p=process.argv[2]
 assert.match(p,/^[MRA]$/)
 const load=ext=>JSON.parse(read(new URL('data/'+p+ext,import.meta.url)))
 console.log(JSON.stringify(evidenceMap(load('.json'),load('.groups.json')),null,2))
}
