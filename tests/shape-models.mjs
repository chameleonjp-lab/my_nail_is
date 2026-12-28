import assert from 'node:assert/strict'
import * as T from 'three'
import {collision,decorateNail,onPart,nestle} from '../src/jewels.js'
import {pack,unpack} from '../src/works.mjs'
import {flipDesign} from '../src/mirror.mjs'
import {validForm,maxPartSize,copySize} from '../src/shape-data.mjs'

const nail=new T.Mesh(new T.PlaneGeometry(.014,.022,32,45),new T.MeshPhysicalMaterial())
const p={u:.5,v:.5,size:8,kind:18,color:'#f2b9b3',angle:-16,form3d:{mode:'flower',count:7,tiers:3,petals:[null,{color:'#23d856',turn:31,length:80}]}}
assert.equal(maxPartSize,12)
assert.equal(copySize(p,2),12)
assert.equal(copySize({size:5},2),7)
for(const v of [true,[],{'count':3.5},{tiers:4},{width:Infinity},{mode:'unknown'},{depth:156},{bezel:-1},{whiskers:1},{petals:[{turn:36}]},{petals:Array(31).fill(null)},{petals:[{color:'#fff'}]}]){
 assert.equal(validForm(v),false)
 assert.ok(collision(nail.geometry,[{...p,form3d:v}]))
}
assert.ok(collision(nail.geometry,[{...p,size:12.1}]))
assert.equal(collision(nail.geometry,[{...p,size:12}]),'')
assert.ok(collision(nail.geometry,[p,p]))
assert.deepEqual(flipDesign(flipDesign({parts:[p]})).parts,[p])
const restored=await unpack(await pack(p))
assert.deepEqual(restored,p)
function show(q){
 assert.equal(collision(nail.geometry,[q]),'')
 decorateNail(nail,[q])
 assert.equal(nail.children.length,1)
 const item=nail.children[0]
 assert.equal(item.children[0].children[0].material.userData.contact,true)
 for(const m of item.children){
  for(const key of ['position','normal'])assert(m.geometry.attributes[key].array.every(Number.isFinite))
  m.updateMatrix()
  assert(m.matrix.elements.every(Number.isFinite))
 }
 return item.children
}
const petals=show(restored).filter(m=>m.userData.petal!=null)
assert.equal(petals.length,21)
assert.equal(petals[1].material.color.getHexString(),'23d856')
assert(onPart(p,[14,22],.5,.5))
assert(!onPart(p,[14,22],.01,.01))
const tests=[[11,{mode:'flower'}],[12,{mode:'bow'}],[19,{mode:'cord',loops:3}],[19,{mode:'bow',tail:120,outline:true}],[14,{mode:'leaf'}],[0,{mode:'pearl'}],[8,{mode:'solid'}]]
for(const pose of ['head','front','side','back'])tests.push([21,{mode:'animal',pose,ears:'cat',wool:95,whiskers:true}])
for(const cut of ['round','oval','square','pear','marquise','octagon'])tests.push([5,{mode:'stone',cut,bezel:98,rim:'#bd7637'}])
for(const [kind,f] of tests){
 const q={...p,kind,form3d:{...f,mirror:true,width:109,length:93,depth:71,opacity:78},relief:{fine:true,horns:true}}
 show(q)
}
const water={...p,kind:4,size:3.5,form3d:{mode:'drop',point:6,opacity:22}}
assert.equal(show(water)[0].material.transmission,.78)
const q=nestle(nail.geometry,[p,water],1,[14,22],2.2)
assert(q)
assert.equal(collision(nail.geometry,[p,q]),'')
const top={...water,size:1.2,over:0}
assert.equal(collision(nail.geometry,[p,top]),'')
decorateNail(nail,[p,top])
assert.equal(nail.children.length,2)
console.log('立体の保存、反転、配置と重なり、形の範囲、各部の描画用データを確認')

// The fallback renderer must show the pigment underneath a clear drop.
import {softwareRenderer} from '../src/cpu.js'
import {createCanvas} from '@napi-rs/canvas'
globalThis.document={createElement:()=>createCanvas(1,1)}
const scene=new T.Scene(),camera=new T.OrthographicCamera(-.003,.003,.003,-.003,.01,5)
camera.position.z=1
scene.add(nail)
nail.material.color.set('#941b47')
const renderer=softwareRenderer(true)
renderer.setSize(120,120)
function center(opacity){
 decorateNail(nail,[{...water,color:'#ffffff',form3d:{...water.form3d,opacity}}])
 renderer.render(scene,camera)
 const pix=renderer.domElement.getContext('2d').getImageData(49,49,22,22).data
 let green=0
 for(let i=1;i<pix.length;i+=4)green+=pix[i]
 return green/(22*22)
}
assert(center(12)+60<center(100))
console.log('簡易描画の水滴で下の色が透けることを確認')

