// Carry finished sets, including photographs' source artwork, through the actual
// binary file codec, then compare the reopened records and the pixel buffers.
import assert from 'node:assert/strict'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {collections,collectionDesign} from '../src/collections.js'
import {pack,unpack,differingNails} from '../src/works.mjs'
import {archiveFile,readArchive} from '../src/archives.mjs'
globalThis.document={createElement:()=>createCanvas(1,1)}
const png=async c=>new Uint8Array(c.toBuffer('image/png'))
const image=async (blob,w,h)=>{
 const im=await loadImage(Buffer.from(await blob.arrayBuffer()))
 const c=createCanvas(w,h)
 c.getContext('2d').drawImage(im,0,0)
 return c
}
const pixels=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data
let total=0
for(const [i,item] of collections.entries()){
 const design=collectionDesign(i)
 design.R[0].back={hex:'#884455',art:1}
 design.L[0].otherFit={...design.L[0],hex:'#ab98bc'}
 const sel=await pack(design,png)
 const meta={name:item.name,side:'L',cursor:{side:'L',id:item.focus,under:true,tab:1},sheetMemo:'左薬指に石'}
 const blob=await archiveFile([{meta,sel}])
 const [parsed]=await readArchive(blob,()=>item.key)
 assert.deepEqual(differingNails(parsed.sel,sel),[],item.key)
 assert.equal(parsed.meta.sheetMemo,meta.sheetMemo)
 assert.equal(parsed.meta.cursor.under,true)
 const restored=await unpack(parsed.sel,image)
 for(const h of ['L','R'])for(const [j,nail] of restored[h].entries()){
  if(!nail.layer)continue
  const expected=design[h][j].layer
  const original=await image(new Blob([await png(expected)]),expected.width,expected.height)
  assert.ok(Buffer.from(pixels(original)).equals(Buffer.from(pixels(nail.layer))),item.key+' '+h+j)
  total++
 }
 console.log('Archive',item.key,blob.size)
}
assert(total>0)
console.log('PASS',collections.length,'complete sets, 90 nails,',total,'PNG layers')
