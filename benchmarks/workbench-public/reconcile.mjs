// SPDX-License-Identifier: Apache-2.0
// Public research only. This entry point never submits a request.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {baseline,digest} from './resolution/match.mjs'
import {evidenceMap} from './resolution/lineage.mjs'
import {calculateBounds} from './resolution/bounds.mjs'
import {assess,brief} from './local/assess.mjs'

const load = file => JSON.parse(read(new URL(file,import.meta.url)))
const config = load('local/decisions.json')
const {project, name, pins, decisions} = config

export async function saved() {
  assert.ok(['M','R','A'].includes(project))
  const data = suffix => {
    const file = project + suffix + '.json'
    const bytes = read(new URL('resolution/data/'+file,import.meta.url))
    assert.equal(digest(bytes),pins[file],'Review changed input '+file)
    return JSON.parse(bytes)
  }
  const packet = data('')
  assert.equal(packet.project,project)
  assert.equal(packet.cutoff,config.cutoff)
  const local = baseline(packet)
  const lineage = evidenceMap(packet,data('.groups'))
  const spec = data('.bounds')
  const bounds = calculateBounds(packet,spec)
  const receipts = data('.receipts')
  const anchors = data('.index')
  const checks = {[{M:'M2',R:'R3',A:'A1'}[project]]:{question:spec.question,bounds,limit:spec.limit,locator:spec.locator}}
  if (project === 'A') {
    const {phases} = await import('./local/resolve.mjs')
    const report = load('local/resolve.json')
    assert.equal(digest(JSON.stringify(report)),pins.resolve,'Review changed extraction')
    assert.equal(report.sources.registry.sha256,receipts[0].sha256)
    for (const s of Object.values(report.sources)) {
      assert.match(s.sha256,/^[0-9a-f]{64}$/)
      assert.ok(s.availableBy <= packet.cutoff && s.locator && s.url.startsWith('https://'))
    }
    const counts = phases(packet,data('.periods'),report)
    assert.ok(counts.aggregateAgreement)
    checks.A2 = {counts,sources:report.sources,challenge:report.challenge}
  }
  assert.deepEqual(Object.keys(decisions).sort(),local.map(x => x.id).sort())
  return local.map(({id,rows,pairs}) => {
    const decision = decisions[id]
    assert.ok(['local','hold'].includes(decision.route) && decision.reopen && decision.decision)
    const ids = new Set(rows.map(r => r.row))
    const groups = lineage.pairs.filter(p => ids.has(p.left) && ids.has(p.right))
    assert.equal(pairs.length,groups.length)
    const sources = new Set(rows.map(r => r.source.key))
    const supporting = decision.receipts.map(i => {
      assert.ok(receipts[i]?.sha256 && receipts[i].date <= packet.cutoff)
      return receipts[i]
    })
    const related = lineage.pairs.filter(p => ids.has(p.left) !== ids.has(p.right) && p.relation === 'linked arms')
    return {id,cutoff:packet.cutoff, ...decision,points:rows,pairs,groups,related,
      anchors:anchors.filter(a => sources.has(a.pmid)),receipts:supporting,check:checks[id]}
  })
}

export async function run(argv) {
  const args = [...argv]
  const options = {}
  while (args.length) {
    const key = args.shift()
    assert.ok(['--input','--question','--brief','--json','--prepare'].includes(key) && !(key in options),
      'Use [--input FILE] [--question ID] [--brief ID | --json | --prepare]')
    const value = ['--json','--prepare'].includes(key) ? true : args.shift()
    assert.ok(value && (value === true || !value.startsWith('--')), 'Missing value for '+key)
    options[key] = value
  }
  assert.ok(!options['--brief'] || (!options['--question'] && !options['--json']), 'Choose one output')
  const input = options['--input']
  const draft = input && JSON.parse(read(input))
  // Keep the 2025 items array stable for archived clients. A new review has
  // its own cutoff and can be selected directly with --question.
  const {latest}=await import('./selective/check.mjs')
  const current=latest()
  assert.equal(current.id,project+'4')
  const selected=options['--brief'] || options['--question']
  let items = input ? [assess(draft)] : selected===current.id ? [current] : await saved()
  if (input && current.check.challenge && current.initial.evidence===items[0].evidence) {
    const history=[...(draft.history || [])]
    if (!history.some(h=>h.evidence===items[0].evidence)) {
      history.push(current.check.challenge.history)
      items=[assess({...draft,history})]
    }
  }
  assert.ok(items.every(r => r.id.startsWith(project)), 'Wrong project')
  if (options['--prepare']) {
    assert.ok(input && Object.keys(options).length === 2 && !draft.review, 'Prepare a new --input without an existing review')
    const [item] = items
    assert.equal(item.route,'local','Resolve holds before preparing review')
    return JSON.stringify({...draft,review:{fingerprint:item.fingerprint,kind:'',
      unresolved:false,publicChecked:false,wouldChange:'',publicTest:''}},null,2)
  }
  const id = options['--brief'] || options['--question']
  if (id) items = items.filter(x => x.id === id)
  assert.ok(items.length,'Unknown question')
  if (options['--brief']) return brief(items[0])
  const result = {project,name,mode:'local',sent:0,items}
  if (!id && !input) result.current=current
  if (options['--json']) return JSON.stringify(result,null,2)
  const heading=cutoff=>name+' • public evidence through '+cutoff+' • local only'
  const summary=i=>[i.id+'  '+i.route.toUpperCase()+'  '+(i.title || ''),
      i.decision, i.reopen ? 'Reopen if '+i.reopen : i.reason, i.fingerprint && 'Local review fingerprint '+i.fingerprint,
      i.evidence && 'Evidence fingerprint '+i.evidence,
      i.check?.challenge?.disposition].filter(Boolean).join('\n')
  return [...(result.current ? [heading(current.cutoff),summary(current)] : []),
    heading(items[0].cutoff),...items.map(summary),
    'No external requests. Use --json for source locators, comparisons and checks.'].join('\n\n')
}
if (import.meta.main) {
  try { console.log(await run(process.argv.slice(2))) }
  catch (error) { console.error(error.message); process.exitCode = 1 }
}
