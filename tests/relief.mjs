import assert from 'node:assert/strict'
import {DoubleSide,Raycaster,Vector3,PlaneGeometry} from 'three'
import {reliefObject,fitThreads} from '../src/relief.js'
import {pack,unpack} from '../src/works.mjs'

const make=(kind,relief={})=>reliefObject({kind,color:'#3e9992',relief})
const geometry=o=>{
 o.updateMatrixWorld(true)
 return o.children.map(m=>[m.userData.component,m.matrix.elements,m.material.color.toArray(),m.geometry.attributes.position.array])
}
function crossings(item,componentIds,x,y){
 item.updateMatrixWorld(true)
 const parts=item.children.filter(m=>componentIds.includes(m.userData.component))
 parts.forEach(m=>m.material.side=DoubleSide)
 const ray=new Raycaster(new Vector3(x,y,1),new Vector3(0,0,-1))
 return ray.intersectObjects(parts,false).map(hit=>hit.point.z)
}
function gap(item,ids,x,y){
 const z=crossings(item,ids,x,y)
 assert.equal(z.length,4,'expected separate upper and lower solids')
 assert.ok(z[0]>z[1]&&z[1]>z[2]&&z[2]>z[3])
 return z[1]-z[2]
}

for(const kind of [18,19,20,21,22]){
 const part={kind,color:'#277992',relief:{0:{bend:90,base:20},lines:[{points:[[-.22,.15],[0,.13],[.31,-.18]],width:33}]}}
 const original=geometry(reliefObject(part))
 const saved=await unpack(await pack(part))
 assert.deepEqual(geometry(reliefObject(saved)),original)
 for(const row of original)assert.ok(row[3].every(Number.isFinite))
}
for(const [kind,id,change] of [[18,5,{bend:100}],[18,3,{base:20}],[21,0,{bend:5}],[21,1,{base:80}],[21,2,{bend:90}]]){
 const a=geometry(make(kind)),b=geometry(make(kind,{[id]:change}))
 assert.notDeepEqual(a,b)
 assert.deepEqual(a.filter(r=>r[0]!==id),b.filter(r=>r[0]!==id))
}
for(const bend of [0,50,100]){
 const flower=make(18,{0:{bend:100-bend},5:{bend}})
 assert.ok(gap(flower,[0,5],.065,.19)>.05)
 const tie=flip=>make(19,{2:{bend,flip}})
 const first=gap(tie(false),[2],0,-.112)
 assert.ok(Math.abs(first-(.034+.001*bend))<.0001)
 assert.ok(Math.abs(gap(tie(true),[2],0,-.112)-first)<.0001)
 assert.ok(gap(make(20,{0:{bend}}),[0],0,.455-.91/12)>.01)
}
console.log('立体の再読込、部分編集、花びら・結び・編み目の上下間隔を確認')
const surface=new PlaneGeometry(1.4,1.4,32,32)
const p=surface.attributes.position
for(let j=0;j<p.count;j++)p.setZ(j,-.4*p.getX(j)**2)
for(const kind of [20,22]){
 const item=make(kind)
 fitThreads(item,surface)
 const shape=geometry(item).map(r=>r[3].slice())
 item.rotation.z=1.1
 fitThreads(item,surface)
 assert.notDeepEqual(geometry(item).map(r=>r[3]),shape)
 item.rotation.z=0
 fitThreads(item,surface)
 assert.deepEqual(geometry(item).map(r=>r[3]),shape)
 for(const m of item.children){
  const a=m.geometry.attributes.position
  const clearance=Array.from({length:a.count},(_,i)=>a.getZ(i)+.4*a.getX(i)**2)
  assert.ok(Math.min(...clearance)>-.0003&&Math.min(...clearance)<.004)
 }
}
console.log('曲面上で編み糸と立体線を回した後の接地と復元を確認')

