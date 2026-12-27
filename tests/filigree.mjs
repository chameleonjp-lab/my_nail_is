import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {trims} from '../src/filigree.js'
import {sealLayer,hitSeal,cutSeals} from '../src/stickers.js'
import {pack,unpack} from '../src/works.mjs'

globalThis.document={createElement:()=>createCanvas(1,1)}
const sample=style=>({kind:'water',pattern:0,x:.5,y:.5,size:1,angle:0,opacity:73,
 detail:{style,count:13,weight:7,curve:0,primary:'#0b4252',secondary:'#fcba53'}})
function pixels(sheet,ratio){
 const image=sealLayer([sheet],ratio)
 return image.getContext('2d').getImageData(0,0,512,896).data
}
let cases=0
for(const style of Object.keys(trims)){
 const s=sample(style),loaded=await unpack(await pack(s))
 for(const ratio of [.48,1.8]){
  const a=pixels(s,ratio),b=pixels(loaded,ratio)
  assert(a.some((v,k)=>k%4===3&&v>15),style+' is blank')
  assert.deepEqual(a,b)
  assert.notDeepEqual(a,pixels({...s,opacity:22},ratio))
  assert.notDeepEqual(a,pixels({...s,detail:{...s.detail,primary:'#c62a6d'}},ratio))
  cases++
 }
}
const ring=sample('ring')
assert.equal(hitSeal([ring],1,{x:.5,y:.5}),-1)
assert.equal(hitSeal([ring],1,{x:.5,y:.38}),0)
const line=sample('strand')
const faint={...line,size:.55,opacity:18,detail:{...line.detail,weight:2}}
const stroke=createCanvas(256,448)
stroke.getContext('2d').fillRect(0,0,16,16)
const remaining=cutSeals([faint],1,stroke)
assert.equal(remaining.length,1)
assert.deepEqual(pixels(remaining[0],1),pixels(faint,1))
stroke.getContext('2d').fillRect(0,0,256,448)
assert.equal(cutSeals(remaining,1,stroke).length,0)
assert.notDeepEqual(pixels(line,1),pixels({...line,detail:{...line.detail,curve:72}},1))
const old={kind:'water',pattern:2,x:.5,y:.45,angle:0,size:1}
assert.deepEqual(pixels(old,1),pixels({...old,opacity:100},1))
console.log('Colour, alpha, consistent shape after reopening and hit testing',cases)
