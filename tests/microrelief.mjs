import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {MeshPhysicalMaterial,Texture,LinearMipmapLinearFilter} from 'three'
import {applyMicrorelief} from '../src/microrelief.js'
import {defaultBand,defaultWeave} from '../src/band.mjs'
import {collectionHand,collections} from '../src/collections.js'
import {tipSpec} from '../src/tip-size.mjs'
import {bakePowder} from '../src/powder.mjs'
import {optical} from '../src/optics.js'
import R from '../dist/R.json' with {type:'json'}

globalThis.document={createElement:()=>createCanvas(1,1)}
let releases=0
function relief(s,i=2,powder){
 const p=tipSpec(R[i],s),length=p.L+(s.E||0)
 const m=new MeshPhysicalMaterial({map:new Texture()})
 const tx=applyMicrorelief(m,s,p.W,length,p,powder)
 assert.equal(tx,m.normalMap)
 assert.equal(tx.flipY,false)
 assert.equal(tx.generateMipmaps,true)
 assert.equal(tx.minFilter,LinearMipmapLinearFilter)
 assert.equal(m.normalScale.x,m.normalScale.y)
 assert(m.normalScale.x>0&&m.normalScale.x<.25)
 const {width:w,height:h,data}=tx.image
 assert((w===256&&h===448)||(w===64&&h===112))
 assert.equal(data.length,w*h*4)
 assert.deepEqual([...data.slice(0,4)],[128,128,255,255])
 let disposed=0
 tx.addEventListener('dispose',()=>disposed++)
 m.dispose();m.dispose()
 assert.equal(disposed,1)
 releases++
 return data
}
function rms(data,start=0,end=1){
 const n=data.length/4
 let total=0,count=0
 for(let i=Math.floor(start*n);i<Math.floor(end*n);i++){
  const u=data[i*4]-127.5,v=data[i*4+1]-127.5
  total+=u*u+v*v-.5
  count++
 }
 return Math.sqrt(total/count)
}
const plain=relief({cap:true})
assert(rms(plain)>0&&rms(plain)<4)
assert.equal(applyMicrorelief(new MeshPhysicalMaterial({map:new Texture()}),{sheer:3},10,15),undefined)
const grid={...defaultWeave(),kind:'grid',x:{width:6,angle:0,spacing:32,offset:0,color:'#101010'},y:null}
const recipe={weave:grid,cap:true,E:4}
const normal=relief(recipe)
const at=(u,v)=>normal[4*(u+v*256)]-127.5
assert(at(120,225)<-10&&at(135,225)>10)
assert(Math.abs(at(127,225))<1)
assert.deepEqual(normal,relief({...recipe,weave:{...grid,x:{...grid.x,color:'#eeeeee'}}}))
assert.notDeepEqual(normal,relief({...recipe,weave:{...grid,x:{...grid.x,angle:28}}}))
const tip=relief({...recipe,band:defaultBand(),weave:{...grid,zone:'tip'}})
assert(rms(tip,0,.07)>5&&rms(tip,.32,1)===0)
const brush=new Uint16Array(256*448)
brush.fill(1400,256*85,256*120)
const cut=relief({cap:true,layer:{heightMap:brush}})
assert(rms(cut,.16,.33)>8&&rms(cut,.4,1)===0)
const gel=optical(null,'coat',{kind:'magnet',color:'#337766'})
const aligned=angle=>relief({cap:true,layer:{optics:optical(gel,'magnet',{shape:'bar',distance:2,angle})}})
assert.deepEqual(aligned(0),aligned(0))
assert.notDeepEqual(aligned(0),aligned(90))
const whole=relief({...recipe,band:{...defaultBand(),fill:'clear',ink:'body',depth:24,bow:0},
 weave:{...grid,zone:'body'}})
assert(rms(whole,0,.22)===0&&rms(whole,.28,1)>5)
const seen=[]
for(const [j,c] of collections.entries()){
 const nails=collectionHand(j)
 const energy=nails.map((s,i)=>{
  const data=relief(s,i)
  if(c.key==='tweed'&&i===2){
   assert(data.some((v,k)=>k%4===3&&v<232))
   assert(data.every((v,k)=>k%4!==3||v>=185))
  }
  if(c.key==='glass')assert(rms(data,0,.08)===0)
  if(c.key==='dot')assert(rms(data,.40,1)===0)
  return rms(data)
 })
 if(c.key==='tweed')assert(energy[2]>3*energy[1])
 if(c.key==='silk'){
  const s=nails[2]
  const ground={...s,seals:[]}
  assert(energy[2]>2*rms(relief(ground,2)))
  assert.deepEqual(relief(ground,2),relief({...s,seals:s.seals.map(v=>({...v,opacity:0}))},2))
 }
 if(c.key==='navy'){
  const s=nails[1],p=tipSpec(R[1],s)
  const powder=bakePowder(s.layer.optics.powders,p.W,p.L+s.E)
  assert.deepEqual(relief(s,1,powder),relief(s,1))
  const dust=relief({...s,seals:[]},1)
  assert(rms(dust,0,.48)>0)
  assert.equal(rms(dust,.52,1),0)
 }
 assert(energy.every(x=>x>0&&x<110),c.key+' invalid or flat normal map')
 seen.push(c.key)
}
assert.equal(seen.length,9)
console.log({sets:seen.length,nails:5*seen.length,releases})
