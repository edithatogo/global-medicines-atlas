// SPDX-License-Identifier: Apache-2.0
// A new public question does not need a historical three-slot experiment.
import assert from 'node:assert/strict'
import {compare, digest, identity} from '../resolution/match.mjs'

const text = x => typeof x === 'string' && x.trim() === x && x && !/[\x00-\x1f]/.test(x)
const date = x => {
  assert.match(x, /^\d{4}-\d\d-\d\d$/)
  assert.equal(new Date(x).toISOString().slice(0,10), x)
  return x
}
const dimensions = ['population','endpoint','time','measure','analysis']
const prompts = new Map([
  ['population', 'Do these estimates represent distinct patients or overlapping cohorts? Which comparison survives tracing both arms?'],
  ['estimand', 'Which definition, time origin or handling of intercurrent events could reverse the apparent contrast? Can the estimands be aligned?'],
  ['timing', 'Which boundaries and follow-up rules could reconcile the event counts? What remains unidentifiable?'],
  ['conflict', 'Can the apparent numeric disagreement survive reconstruction of the original estimators and analysis populations?']
])

function fact(r, sources) {
  assert.ok(text(r.row) && sources.has(r.ref), 'Missing row or source')
  for (const d of dimensions) assert.ok(text(r[d]) || r[d] === null)
  const {measure:m,value:v,n} = r
  assert.ok(text(m) && (n === null || (Number.isSafeInteger(n) && n > 0)))
  if (v !== null) {
    if (m === 'date') date(v)
    else assert.ok(Number.isFinite(v))
    if (m === 'count') assert.ok(Number.isSafeInteger(v) && v >= 0 && (n === null || v <= n))
    if (m === 'percent' || m === 'p') assert.ok(v >= 0 && v <= (m === 'p' ? 1 : 100))
    if (['HR','OR','RR'].includes(m)) assert.ok(v > 0)
  }
  return {...r, source:sources.get(r.ref)}
}

// Only public bibliographic identifiers can enter a brief. Never insert the
// decision, row text, URLs, scope labels, local notes or a model's output.
function publicId(key) {
  if (/^pmid:[1-9]\d{5,8}$/.test(key)) return key.replace('pmid:', 'PMID ')
  return /^https:\/\/clinicaltrials\.gov\/study\/(NCT\d{8})\/?$/.exec(key)?.[1]
}

export function assess(input) {
  const {id,cutoff,sources,rows,decision,review,history=[]} = input
  assert.equal(input.publicOnly, true, 'Public aggregates only')
  assert.match(id, /^[MRA][A-Za-z0-9_-]{1,48}$/)
  date(cutoff)
  assert.ok(text(decision) && Array.isArray(rows) && rows.length >= 2)
  const refs = new Map(), unique = new Set()
  for (const s of sources) {
    const key = identity(s.identifier)
    assert.ok(text(s.id) && text(s.family) && text(s.locator))
    assert.ok(!refs.has(s.id) && !unique.has(key), 'Duplicate source or alias')
    if (s.date !== null) date(s.date)
    refs.set(s.id, {...s,key})
    unique.add(key)
  }
  const points = rows.map(r => fact(r,refs))
  assert.equal(new Set(points.map(p => p.row)).size, rows.length, 'Duplicate row')
  assert.equal(new Set(points.map(p => p.ref)).size, refs.size, 'Unused source')
  const pairs = points.flatMap((a,i) => points.slice(i+1).map(b => compare(a,b,cutoff)))
  // Renaming rows, rearranging the input or rewording the local decision
  // must not make the same evidence look new after challenge.
  const facts = points.map(p => JSON.stringify([p.source.key,p.source.date,p.source.family,
    ...dimensions.map(d => p[d]),p.value,p.n])).sort()
  const evidence = digest(JSON.stringify([cutoff,facts]))
  const fingerprint = digest(JSON.stringify({id,cutoff,sources,rows,decision}))
  const missing = pairs.some(p => p.unknown.length || p.reasons.some(reason =>
    ['incomplete evidence','denominator unknown','date unresolved or beyond cutoff'].includes(reason)))
  assert.ok(Array.isArray(history))
  for (const h of history) {
    assert.match(h.evidence, /^[a-f0-9]{64}$/)
    assert.ok(['sent','checked','inconclusive'].includes(h.outcome))
    if (h.outcome !== 'sent') assert.ok(text(h.disposition) && text(h.locator))
  }
  const result = {id,cutoff,decision,fingerprint,evidence,points,pairs,route:'local',history}
  const hold = reason => ({...result,route:'hold',reason})
  if (history.some(h => h.outcome === 'sent')) return hold('Existing challenge pending. Review it before any new request.')
  if (history.some(h => h.evidence === evidence)) return hold('Already challenged on this evidence.')
  if (missing) return hold('Check missing scope, denominator or edition locally.')
  if (!review) return {...result,reason:'Compare sources locally. No external review requested.'}
  if (review.fingerprint !== fingerprint) return hold('Evidence or decision changed. Repeat the local review.')
  if (review.unresolved !== true || review.publicChecked !== true || !prompts.has(review.kind)
    || !text(review.wouldChange) || !text(review.publicTest)) return hold('A material, publicly testable question is required.')
  if (points.every(p => p.value === points[0].value && p.n === points[0].n && dimensions.every(d => p[d] === points[0][d]))) return hold('No discrepancy in the aligned values.')
  const ids = [...unique].map(publicId)
  if (ids.length < 2 || ids.some(x => !x) || ids.length > 6) return hold('Use two to six public PubMed or trial identifiers for a focused challenge.')
  if (review.kind !== 'conflict' && !pairs.some(p => p.different.length || p.reasons.includes('denominator differs or unavailable') || !p.sameFamily))
    return hold('Identify the scientific scope difference first.')
  if (review.kind === 'conflict' && !pairs.some(p => p.status === 'review-conflict' && !p.sharedSource))
    return hold('Resolve scope and source differences locally first.')
  return {...result,route:'candidate',reason:review.wouldChange,publicTest:review.publicTest,ids,kind:review.kind}
}

export function brief(report) {
  assert.ok(report.route === 'candidate' && prompts.has(report.kind), 'No eligible challenge')
  return ['One independent scientific challenge. Public evidence through '+report.cutoff+' only.',
    report.ids.join(', ')+'.', prompts.get(report.kind),
    'Seek counterevidence. Return one finding with primary source URLs, exact locators and uncertainty, or state what is missing.',
    'No private sources, library access, uploads, clinical advice, extensions or new permissions.'].join(' ')
}