import {partSpan,seat} from '../src/jewels.js'
const bow={...p,angle:0,size:12,kind:19,form3d:{mode:'bow',width:175,left:115,right:115,seatWidth:27,seatLength:16}}
const span=partSpan(bow,17)
assert(span.percent>100)
assert.equal(span.percent,100*span.mm/17)
const knot={...water,kind:0,form3d:null,over:0,size:1.4,angle:0}
function mounting(q){
 decorateNail(nail,[q,knot])
 assert.equal(nail.children.length,2)
 const [base,top]=nail.children
 const coords=component=>base.children.filter(m=>m.userData.component===component).map(m=>m.geometry.attributes.position.array)
 return {right:coords(1),left:coords(0),top:top.position.toArray(),knot:coords(3),tail:coords(2)}
}
const fixed=mounting(bow)
const edit={...bow,form3d:{...bow.form3d,tailLeft:124,curlLeft:-82,left:62,bandLeft:47,spinLeft:28}}
const moved=mounting(edit)
assert.deepEqual(fixed.right,moved.right)
assert.deepEqual(fixed.knot,moved.knot)
assert.deepEqual(fixed.top,moved.top)
assert.notDeepEqual(fixed.left,moved.left)
assert.notDeepEqual(fixed.tail[0],moved.tail[0])
assert.deepEqual(fixed.tail[1],moved.tail[1])
const curved=new T.PlaneGeometry(.017,.021,48,54),attr=curved.attributes.position
for(let i=0;i<attr.count;i++)attr.setZ(i,-.042*attr.getX(i)**2*1000)
curved.computeVertexNormals()
const base=nail.children[0],pad=base.children.at(-1).geometry
assert(seat(base,curved,edit))
const fitted=pad.attributes.position.array.slice()
assert.ok(Math.min(...fitted)<-.001)
assert(seat(base,curved,{...edit,angle:84}))
assert(seat(base,curved,edit))
assert.deepEqual(pad.attributes.position.array,fitted)
const edge=show({...p,form3d:{mode:'flower',count:6,tiers:2,edging:51,edge:'#ab941f',fill:0,petals:[{hidden:true}]}})
assert.equal(edge.filter(m=>m.userData.edging).length,11)
for(const m of edge.filter(m=>m.userData.edging))assert.equal(m.material.color.getHexString(),'ab941f')
const animal={...p,kind:21,form3d:{mode:'animal',pose:'front',legs:2}}
const features=q=>show(q).filter(m=>m.userData.component>=4).map(m=>[m.userData.component,m.position.toArray(),m.geometry.attributes.position.array])
const normal=features(animal)
const changed=features({...animal,form3d:{...animal.form3d,eyeLeft:155,yLeft:7}})
assert.notDeepEqual(normal,changed)
assert.deepEqual(normal.filter(v=>v[0]===5),changed.filter(v=>v[0]===5))
console.log('爪幅に対する比率、結び目に固定した石、接地、独立した輪・尾・花の縁・片目を確認')
const customFace=show({...animal,form3d:{...animal.form3d,hideMouth:true,hideEyes:true},
 relief:{fine:true,lines:[{points:[[-.05,.12],[.01,.1],[.06,.12]],color:'#411719'}]}})
assert.equal(customFace.filter(m=>m.userData.component===4).length,0)
assert.equal(customFace.filter(m=>m.userData.component===6).length,1)

// The anchor can stay on the nail while a long loop strikes the next finger.
const neighbour=new T.Mesh(new T.PlaneGeometry(.013,.020,7,7),new T.MeshPhysicalMaterial())
const hand={nails:[nail,neighbour],caps:[],spec:[{W:14,L:22},{W:13,L:20}]}
neighbour.position.set(.015,.001,.0015)
assert.equal(collision(nail.geometry,[{...bow,form3d:{...bow.form3d,width:95}}],nail,hand,0),'')
assert.match(collision(nail.geometry,[bow],nail,hand,0),/ほかの指/)
neighbour.position.x=.03
assert.equal(collision(nail.geometry,[bow],nail,hand,0),'')