// New meshes remain opt-in. The saved low-detail versions keep their original shape.
for(const kind of [18,19,20,21]){
 assert.deepEqual(geometry(make(kind,{fine:false})),geometry(make(kind)))
 const part={kind,color:'#b9d59b',relief:{fine:true,horns:true,body:true,hornSize:79,sheer:30,0:{bend:83,sheer:53}}}
 const saved=await unpack(await pack(part))
 assert.deepEqual(saved,part)
 const item=reliefObject(saved)
 assert.deepEqual(geometry(item),geometry(reliefObject(part)))
 for(const m of item.children){
  const {position,normal,color}=m.geometry.attributes
  assert.ok(normal.array.every(Number.isFinite))
  if(color)assert.ok(color.array.every(v=>v>=0&&Number.isFinite(v)))
  const v=new Vector3()
  for(let j=0;j<position.count;j++){
   v.fromBufferAttribute(position,j).applyMatrix4(m.matrixWorld)
   assert.ok(v.z>=-1e-6&&Math.hypot(v.x,v.y)<=.54,'接地面と配置判定の内側に収まること')
  }
 }
}
for(const [kind,id,change] of [[18,0,{color:'#a98ff5'}],[18,7,{bend:5}],[21,0,{bend:85}],[21,1,{base:24}]]){
 const relief={fine:true,horns:true,body:true}
 const a=geometry(make(kind,relief)),b=geometry(make(kind,{...relief,[id]:change}))
 assert.notDeepEqual(a,b)
 assert.deepEqual(a.filter(r=>r[0]!==id),b.filter(r=>r[0]!==id))
}
for(const bend of [0,50,100]){
 const flower=make(18,{fine:true,sheer:40,0:{bend,sheer:0},5:{bend:100-bend}})
 assert.equal(flower.children[0].material.transparent,false)
 assert.equal(flower.children[5].material.opacity,.6)
 assert.ok(gap(flower,[0,5],.065,.19)>.05)
 for(const flip of [false,true]){
  const tie=make(19,{fine:true,2:{bend,flip}})
  assert.ok(Math.abs(gap(tie,[2],0,-.112)-(.05+.001*bend))<.0001)
  const knit=make(20,{fine:true,0:{bend,flip}})
  assert.ok(gap(knit,[0],0,.455-.91/12)>.02)
  fitThreads(knit,surface)
  const initial=geometry(knit).map(r=>r[3].slice())
  knit.rotation.z=1.4
  fitThreads(knit,surface)
  assert.notDeepEqual(geometry(knit).map(r=>r[3]),initial)
  knit.rotation.z=0
  fitThreads(knit,surface)
  assert.deepEqual(geometry(knit).map(r=>r[3]),initial)
 }
}
console.log('高精細の切替、再読込、部分編集、透け方、上下間隔、曲面への接地を確認')

// Crossing the projection threshold must not reshape the previous stroke.
const stroke={points:[[-.191,.084],[-.113,.036],[.084,.021],[.195,-.126]],width:24}
const morePoints={points:Array.from({length:30},(_,j)=>[(j-15)*.016,.117])}
for(const kind of [18,19,20,21]){
 const before=make(kind,{fine:true,lines:[stroke]}).children.at(-1)
 const after=make(kind,{fine:true,lines:[stroke,morePoints]}).children.at(-2)
 const p=before.geometry.attributes.position.array
 assert.ok(after.geometry.attributes.position.array.every((v,i)=>Math.abs(v-p[i])<.00001))
}
console.log('立体線を追加しても既存の線が移動しないことを確認')

// Verify that the software rendering path treats petal opacity as a material
// change. The opaque centre and background must not shift when it changes.
{
 const {createCanvas}=await import('@napi-rs/canvas')
 const {softwareRenderer}=await import('../src/cpu.js')
 const {Scene,OrthographicCamera,Mesh,MeshPhysicalMaterial}=await import('three')
 const oldDocument=globalThis.document
 globalThis.document={createElement:()=>createCanvas(1,1)}
 const renderer=softwareRenderer(true)
 if(oldDocument===undefined)delete globalThis.document
 else globalThis.document=oldDocument
 renderer.setSize(108,108)
 const camera=new OrthographicCamera(-.54,.54,.54,-.54,.1,10)
 camera.position.z=2
 const render=sheer=>{
  const scene=new Scene()
  scene.add(new Mesh(new PlaneGeometry(2,2),new MeshPhysicalMaterial({color:'#f69474'})))
  scene.add(make(18,{fine:true,sheer}))
  renderer.render(scene,camera)
  return renderer.domElement.getContext('2d').getImageData(0,0,108,108).data
 }
 const opaque=render(0),sheer=render(60)
 const sample=(image,x,y)=>image.slice((y*108+x)*4,(y*108+x+1)*4)
 assert.deepEqual(sample(opaque,54,54),sample(sheer,54,54))
 assert.deepEqual(sample(opaque,4,4),sample(sheer,4,4))
 assert.notDeepEqual(sample(opaque,54,17),sample(sheer,54,17))
}
console.log('ソフトウェア描画でも花びらだけが透けることを確認')
