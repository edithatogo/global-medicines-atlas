// SPDX-License-Identifier: Apache-2.0
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {screen,decide,digest,baseline} from './match.mjs'

export function run(project,mode='screen'){
  assert.match(project,/^[MRA]$/)
  assert.ok(['direct','screen','template','review'].includes(mode))
  const file=ext=>read(new URL('data/'+project+ext,import.meta.url),'utf8')
  const packet=JSON.parse(file('.json'))
  assert.equal(packet.project,project)
  const slots=baseline(packet)
  if(mode==='direct')return slots
  const raw=file('.txt')
  const index=JSON.parse(file('.index.json'))
  if(mode==='screen')return screen(packet,raw,index)
  if(mode==='template'){
    const screened=screen(packet,raw,index)
    return {project,index:digest(JSON.stringify(index)),direct:digest(JSON.stringify(packet)),reply:digest(raw),additional:[],
      decisions:slots.map(s=>({id:s.id,status:null,repair:null,reason:null,
        refs:[...new Set(s.rows.map(r=>r.source.id))],checks:screened.find(x=>x.id===s.id).suggested}))}
  }
  return decide(packet,raw,JSON.parse(file('.review.json')),index)
}
if(import.meta.main){
  const [project,mode]=process.argv.slice(2)
  console.log(JSON.stringify(run(project,mode),null,2))
}
