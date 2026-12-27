import * as T from 'three'
import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {softwareRenderer} from '../src/cpu.js'
import {collision,decorateNail,glass,nestle,seat} from '../src/jewels.js'
import {copyPair,removePart} from '../src/mounting.js'

globalThis.document={createElement:()=>createCanvas(1,1)}
const size=160,camera=new T.OrthographicCamera(-.004,.004,.004,-.004,.01,5)
camera.position.z=1
const scene=new T.Scene(),renderer=softwareRenderer(true)
renderer.setSize(size,size)
const nail=new T.Mesh(new T.PlaneGeometry(.014,.022,32,45),new T.MeshPhysicalMaterial({color:'#ccaab5'}))
scene.add(nail)
function image(){
 renderer.render(scene,camera)
 return renderer.domElement.getContext('2d').getImageData(0,0,size,size).data
}
const sample={u:.5,v:.5,size:3.5,kind:0,color:'#87b6cb',angle:17}
const fine={...sample,fine:true}
const contrast=[]
for(let kind=0;kind<18;kind++){
 const p={...sample,kind},q={...p,fine:true}
 decorateNail(nail,[p])
 const standard=image()
 decorateNail(nail,[{...p,fine:false}])
 assert.deepEqual(image(),standard)
 decorateNail(nail,[q])
 const result=image()
 assert.notDeepEqual(result,standard)
 const mesh=nail.children[0].children[0]
 const shader={uniforms:{},fragmentShader:T.ShaderLib.physical.fragmentShader}
 mesh.material.onBeforeCompile(shader)
 assert(shader.fragmentShader.includes('texture2D(jewelField'))
 assert.equal(shader.uniforms.jewelField.value,mesh.material.userData.studio)
 assert.equal(mesh.children[0].material.userData.contact,true)
 assert.equal(collision(nail.geometry,[q]),'')
 assert(collision(nail.geometry,[q,q]))
 assert.deepEqual(nestle(nail.geometry,[q,q],1,[14,22]),nestle(nail.geometry,[p,q],1,[14,22]))
 const moved={...q,u:.57,angle:39}
 seat(nail.children[0],nail.geometry,moved)
 const live=image()
 decorateNail(nail,[moved])
 assert.deepEqual(image(),live,'shadow must follow dragging')
 if([0,1,2,6,9,12].includes(kind)){
  function deviation(pixels){
   let sum=0,squares=0,count=0
   for(let i=0;i<pixels.length;i+=4)if(result[i+1]!==standard[i+1]){
    const value=pixels[i+1]
    sum+=value;squares+=value*value;count++
   }
   return Math.round(Math.sqrt(squares/count-(sum/count)**2))
  }
  const before=deviation(standard),after=deviation(result)
  assert(after>before,[kind,before,after])
  contrast.push({kind,before,after})
 }
}
const stone={...fine,kind:2,shine:0,clarity:.8}
decorateNail(nail,[stone])
const base=nail.children[0].children[0]
const a=image()
glass(base,{...stone,shine:1})
assert.notDeepEqual(a,image())
assert(Math.abs(base.material.opacity-.2)<1e-6)
assert.equal(base.material.userData.glint.value,1)
const pair=[{...fine,kind:12},{...fine,over:0,size:1.1}]
assert.equal(collision(nail.geometry,pair),'')
const copy=copyPair(pair,1,.5,.75)
assert(copy.every(p=>p.fine))
assert.deepEqual(removePart(copy,3),copy.slice(0,3))
console.log('Clamped green-channel contrast across changed pixels',contrast)

// A shared triangle edge can pass through a pixel centre. Two layers of
// 50% shadow there would show a visible 75% diagonal across an even mask.
{
 const screen=new T.Scene()
 const tex=new T.DataTexture(new Uint8Array([255,255,255,128]),1,1)
 const m=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false})
 m.userData.contact=true
 screen.add(new T.Mesh(new T.PlaneGeometry(.008,.008,4,4),m))
 renderer.render(screen,camera)
 const pixels=renderer.domElement.getContext('2d').getImageData(0,0,size,size).data
 for(let i=3;i<pixels.length;i+=4)assert.equal(pixels[i],128,'single coverage at a shared edge')
}

