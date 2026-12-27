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
