import assert from 'node:assert/strict'
import {archiveFile,readArchive} from '../../src/archives.mjs'
import {catalog,singles} from '../../src/studio/recipes.mjs'
import {flipDesign} from '../../src/mirror.mjs'
import {transferDesign} from '../../src/partial-copy.mjs'
import {bothHands} from '../../src/collections.js'

const plain=()=>({j:5,E:8,hex:'#edacbc',art:0,cap:true})
const rows=[]
for(let i=0;i<5;i++){
 const hand=catalog.slice(i*5,i*5+5).map(m=>({...plain(),atelier:[{...m.recipe}]}))
 const sel=bothHands(hand)
 assert.notEqual(sel.R[1].atelier,sel.L[1].atelier)
 rows.push({meta:{name:'set '+i},sel})
}
const user=bothHands(Array.from({length:5},plain))
user.R[3].atelier=[{...catalog[3].recipe,leaves:[{key:'petal-4',angle:15,length:95,lift:-15,color:'#c73651'}]},
 {...singles[3].recipe,path:[[0,0],[140,280],[500,880]]}]
rows.push({meta:{name:'free'},sel:user},{meta:{name:'old'},sel:bothHands(Array.from({length:5},plain))})
let n=0
const imported=await readArchive(await archiveFile(rows),()=>String(++n))
assert.equal(imported.length,7)
assert.deepEqual(imported.map(a=>a.sel),rows.map(a=>a.sel))
const s=user.R[3],mirror=flipDesign(s)
assert.equal(mirror.patternFlip,true)
assert.deepEqual(flipDesign(mirror),s)
const spec={W:12,L:20}
const to=transferDesign(s,plain(),spec,spec,['pattern'])
assert.deepEqual(to.atelier,s.atelier)
to.atelier[0].leaves[0].color='#111111'
assert.equal(s.atelier[0].leaves[0].color,'#c73651')
for(const groups of [['all'],['pattern']]){
 for(const exact of [true,false]){
  const clone=transferDesign(s,plain(),spec,spec,groups,exact)
  clone.atelier[1].path[1][0]=200
  assert.equal(s.atelier[1].path[1][0],140)
 }
}
assert.equal(transferDesign(s,plain(),spec,spec,['color']).atelier,undefined)
for(const recipe of [[{...singles[3].recipe,path:[[0,0],[0,881]]}],
 [{...catalog[3].recipe,leaves:[{key:'petal-5',color:'#ccc',angle:90}]}],
 Array(5).fill(catalog[0].recipe),Array(17).fill(singles[0].recipe)]){
 const sample=structuredClone(user)
 sample.R[0].atelier=recipe
 const payload=await archiveFile([{meta:{name:'invalid'},sel:sample}])
 await assert.rejects(readArchive(payload,()=>String(++n)))
}
console.log('25 presets, custom petals and strokes, legacy data, double flip, partial copies, and invalid archives OK')
