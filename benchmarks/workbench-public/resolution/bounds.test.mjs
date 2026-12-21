// SPDX-License-Identifier: Apache-2.0
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {switches,matchFlow,missingBounds,calculateBounds} from './bounds.mjs'
import {packetFor,projects} from './queue.mjs'

test('small complete binary tables exhaust the classification bounds',()=>{
 for(let n=1;n<=7;n++){
   const tables=new Map()
   const bitCount=x=>x.toString(2).replaceAll('0','').length
   for(let a=0;a<2**n;a++)for(let b=0;b<2**n;b++){
     const key=bitCount(a)+'/'+bitCount(b)
     if(!tables.has(key))tables.set(key,new Set())
     tables.get(key).add(bitCount(a^b))
   }
   for(const [k,seen] of tables){
     const {min,max,step}=switches(n,...k.split('/').map(Number))
     assert.deepEqual(new Set(Array.from({length:1+(max-min)/step},(_,i)=>min+step*i)),seen)
   }
 }
 assert.throws(()=>switches(4,5,2))
})
test('extreme assignments cover all binary completions and identify the first reversal',()=>{
 for(let i=0;i<=4;i++)for(let j=0;j<=3;j++){
   const q=missingBounds({total:7,observed:4,events:i},{total:5,observed:3,events:j})
   const set=[]
   let threshold=null
   for(let x=0;x<=3;x++)for(let y=0;y<=2;y++){
     const diff=(i+x)/7-(j+y)/5
     set.push(diff)
     if(x===0&&diff<=0)threshold??=y
   }
   assert.deepEqual(q.allAssignedRange,[Math.min(...set),Math.max(...set)])
   assert.equal(q.controlsNeededIfMissingTreatedFail,threshold)
 }
 assert.throws(()=>missingBounds({events:3,observed:2,total:5},{}))
})
test('the number matched cannot exceed the source pool',()=>{
 assert.throws(()=>matchFlow({eligible:10,original:20,pairs:11,shown:20}))
})
test('each included case has a numerical prediction and detects upstream edits',()=>{
 for(const k of projects){
   const {packet}=packetFor(k)
   const spec=JSON.parse(readFileSync(new URL('data/'+k+'.bounds.json',import.meta.url)))
   const result=calculateBounds(packet,spec)
   if(k==='M')assert.deepEqual(result.map(a=>[a.min,a.max]),[[3,71],[36,76]])
   if(k==='R')assert.deepEqual([result.unmatched,result.unusedControls,result.matchedOnlyEffect],[4,49,'unresolved'])
   if(k==='A')assert.equal(result.controlsNeededIfMissingTreatedFail,16)
   packet.slots[0].decision+=' amended'
   assert.throws(()=>calculateBounds(packet,spec),/changed/)
 }
})
