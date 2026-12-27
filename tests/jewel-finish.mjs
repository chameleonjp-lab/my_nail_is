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
