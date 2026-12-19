// SPDX-License-Identifier: Apache-2.0
// Deterministic comparison of independent, annotated public evidence. No network calls.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

export const digest=body=>createHash('sha256').update(body).digest('hex')
const clean=s=>typeof s==='string' && s.trim()===s && !!s && !/[\u0000-\u001f]/.test(s)
const distinct=a=>Array.isArray(a)&&a.length>0&&new Set(a).size===a.length
export function identity(raw){
  assert.ok(clean(raw),'Missing source')
  const plain=raw.match(/^(?:PMID\s*:?\s*)?([1-9]\d{5,8})$/i)
  if(plain)return 'pmid:'+plain[1]
  if(/^10\.\d{4,9}\/[^\s]+$/i.test(raw))return 'doi:'+raw.toLowerCase()
  const u=new URL(raw)
  assert.ok(u.protocol==='https:'&&!u.username&&!u.password&&!u.port,'Public HTTPS identifier required')
  assert.ok(/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(u.hostname)&&
    !/(?:\.invalid|\.test|\.local|\.internal|\.localhost|\.example|^labs\.google\.com)$/.test(u.hostname))
  assert.ok(!u.search,'Use the stable canonical address or identifier')
  if(u.hostname==='pubmed.ncbi.nlm.nih.gov'){
    const id=u.pathname.match(/^\/([1-9]\d{5,8})\/?$/)
    assert.ok(id,'Expected a single PubMed record')
    return 'pmid:'+id[1]
  }
  if(['doi.org','dx.doi.org'].includes(u.hostname)){
    const doi=decodeURIComponent(u.pathname.slice(1))
    assert.match(doi,/^10\.\d{4,9}\/[^\s]+$/i)
    return 'doi:'+doi.toLowerCase()
  }
  u.hash=''
  return u.href
}
const dims=['population','endpoint','time','measure','analysis']
function typed(value,metric){
  if(value===null)return null
  if(metric==='date'){
    assert.match(value,/^\d{4}-\d\d-\d\d$/)
    assert.equal(new Date(value+'T00:00:00Z').toISOString().slice(0,10),value)
  }else{
    assert.ok(Number.isFinite(value),'Finite value or null required')
    if(metric==='percent')assert.ok(value>=0&&value<=100)
    if(metric==='p')assert.ok(value>=0&&value<=1)
    if(['HR','RR','OR'].includes(metric))assert.ok(value>0)
    if(metric==='count')assert.ok(Number.isSafeInteger(value)&&value>=0)
  }
  return value
}
export function inspect(packet){
  const {project,cutoff,sources,slots}=packet
  assert.ok(['M','R','A'].includes(project))
  assert.ok(typed(cutoff,'date'))
  assert.equal(slots.length,3,'Three slots required')
  const registry=new Map(),points=new Map(),seen=new Set()
  for(const [id,identifier,family,date,locator] of sources){
    assert.ok(clean(id)&&clean(family)&&clean(locator)&&!registry.has(id))
    if(date!==null)typed(date,'date')
    const key=identity(identifier)
    assert.ok(!seen.has(key),'Alias duplicates a source')
    seen.add(key)
    registry.set(id,{id,key,family,date,locator})
  }
  const ids=slots.map(s=>s.id).sort()
  assert.deepEqual(ids,[1,2,3].map(n=>project+n))
  return slots.map(({id,decision,facts})=>{
    assert.ok(clean(decision)&&Array.isArray(facts)&&facts.length>=2)
    const rows=facts.map(tuple=>{
      assert.equal(tuple.length,9,'Fact needs id, source, five dimensions, value, denominator')
      const [row,ref,...tail]=tuple
      assert.ok(clean(row)&&!points.has(row)&&registry.has(ref),'Repeated point or unknown source')
      points.set(row,id)
      const fields=Object.fromEntries(dims.map((k,j)=>[k,tail[j]]))
      for(const tag of Object.values(fields))assert.ok(tag===null||clean(tag))
      assert.ok(fields.measure)
      const value=typed(tail[5],fields.measure),n=tail[6]
      assert.ok(n===null||Number.isSafeInteger(n)&&n>0)
      if(n!==null&&fields.measure==='count'&&value!==null)assert.ok(value<=n)
      return {row,source:registry.get(ref),...fields,value,n}
    })
    return {id,decision,rows}
  })
}
export function compare(a,b,cutoff){
  const different=dims.filter(k=>a[k]!==null&&b[k]!==null&&a[k]!==b[k])
  const unknown=dims.filter(k=>a[k]===null||b[k]===null)
  const sameFamily=a.source.family===b.source.family
  const reasons=[]
  if([a,b].some(r=>r.source.date===null||r.source.date>cutoff))reasons.push('date unresolved or beyond cutoff')
  if(unknown.length||a.value===null||b.value===null)reasons.push('incomplete evidence')
  if(different.length)reasons.push('scope differs')
  if(a.n!==b.n)reasons.push('denominator differs or unavailable')
  if(a.measure!=='date'&&[a.n,b.n].includes(null))reasons.push('denominator unknown')
  if(!sameFamily)reasons.push('different evidence families')
  const status=reasons.length?'review-scope':a.value===b.value?'same-value':'review-conflict'
  return {pair:[a.row,b.row],sameFamily,sharedSource:a.source.key===b.source.key,
    different,unknown,reasons,status}
}
export function baseline(packet){
  return inspect(packet).map(({id,decision,rows})=>{
    const pairs=rows.flatMap((r,i)=>rows.slice(i+1).map(s=>compare(r,s,packet.cutoff)))
    return {id,decision,rows,pairs,families:[...new Set(rows.map(r=>r.source.family))]}
  })
}
// Only pair an explicitly adjacent percentage and fraction. A nearby group size
// or an identical estimate elsewhere in the text is not a substitute.
export function ratePairs(s){
  const output=[]
  for(const m of s.matchAll(/(?<![-+.\d])(\d{1,3}(?:\.\d+)?)%\s*\(\s*(\d+)\s*\/\s*(\d+)(?:\s+of\s+\d+)?\s*\)/g)){
    const pct=Number(m[1]),num=Number(m[2]),den=Number(m[3])
    const precision=(m[1].split('.')[1]||'').length
    const possible=Number.isSafeInteger(den)&&Number.isSafeInteger(num)&&den>0&&num<=den&&pct<=100
    const agrees=possible&&Math.abs(num*100/den-pct)<=0.5*10**(-precision)+1e-12
    output.push({pct,num,den,agrees})
  }
  return output
}

