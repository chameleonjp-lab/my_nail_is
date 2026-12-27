import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {shape} from '../src/forms.mjs'
import {wideTip,tipSpec,fitInk,edgeParts} from '../src/tip-size.mjs'
import {ratioOf} from '../src/stickers.js'
import {pack,unpack} from '../src/works.mjs'
globalThis.document={createElement:()=>createCanvas(1,1)}
const hand={W:11,L:14,R:8},size={width:11,length:21}
const old=shape(hand,4,7,true)
const ink=createCanvas(512,896),c=ink.getContext('2d')
c.fillStyle='#277d82'
for(let x of [124,310]){
 c.beginPath()
 c.ellipse(x,350,512/11,896/21,0,0,2*Math.PI)
 c.fill()
}
for(let i=0;i<5;i++){
 const s={E:7,cap:true,tipSize:wideTip(i)}
 const p=tipSpec(hand,s),{width,length}=s.tipSize
 const {v,uv}=shape(p,4,7,true)
 assert.equal(p.W,width)
 assert.equal(p.L+7,length)
 assert.equal(v.length,old.v.length)
 for(const [j,[x,y,z]] of v.entries()){
  assert(Number.isFinite(z))
  assert(Math.abs((uv[j][0]-.5)*width-x)<1e-6)
  assert(Math.abs((1-uv[j][1])*length-y)<1e-6)
 }
 const seal=ratioOf(p,s)*length/896
 assert(Math.abs(seal-width/512)<1e-8)
 const test=fitInk(ink,size,s.tipSize)
 const pix=test.getContext('2d').getImageData(0,0,512,896).data
 let l=512,r=0,t=896,b=0
 for(let y=0;y<896;y++)for(let x=0;x<225;x++)if(pix[4*(x+512*y)+3]>127){
  l=Math.min(x,l);r=Math.max(x,r);t=Math.min(y,t);b=Math.max(y,b)
 }
 assert(r>l&&b>t)
 assert(Math.abs((r-l+1)*width/512-(b-t+1)*length/896)<.075)
 assert.deepEqual(edgeParts([{size:1,u:.5,v:.5},{size:2,u:.02,v:.5}],s.tipSize),[2])
 const design={...s,otherFit:{hex:'#a17063',E:7,j:4}}
 assert.deepEqual(await unpack(await pack(design)),design)
}
assert.deepEqual(shape(hand,4,7,true),old)
console.log('Five independent dimensions, seal aspect, isolated dots, edges and restore data OK')

