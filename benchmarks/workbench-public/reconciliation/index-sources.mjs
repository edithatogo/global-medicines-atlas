// SPDX-License-Identifier: Apache-2.0
// Project PubMed retrievals onto numeric anchors. The result omits article text.
import {identity,digest,baseline} from './match.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

export function projectIndex(packet,provider,accessed){
  const rows=baseline(packet).flatMap(t=>t.rows)
  const entries=[]
  const aliases=new Set()
  for(const source of packet.sources){
    const pmid=identity(source[1])
    if(!pmid.startsWith('pmid:'))continue
    const records=provider.filter(r=>'pmid:'+r.pmid===pmid)
    assert.equal(records.length,1,'Missing or repeated public record '+pmid)
    const {doi,title,abstract,publication_date}=records[0]
    assert.ok(title&&publication_date&&abstract&&doi)
    const key=identity(doi)
    assert.ok(!aliases.has(key),'Duplicate DOI')
    aliases.add(key)
    const numeric=[...abstract.replaceAll('−','-').replace(/(?<=\d)[–-](?=\d)/g,' ').matchAll(/[-+]?\d+(?:\.\d+)?%?/g)]
    const anchors=rows.filter(r=>r.source.key===pmid).map(({row,value,measure,n})=>{
      const hit=t=>numeric.filter(m=>Number(m[0].replace('%',''))===t)
      const matches=hit(value).filter(m=>measure!=='percent'||m[0].endsWith('%'))
      return {row,value,measure,n,occurrences:matches.map(m=>m.index),denominatorOccurrences:n===null?null:hit(n).length}
    })
    entries.push({pmid,doi:key,title,date:publication_date,accessed,abstractSHA256:digest(abstract),anchors})
  }
  return entries
}
if(import.meta.main){
  const [, , p,input,date]=process.argv
  assert.match(p,/^[MRA]$/)
  assert.match(date,/^\d{4}-\d\d-\d\d$/)
  const packet=JSON.parse(readFileSync(new URL('data/'+p+'.json',import.meta.url)))
  const data=JSON.parse(readFileSync(input,'utf8'))
  console.log(JSON.stringify(projectIndex(packet,data.articles||data,date),null,2))
}
