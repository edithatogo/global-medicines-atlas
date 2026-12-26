// SPDX-License-Identifier: Apache-2.0
// Offline import of the three numbered response lines copied by a reviewer.
// No account, browser, credentials, clipboard, uploads or remote requests.
import {readFileSync} from 'node:fs'
import {digest,ingest,screen} from './match.mjs'
import assert from 'node:assert/strict'

export function prepare(packet,index,body){
  assert.ok(body.length<16000&&!/[\u0000\u202e]|\/threads\/|@(?:gmail|googlemail)\.com|\/Users\//i.test(body))
  const lines=body.normalize('NFC').split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
  const normalized=lines.map(l=>{
    const [label,...cells]=l.replace(/^\|\s*|\s*\|$/g,'').split('|').map(x=>x.trim())
    const m=label.match(/^(?:\*\*)?([1-3])(?:(?:[).:\s—–-])|$)/)
    assert.ok(m&&cells.length===4,'Select exactly three rows and remove citation widgets')
    return [m[1],...cells].join(' | ')
  }).join('\n')+'\n'
  const input=ingest(normalized,packet.project)
  const screened=screen(packet,normalized,index)
  const rows=screened.map(s=>({id:s.id,checks:s.suggested,exceptions:s.exceptions,
    sourceHints:s.known,unmatched:s.candidates.filter(t=>!t.possible.length).map(t=>t.token)}))
  return {inputDigest:digest(body),normalizedDigest:digest(normalized),order:input.map(x=>x.id),normalized,rows}
}
if(import.meta.main){
  const [p,filename,flag]=process.argv.slice(2)
  assert.match(p,/^[MRA]$/)
  const read=suffix=>JSON.parse(readFileSync(new URL('data/'+p+suffix,import.meta.url)))
  const result=prepare(read('.json'),read('.index.json'),readFileSync(filename,'utf8'))
  process.stdout.write(flag==='--text'?result.normalized:JSON.stringify(result,null,2)+'\n')
}