// The table is physically flat even though its lower cuts reflect several
// different directions. Check support and look for an exposed circular rim.
for(const kind of [2,3,4,5]){
 const part={...fine,kind,angle:0,shine:.8,clarity:.12,color:'#e4e6ed'}
 decorateNail(nail,[part])
 const [stone,setting]=nail.children[0].children
 const {position,normal}=stone.geometry.attributes
 const lights=new Set()
 for(let i=0;i<position.count;i+=3){
  if([0,1,2].every(k=>Math.abs(position.getZ(i+k)-.34)<1e-6)){
   lights.add([normal.getX(i),normal.getY(i)].join())
  }
 }
 assert(lights.size>=8,'distinct lower facet reflections')
 const lip=setting.geometry.attributes.position
 const edge=stone.userData.plan().edge
 for(let i=0;i<lip.count;i++){
  const [x,y]=edge[i%edge.length]
  assert(Math.abs(lip.getX(i)*y-lip.getY(i)*x)<1e-7)
  assert(Math.hypot(lip.getX(i),lip.getY(i))<=Math.hypot(x,y)+1e-7)
 }
 assert.equal(collision(nail.geometry,[part,{...part,over:0,size:.9,kind:0}]),'')
 const face=image()
 nail.rotation.y=.55
 assert.notDeepEqual(image(),face)
 nail.rotation.y=0
 assert.deepEqual(image(),face)
}
for(const kind of [18,19,20,21]){
 const part={...sample,kind,relief:{fine:true,body:true}}
 decorateNail(nail,[part])
 const item=nail.children[0],shadow=item.children[0].children[0]
 assert(shadow.material.userData.contact)
 const adjusted={...part,angle:-18,u:.43}
 assert(seat(item,nail.geometry,adjusted))
 const after=image()
 decorateNail(nail,[adjusted])
 assert.deepEqual(image(),after,'edited relief shadow follows the nail after reload')
}
console.log('Single-coverage shadows, four faceted tables, fitted settings and four relief shadows passed')

// Saved pearls on the old outer lip must not disappear when bevels or
// folded fabric replace the original flat ornament.
for(const [kind,radius,angle] of [[4,47,30],[12,50,90],[18,50,15],[19,35,135]]){
 const base={...fine,angle:0,kind,size:7,relief:{fine:true}}
 const top={...fine,angle:0,size:.6,over:0,mountAt:{radius,angle}}
 const design=[base,top]
 const snapshot=structuredClone(design)
 assert.equal(collision(nail.geometry,design),'')
 decorateNail(nail,design)
 assert.equal(nail.children.length,2,'saved outer mount '+kind)
 assert.deepEqual(design,snapshot)
}
console.log('Retained off-centre mounts on drop, bow, flower and knot')

// The movable studio light must reach every material, but the thin-petal
// treatment must not be compiled for the pollen or the other relief pieces.
{
 const snapshot=sheer=>{
  const part={...fine,kind:18,relief:{fine:true,sheer}}
  decorateNail(nail,[part])
  const petals=nail.children[0].children
  const shadow=petals[0].children[0]
  assert.equal(shadow.material.userData.contact,true)
  for(const petal of petals){
   const isPetal=petal.userData.component<10
   const shader={uniforms:{},fragmentShader:T.ShaderLib.physical.fragmentShader}
   petal.material.onBeforeCompile(shader)
   assert(shader.fragmentShader.includes('directionalLights[0].direction'))
   assert.equal(shader.fragmentShader.includes('vColor.g'),isPetal)
   assert.equal(petal.material.opacity,isPetal?1-sheer/100:1)
   if(isPetal)assert(petal.geometry.attributes.color)
  }
  return {amount:shadow.material.opacity,edges:petals.map(m=>m.geometry.attributes.position.array)}
 }
 const opaque=snapshot(0),mist=snapshot(40),clear=snapshot(75)
 assert.equal(opaque.amount,1)
 assert(opaque.amount>mist.amount&&mist.amount>clear.amount&&clear.amount>0)
 assert.deepEqual(opaque.edges,clear.edges)
 for(const kind of [0,2,6,7,12]){
  decorateNail(nail,[{...fine,kind}])
  for(const piece of nail.children[0].children){
   const shader={uniforms:{},fragmentShader:T.ShaderLib.physical.fragmentShader}
   piece.material.onBeforeCompile(shader)
   assert(shader.fragmentShader.includes('directionalLights[0].direction'))
   assert(shader.fragmentShader.includes('texture2D(jewelField,keyNormal.xy'))
  }
 }
}
console.log('Moving light field, petal transparency and transmitted shadow with unchanged contact geometry passed')
