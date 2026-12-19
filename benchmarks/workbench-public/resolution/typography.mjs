// SPDX-License-Identifier: Apache-2.0
// Diagnostic only. Keep hashes of both representations. Never alter the
// provider text or the prospective index used to adjudicate this run.
import {projectIndex} from './index-sources.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
export const decimals=s=>s.replace(/(?<=\d)·(?=\d)/gu,'.')
export function inspectTypography(packet,provider,index){
 const day=index[0].accessed
 assert.deepEqual(projectIndex(packet,provider,day),index,'Provider input drift')
 const projected=projectIndex(packet,provider.map(a=>({...a,abstract:decimals(a.abstract)})),day)
 return index.map((s,i)=>{
  const t=projected[i]
  const added=[],removed=[]
  for(const [j,a] of s.anchors.entries()){
    const b=t.anchors[j]
    for(const x of b.occurrences)if(!a.occurrences.includes(x))added.push([a.row,x])
    for(const x of a.occurrences)if(!b.occurrences.includes(x))removed.push([a.row,x])
  }
  return {pmid:s.pmid,original:s.abstractSHA256,normalised:t.abstractSHA256,added,removed}
 })
}
if(import.meta.main){
 const [p,f]=process.argv.slice(2)
 assert.match(p,/^[MRA]$/)
 const read=ext=>JSON.parse(readFileSync(new URL('data/'+p+ext,import.meta.url)))
 console.log(JSON.stringify(inspectTypography(read('.json'),JSON.parse(readFileSync(f)),read('.index.json')),null,2))
}
