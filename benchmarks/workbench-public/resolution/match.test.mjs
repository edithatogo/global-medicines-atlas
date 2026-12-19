// SPDX-License-Identifier: Apache-2.0
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {baseline,identity,ingest,screen,compare} from './match.mjs'

function example(){
  return {project:'M',cutoff:'2025-12-31',sources:[
    ['a','12345678','trial','2020-02-01','abstract'],
    ['b','10.1234/EXT','trial','2021-01-01','table']
  ],slots:[1,2,3].map(n=>({id:'M'+n,decision:'Synthetic direction check',facts:[
    ['r'+n,'a','ITT','recovery','1y','percent','treated',34,100],
    ['x'+n,'b','ITT','recovery','1y','percent','treated',35,100]
  ]}))}
}
const replies=[1,2,3].map(n=>n+' | 34% versus 35% | unresolved | inspect | PMID 12345678').join('\n')
test('canonical identity is separate from cohort reuse',()=>{
  assert.equal(identity('https://doi.org/10.1234/exT'),identity('10.1234/EXT'))
  assert.equal(identity('PMID: 12345678'),identity('https://pubmed.ncbi.nlm.nih.gov/12345678/'))
  const pair=baseline(example())[0].pairs[0]
  assert.equal(pair.sameFamily,true)
  assert.equal(pair.sharedSource,false)
  assert.equal(pair.status,'review-conflict')
})
test('different dimensions, unknowns and denominators prevent aligned comparisons',()=>{
  const [a,b]=baseline(example())[0].rows
  for(const change of [{population:'other'},{time:'2y'},{time:null},{analysis:'control'},
    {n:108},{n:null},{measure:'d'},{endpoint:'relapse'},{value:null},{source:{...b.source,date:'2026-01-01'}},
    {source:{...b.source,family:'new group'}}]){
    assert.equal(compare(a,{...b,...change},'2025-12-31').status,'review-scope')
  }
  assert.equal(compare(a,{...b,value:34},'2025-12-31').status,'same-value')
})
test('duplicate evidence, impossible measurements and unstated source links fail',()=>{
  for(const change of [e=>e.slots.pop(),e=>e.slots[0].id='R1',e=>e.sources[1][1]='PMID:12345678',
    e=>e.slots[0].facts[0][1]='absent',e=>e.slots[0].facts[0][7]=121,e=>e.sources[0][3]='2023-02-29',
    e=>e.slots[0].facts[0][8]=0,e=>e.slots[0].facts[0][7]='35']){
    const e=example()
    change(e)
    assert.throws(()=>baseline(e))
  }
})
test('answers join by slot and matching numbers confer no automatic acceptance',()=>{
  const s=screen(example(),replies.split('\n').reverse().join('\n'))
  assert.deepEqual(s.map(x=>x.id),['M1','M2','M3'])
  assert.ok(s.every(x=>x.disposition==='awaiting review'&&!x.exceptions.length))
  assert.equal(s[0].candidates[0].possible[0],'r1')
  assert.equal(screen(example(),replies.replace('34%','54%'))[0].exceptions.length,1)
  assert.equal(screen(example(),replies.replace('12345678','87654321'))[0].known.length,0)
})
test('duplicates, missing slots, extra proposals and invalid links are rejected',()=>{
  for(const t of [replies.split('\n').slice(1).join('\n'),replies+'\n'+replies,replies.replace('1 |','2 |'),replies.replace(' |','')])
    assert.throws(()=>ingest(t,'M'))
  for(const s of ['http://example.org','https://user@example.org/','https://example.org/?q=123','https://127.0.0.1','https://labs.google.com/'])
    assert.throws(()=>identity(s))
})
import {decide,digest} from './match.mjs'
function signed(e,raw=replies){
  return {project:e.project,direct:digest(JSON.stringify(e)),reply:digest(raw),additional:[],
    decisions:screen(e,raw).map(s=>({id:s.id,reason:'Fixture check',status:'overlap',repair:false,
      refs:['a','b'],checks:[['r'+s.id.slice(1),'percent',34,null]]}))}
}
test('an omitted denominator is an explicit uncertainty, never a complete match',()=>{
  const e=example()
  const v=decide(e,replies,signed(e))
  assert.ok(v.every(r=>!r.checks[0].aligned&&r.checks[0].flags.includes('denominator unverified')))
  assert.deepEqual(v[0].suggested,[['r1','percent',34,null]])
})
test('the comparison is bound to frozen inputs, outcomes and sources',()=>{
  const e=example(),sign=signed(e)
  assert.throws(()=>decide(e,replies+' ',sign),/Reply has changed/)
  const copy=structuredClone(e)
  copy.slots[1].decision='Changed'
  assert.throws(()=>decide(copy,replies,sign),/Baseline has changed/)
  for(const mutate of [s=>s.checks[0][0]='r2',s=>s.checks[0][2]=33,s=>s.checks[0][3]=49,
    s=>s.checks[0][2]=35,s=>s.checks[0][1]='d',s=>s.status=null,s=>s.refs=['a','new']]){
    const altered=structuredClone(sign)
    mutate(altered.decisions[0])
    assert.throws(()=>decide(e,replies,altered))
  }
})
test('a later publication cannot be smuggled into a dated estimate',()=>{
  const e=example(),review=signed(e)
  review.additional=[['new','17891234','study','2026-02-02','table 1']]
  assert.throws(()=>decide(e,replies,review),/not eligible/)
})
test('typed discrepancies require correction or a hold',()=>{
  const e=example(),raw=replies.replace('34%','32%'),review=signed(e,raw)
  review.decisions[0].checks[0][2]=32
  assert.throws(()=>decide(e,raw,review),/typed disagreement/)
  review.decisions[0].repair=true
  assert.deepEqual(decide(e,raw,review)[0].checks[0].flags,['value','denominator unverified'])
})
import {projectIndex} from './index-sources.mjs'
test('PubMed records become independent DOI aliases without retaining abstracts',()=>{
  const e=example()
  const provider=[{pmid:'12345678',title:'Illustration',publication_date:'2020 Feb',
    doi:'10.1234/abc',abstract:'34% improved, from 100 participants.'}]
  const db=projectIndex(e,provider,'2026-12-18')
  assert.ok(!JSON.stringify(db).includes('improved'))
  const input=replies.replaceAll('PMID 12345678','https://doi.org/10.1234/ABC')
  const s=screen(e,input,db)
  assert.equal(s[0].suggested.length,1)
  assert.deepEqual(s[0].known,['pmid:12345678'])
  assert.equal(db[0].anchors[0].denominatorOccurrences,1)
  assert.throws(()=>projectIndex(e,provider.concat(provider),'2026-12-18'),/repeated/)
  const changed=structuredClone(e)
  changed.slots[0].facts[0][7]=2
  assert.throws(()=>screen(changed,input,db),/index has changed/)
})
test('a source without the queried number cannot auto-suggest that field',()=>{
  const e=example()
  const db=projectIndex(e,[{pmid:'12345678',title:'Example',publication_date:'2020',
    doi:'10.1234/abc',abstract:'Values were reported elsewhere.'}],'2026-12-18')
  assert.equal(screen(e,replies,db)[0].suggested.length,0)
})
test('two identical values on different endpoints need a reviewer',()=>{
  const e=example()
  e.slots[0].facts[1][3]='other endpoint'
  e.slots[0].facts[1][7]=34
  const s=screen(e,replies)[0]
  assert.equal(s.suggested.length,0)
  assert.ok(s.exceptions.includes('ambiguous number'))
})
import {prepare} from './prepare.mjs'
test('import three numbered lines without silently discarding extra claims',()=>{
  const exampleText=replies.replace('1 |','1 All-cause versus sudden death |')
  const batch=prepare(example(),[],exampleText)
  assert.equal(batch.normalized,replies+'\n')
  assert.equal(batch.rows.length,3)
  for(const body of [exampleText+'\n4 | extra',exampleText.replace('1 |','1 | extra |')+'\nunrelated text',
    exampleText.replace('inspect','inspect | widget'),exampleText.replace('inspect','https://example.com/'+'threads/example')])
    assert.throws(()=>prepare(example(),[],body))
})
test('a different time horizon remains flagged even when the estimate matches',()=>{
  const e=example(),r=signed(e)
  r.decisions[0].scope={r1:{time:'5y'}}
  assert.ok(decide(e,replies,r)[0].checks[0].flags.includes('different time'))
  r.decisions[0].scope={other:{time:'5y'}}
  assert.throws(()=>decide(e,replies,r),/scope override/)
})
import {ratePairs} from './match.mjs'
test('round rates to the printed precision and reject impossible fractions',()=>{
  const r=ratePairs('33% (1/3 of 4), 33.0% (1/3), 110% (11/10), 0% (0/0)')
  assert.deepEqual(r.map(x=>x.agrees),[true,false,false,false])
  assert.deepEqual(ratePairs('33% of 99 patients. Later 33/100'),[])
})
test('a numerator cannot be exchanged between the intervention and control denominator',()=>{
  const e=example(),s=replies.replace('34% versus 35%','34% (34/100) versus 35% (70/200)')
  const d=signed(e,s)
  assert.deepEqual(screen(e,s)[0].suggested,[['r1','percent',34,100]])
  d.decisions[0].checks[0][3]=200
  assert.throws(()=>decide(e,s,d),/wrong percentage/)
  d.decisions[0].checks[0][3]=100
  assert.equal(decide(e,s,d)[0].checks[0].aligned,true)
})
test('a numerically impossible report cannot receive uncorrected credit',()=>{
  const e=example(),s=replies.replace('34%','34% (42/100)')
  const d=signed(e,s)
  assert.throws(()=>decide(e,s,d),/rate mismatch/)
})
test('an indexed review cannot be replayed without its source evidence',()=>{
  const e=example(),r=signed(e)
  const db=projectIndex(e,[{pmid:'12345678',title:'Study',publication_date:'2020',
    doi:'10.1234/abc',abstract:'34% of participants improved.'}],'2026-12-18')
  r.index=digest(JSON.stringify(db))
  assert.equal(decide(e,replies,r,db).length,3)
  assert.throws(()=>decide(e,replies,r,[]),/Index has changed/)
  e.sources[1][1]='https://doi.org/10.1234/ABC'
  assert.throws(()=>screen(e,replies,db),/DOI repeats/)
})
test('a percentage token cannot supply a missing participant count',()=>{
  const e=example(),r=signed(e)
  r.decisions[0].checks[0][3]=35
  r.decisions[0].repair=true
  assert.throws(()=>decide(e,replies,r),/Denominator absent/)
})
