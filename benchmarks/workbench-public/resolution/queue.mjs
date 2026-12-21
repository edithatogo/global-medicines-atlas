// SPDX-License-Identifier: Apache-2.0
// Read-only front end to the frozen matcher. Produces actionable review rows
// without promoting a number match into acceptance.
import {readFileSync as read,readdirSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {prepare} from './prepare.mjs'
import {baseline,digest,screen} from './match.mjs'
import {evidenceMap} from './lineage.mjs'
const folder=new URL('data/',import.meta.url)
export const projects=['M','R','A'].filter(k=>readdirSync(folder).includes(k+'.json'))
export function packetFor(p){
 assert.ok(projects.includes(p))
 const get=s=>JSON.parse(read(new URL(p+s,folder)))
 return {packet:get('.json'),index:get('.index.json'),groups:get('.groups.json')}
}
export function queue({packet,index,groups},body){
 const {project}=packet
 const parsed=prepare(packet,index,body)
 const raw=parsed.normalized
 const {pairs}=evidenceMap(packet,groups)
 const direct=baseline(packet)
 const rows=screen(packet,raw,index)
 const tasks=rows.map((r,i)=>{
   const facts=direct[i].rows
   const own=new Set(facts.map(t=>t.row))
   const between=pairs.filter(p=>own.has(p.left)!==own.has(p.right)&&p.relation!=='independence unestablished')
   const linkedIds=new Set(between.map(p=>own.has(p.left)?p.right:p.left))
   const otherSlots=direct.filter(s=>s.rows.some(f=>linkedIds.has(f.row))).map(s=>s.id)
   const missed=facts.filter(f=>r.suggested.every(s=>s[0]!==f.row))
   const unknown=r.suggested.filter(([,unit,,n])=>unit!=='date'&&n===null)
   const details=facts.map(f=>[f.row,f.source.key,f.analysis,f.measure,f.value,f.n])
   const alerts=[...r.exceptions]
   if(missed.length)alerts.push('compare remaining fields manually')
   if(otherSlots.length)alerts.push('check source reuse across questions')
   if(unknown.length)alerts.push('confirm missing denominators')
   if(r.pairs.some(p=>p.status==='review-scope'))alerts.push('check population, endpoint and timing')
   if(r.pairs.some(p=>p.status==='review-conflict'))alerts.push('reconcile like-for-like discrepancy')
   return {id:r.id,alerts:[...new Set(alerts)],otherSlots,details,
     suggested:r.suggested,unmatched:missed.map(t=>t.row),withoutDenominator:unknown.map(t=>t[0]),
     reported:r.lead.estimates,manualSources:r.refs.filter(k=>!r.known.includes(k)&&
       !index.some(s=>s.doi===k&&r.known.includes(s.pmid)))}
 })
 const template={project,index:digest(JSON.stringify(index)),direct:digest(JSON.stringify(packet)),
   reply:digest(raw),additional:[],decisions:direct.map((s,i)=>({
     id:s.id,status:null,repair:null,reason:null,refs:[...new Set(s.rows.map(f=>f.source.id))],
     checks:tasks[i].suggested.map(c=>[...c])}))}
 return {project,input:parsed.inputDigest,normalized:raw,tasks,template}
}
if(import.meta.main){
 const [dir,...keys]=process.argv.slice(2)
 assert.ok(dir,'Supply the folder containing the three-line responses')
 const selected=keys.length?keys:projects
 assert.equal(new Set(selected).size,selected.length)
 assert.ok(selected.length&&selected.every(k=>projects.includes(k)),'Unexpected project')
 const batches=selected.map(p=>queue(packetFor(p),read(resolve(dir,p+'.txt'),'utf8')))
 console.log(JSON.stringify(batches,null,2))
}