// A reply is normalized to three lines. Match numbers only as screening cues.
// The second, typed pass binds every accepted number to its intended endpoint.
export function ingest(raw,project){
  const lines=raw.trim().split(/\r?\n/)
  assert.equal(lines.length,3,'Expected exactly three single-line responses')
  const slots=lines.map(line=>{
    const c=line.split('|').map(s=>s.trim())
    assert.ok(c.length===5&&c.every(clean),'Incomplete response')
    const [n,estimates,interpretation,consequence,ref]=c
    assert.match(n,/^[123]$/)
    return {id:project+n,estimates,interpretation,consequence,ref}
  })
  assert.ok(distinct(slots.map(s=>s.id)),'Repeated slot')
  return slots
}
export function screen(packet,raw,index=[]){
  const alias=new Map()
  const facts=inspect(packet).flatMap(s=>s.rows)
  for(const doc of index){
    assert.ok(!alias.has(doc.doi)&&!alias.has(doc.pmid)&&doc.abstractSHA256.match(/^[a-f0-9]{64}$/))
    const expected=facts.filter(x=>x.source.key===doc.pmid)
    assert.ok(expected.length&&expected.length===doc.anchors.length)
    assert.deepEqual(doc.anchors.map(({row,value,measure,n})=>[row,value,measure,n]),
      expected.map(r=>[r.row,r.value,r.measure,r.n]),'Citation index has changed')
    assert.ok(doc.pmid.startsWith('pmid:')&&doc.doi.startsWith('doi:')&&
      identity(doc.doi.slice(4))===doc.doi,'Invalid bibliographic alias')
    assert.ok(!packet.sources.some(s=>identity(s[1])===doc.doi),'DOI repeats an indexed source')
    alias.set(doc.doi,doc.pmid)
    alias.set(doc.pmid,doc.pmid)
  }
  if(index.length)assert.ok(facts.every(f=>!f.source.key.startsWith('pmid:')||alias.has(f.source.key)),'Incomplete source index')
  const submitted=ingest(raw,packet.project)
  const all=baseline(packet)
  return all.map(({id,rows,pairs,families})=>{
    const lead=submitted.find(t=>t.id===id)
    const nums=[...lead.estimates.replaceAll('−','-').matchAll(/(?<![\w.])[-+]?\d+(?:\.\d+)?%?/g)].map(t=>t[0])
    const candidates=nums.map(token=>{
      const value=Number(token.replace('%',''))
      return {token,possible:rows.filter(r=>r.value===value&&(!token.endsWith('%')||r.measure==='percent')).map(r=>r.row)}
    })
    const refs=[...lead.ref.matchAll(/https:\/\/[^\s,;]+|(?:PMID\s*:?\s*)?\b[1-9]\d{6,8}\b|10\.\d{4,9}\/[^\s,;]+/gi)]
      .map(([s])=>{try{return identity(s)}catch{return null}})
    const known=refs.map(k=>alias.get(k)||k).filter(k=>rows.some(r=>r.source.key===k))
    const exceptions=[]
    if(!known.length)exceptions.push('no local source match')
    if(known.length<refs.length)exceptions.push('check new sources')
    if(!nums.length||candidates.some(c=>!c.possible.length))exceptions.push('unmatched value or date')
    if(candidates.some(c=>c.possible.length>1))exceptions.push('ambiguous number')
    const rates=ratePairs(lead.estimates)
    if(rates.some(r=>!r.agrees))exceptions.push('percentage conflicts with fraction')
    const evidence=index.flatMap(doc=>doc.anchors).filter(a=>rows.some(r=>r.row===a.row))
    const suggested=rows.filter(r=>r.value!==null&&known.includes(r.source.key)&&
      (!index.length||!r.source.key.startsWith('pmid:')||evidence.some(a=>a.row===r.row&&a.occurrences.length))&&
      (r.measure==='date'?lead.estimates.includes(r.value):candidates.some(c=>c.possible.length===1&&c.possible[0]===r.row)))
      .map(r=>{
        const nearby=rates.filter(t=>t.pct===r.value)
        const fraction=r.measure==='percent'&&nearby.length===1&&nearby[0].agrees?nearby[0]:null
        if(fraction&&r.n!==null&&fraction.den!==r.n)exceptions.push('reported denominator differs')
        return [r.row,r.measure,r.value,fraction?.den??null]
      })
    return {id,lead,families,known,refs,candidates,rates,pairs,exceptions,evidence,suggested,disposition:'awaiting review'}
  })
}
// Typed checks are tied to points, never a bag of numbers. Conflicts stay visible.
// A comparison can be disposed of only by an explicit evidence-linked decision.
export function decide(packet,raw,review,index=[]){
  const report=screen(packet,raw,index),sections=baseline(packet)
  assert.equal(review.project,packet.project)
  if(index.length||review.index!==undefined)assert.equal(review.index,digest(JSON.stringify(index)),'Index has changed')
  assert.equal(review.direct,digest(JSON.stringify(packet)),'Baseline has changed')
  assert.equal(review.reply,digest(raw),'Reply has changed')
  assert.deepEqual(review.decisions.map(x=>x.id).sort(),report.map(x=>x.id).sort())
  const refs=new Map(packet.sources.map(([k,s])=>[k,identity(s)]))
  const keys=new Set([...refs.values(),...index.map(item=>item.doi)])
  for(const [id,url,family,date,locator] of review.additional){
    const k=identity(url)
    assert.ok(clean(id)&&clean(family)&&clean(locator)&&!refs.has(id)&&!keys.has(k))
    assert.ok(typed(date,'date')&&date<=packet.cutoff,'New source not eligible')
    keys.add(k)
    refs.set(id,k)
  }
  return report.map((row,i)=>{
    const {id}=row,section=sections[i]
    const d=review.decisions.find(c=>c.id===id)
    assert.ok(['added','overlap','held'].includes(d.status)&&typeof d.repair==='boolean')
    assert.ok(clean(d.reason)&&distinct(d.refs)&&d.refs.every(ref=>refs.has(ref)))
    assert.ok(d.refs.some(k=>section.rows.some(t=>t.source.id===k)),'No link to this question')
    assert.ok(Array.isArray(d.checks)&&distinct(d.checks.map(c=>c[0])))
    assert.ok(d.status==='held'||d.checks.some(t=>t[2]!==null),'No comparable estimate')
    assert.ok(d.refs.every(k=>packet.sources.find(s=>s[0]===k)?.[3]!==null&&
      (packet.sources.find(s=>s[0]===k)?.[3]||packet.cutoff)<=packet.cutoff),'Ineligible direct source')
    if(row.rates.some(r=>!r.agrees))assert.ok(d.repair||d.status==='held','Unresolved rate mismatch')
    const checks=d.checks.map(tuple=>{
      assert.equal(tuple.length,4)
      const [point,unit,value,n]=tuple
      const r=section.rows.find(t=>t.row===point)
      assert.ok(r&&clean(unit)&&d.refs.includes(r.source.id),'Cross-question or uncited comparison')
      typed(value,unit)
      const citedValue=v=>row.candidates.some(c=>Number(c.token.replace('%',''))===v)
      if(value!==null)assert.ok(unit==='date'?row.lead.estimates.includes(value):citedValue(value),'Value absent from submitted estimates')
      if(n!==null)assert.ok(row.candidates.some(c=>!c.token.endsWith('%')&&Number(c.token)===n),'Denominator absent from submitted estimates')
      if(unit==='percent'&&n!==null&&row.rates.some(t=>t.pct===value))
        assert.ok(row.rates.some(t=>t.pct===value&&t.den===n),'Denominator from wrong percentage')
      assert.ok(n===null||Number.isSafeInteger(n)&&n>0)
      const flags=[]
      const scope=d.scope?.[point]||{}
      for(const [key,field] of Object.entries(scope)){
        assert.ok(dims.includes(key)&&key!=='measure'&&clean(field),'Invalid dimension override')
        if(r[key]!==field)flags.push('different '+key)
      }
      if(unit!==r.measure)flags.push('unit')
      if(r.value===null||value===null)flags.push('unknown value')
      else if(r.value!==value)flags.push('value')
      if(n!==null&&r.n!==null&&r.n!==n)flags.push('denominator')
      else if(unit!=='date'&&(n===null||r.n===null))flags.push('denominator unverified')
      return {point,unit,value,n,scope,flags,aligned:!flags.length}
    })
    assert.ok(Object.keys(d.scope||{}).every(k=>checks.some(c=>c.point===k)),'Unmatched scope override')
    if(checks.some(c=>!Object.keys(c.scope).some(k=>c.flags.includes('different '+k))&&
       c.flags.some(f=>['unit','value','denominator'].includes(f))))
      assert.ok(d.repair||d.status==='held','Unresolved typed disagreement')
    return {...row,checks,disposition:d.status,repair:d.repair,reason:d.reason,
      supportingKeys:d.refs.map(k=>refs.get(k)),baseline:section.decision}
  })
}
