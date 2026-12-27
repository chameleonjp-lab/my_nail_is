// Test the actual recipe values, including the data crossing the storage boundary.
import assert from 'node:assert/strict'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {BufferGeometry,Float32BufferAttribute} from 'three'
import {collectionDesign,collections,prepareCollection} from '../src/collections.js'
import {shape} from '../src/forms.mjs'
import {tipSpec} from '../src/tip-size.mjs'
import {collision} from '../src/jewels.js'
import {changePart} from '../src/mounting.js'
import {pack,unpack} from '../src/works.mjs'
import R from '../dist/R.json' with {type:'json'}
import L from '../dist/L.json' with {type:'json'}

globalThis.document={createElement:()=>createCanvas(1,1)}
const encode=c=>new Uint8Array(c.toBuffer('image/png'))
async function decode(blob,w,h){
 const c=createCanvas(w,h)
 c.getContext('2d').drawImage(await loadImage(new Uint8Array(await blob.arrayBuffer())),0,0)
 return c
}
function face(p,s){
 const {v,uv,f}=shape(tipSpec(p,s),s.j,s.E,true),g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute(v.flat(),3));g.scale(.001,.001,.001)
 g.setAttribute('uv',new Float32BufferAttribute(uv.flat(),2));g.setIndex(f.flat());g.computeVertexNormals()
 return g
}
assert.equal(new Set(collections.map(c=>c.key)).size,9)
let nails=0,parts=0
for(const [index,c] of collections.entries()){
 for(let step=0;step<3;step++){
  const before=await prepareCollection(index,step)
  const restored=await unpack(structuredClone(await pack(before,encode)),decode)
  for(const [side,dims] of Object.entries({R,L})){
   assert.equal(restored[side].length,5)
   for(const [i,s] of restored[side].entries()){
    const a=before[side][i],label=[c.key,step,side,i].join(' ')
    assert.deepEqual({...s,layer:null},{...a,layer:null},label)
    if(a.layer){
     assert.deepEqual(s.layer.optics,a.layer.optics,label)
     assert.deepEqual(encode(s.layer),encode(a.layer),label)
    }
    if(!step)assert(!s.parts&&!s.layer&&!s.weave&&!s.seals&&!s.band)
    if(s.parts){
     const g=face(dims[i],s)
     assert.equal(collision(g,s.parts),'',label)
     if(c.key==='winter'&&i===3){
      assert.equal(s.parts.length,14)
      assert.equal(s.parts.filter(p=>p.over===0).length,13)
      assert.equal(s.parts[1].kind,12)
      for(const angle of [60,180,-48])assert.equal(collision(g,changePart(s.parts,0,{angle,u:.48,v:.5})),'',label)
     }
     g.dispose()
     parts+=s.parts.length
    }
    nails++
   }
  }
 }
 console.log(c.key,'OK')
}
let visits=0
assert.equal(await prepareCollection(5,2,()=>++visits<3),null)
assert.equal(visits,3)
const last=collectionDesign(0)
assert.equal(last.L[2].layer,last.R[2].layer)
const kept=last.L[2].layer
last.R[2].layer=null
assert.equal(last.L[2].layer,kept)
last.R[2].layer=kept
assert.notEqual(last.L[3].parts[1].mountAt,last.R[3].parts[1].mountAt)
assert.notEqual(last.R[3].parts,last.L[3].parts)
assert.equal(last.R[0].parts.length,12)
assert.equal(last.R[2].layer.optics.powders[0].count,2200)
assert.equal(last.R[2].layer.optics.band.profile,'center')
assert.equal(collectionDesign(1).R[2].weave.front,true)
assert.equal(collectionDesign(5).R[1].band.ink,'body')
assert.equal(collectionDesign(8).R[0].tipSize.width,17)
console.log({nails,parts})
