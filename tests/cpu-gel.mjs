import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import * as T from 'three'
import {softwareRenderer} from '../src/cpu.js'
import {setStudioAxis} from '../src/reflection.js'
import {trueColour} from '../src/optics.js'

globalThis.document={createElement:()=>createCanvas(1,1)}
const size=160,span=.02
const renderer=softwareRenderer(true),scene=new T.Scene()
renderer.setSize(size,size)
const camera=new T.OrthographicCamera(-span/2,span/2,span/2,-span/2,.01,3)
camera.position.z=1
const image=createCanvas(size,size),ctx=image.getContext('2d'),back=new T.CanvasTexture(image)
const ground=new T.Mesh(new T.PlaneGeometry(span,span),new T.MeshBasicMaterial({map:back}))
ground.position.z=-.01
const colour=createCanvas(64,64),paint=colour.getContext('2d')
const mat=new T.MeshPhysicalMaterial({map:new T.CanvasTexture(colour),transparent:true,roughness:.22,clearcoat:.85})
mat.map.flipY=false
trueColour(mat,true)
const gel=mat.userData.gel={ior:1.49,thickness:.001}
const cap=new T.Mesh(new T.PlaneGeometry(span,span,12,12),mat)
// Submit the translucent surface first to verify opaque background ordering.
scene.add(cap,ground)
const {normal}=cap.geometry.attributes
function turn(x,y){
 const z=Math.sqrt(1-x*x-y*y)
 for(let i=0;i<normal.count;i++)normal.setXYZ(i,x,y,z)
 normal.needsUpdate=true
}
function coat(alpha){
 paint.clearRect(0,0,64,64)
 paint.fillStyle='rgba(180,55,75,'+alpha+')';paint.fillRect(0,0,64,64)
 mat.map.needsUpdate=true
}
function render(){
 renderer.render(scene,camera)
 return renderer.domElement.getContext('2d').getImageData(0,0,size,size).data
}
function backdrop(lines=true){
 ctx.fillStyle='#ebc5b4';ctx.fillRect(0,0,size,size)
 if(lines){
  ctx.fillStyle='#442728';ctx.fillRect(78,0,4,size);ctx.fillRect(0,78,size,4)
  ctx.fillStyle='#ff0000';ctx.fillRect(0,0,size,8)
 }
 back.needsUpdate=true
}
const red=(pixels,x,y)=>pixels[4*(y*size+x)]
function position(px,vertical=false,cross=49){
 const value=i=>vertical?red(px,cross,i):red(px,i,cross)
 const mid=value(54)
 let area=0,sum=0
 for(let i=57;i<=103;i++){
  const d=Math.max(0,mid-value(i))
  area+=d;sum+=d*(i-79.5)
 }
 return [sum/area,area]
}
const near=(actual,expected,tolerance=.08)=>assert(Math.abs(actual-expected)<tolerance,[actual,expected])
backdrop()
turn(0,0)
const flat=render()
assert(red(flat,20,2)>red(flat,20,158),'canvas top stays at the top')
near(position(flat)[0],0)
const eta=1/gel.ior,shift=gel.thickness*size/span*.6*(1-eta*.8/Math.sqrt(1-eta**2*.36))
for(const [x,y] of [[.6,0],[-.6,0],[0,.6],[0,-.6]]){
 turn(x,y)
 near(position(render(),!!y)[0],Math.sign(x||-y)*shift)
}
turn(.6,0)
const clear=render()
gel.thickness=.0005
near(position(render())[0],shift/2)
gel.thickness=.001
coat(.42)
const tinted=render()
near(position(tinted)[0],shift)
assert(position(tinted)[1]<position(clear)[1]&&position(tinted)[1]>0)
coat(1)
const opaque=render()
gel.ior=1
assert.deepEqual(render(),opaque,'opaque polish cannot refract the background')
coat(0)
near(position(render())[0],0)
gel.ior=1.49
ground.visible=false
const noBackdrop=render()
gel.thickness=0
assert.deepEqual(render(),noBackdrop,'empty alpha stays empty under the reflection')
ground.visible=true
backdrop(false)
const uniform=render()
gel.thickness=.001
assert.deepEqual(render(),uniform,'a uniform backdrop does not acquire a fringe')
backdrop()
const depth=new T.BufferAttribute(new Float32Array(normal.count),1)
cap.geometry.setAttribute('gelDepth',depth)
near(position(render())[0],0)
for(let i=0;i<depth.count;i++)depth.setX(i,cap.geometry.attributes.uv.getY(i)*.001)
depth.needsUpdate=true
const variable=render()
for(const y of [25,136])near(position(variable,false,y)[0],shift*(1-(y+.5)/size))
// A tool or a gem in front of the nail must not enter its refraction.
const tool=new T.Mesh(new T.PlaneGeometry(.0005,span),new T.MeshBasicMaterial({color:0x00ff00}))
tool.position.z=.005
scene.add(tool)
const occluded=render()
assert.equal(occluded[4*(size*25+82)+1],uniform[4*(size*25+82)+1])
assert.equal(occluded[4*(size*25+80)+1],255)
scene.remove(tool)

// Even with a cached nail, a new light, a changed backing texture or a new
// normal map must change the result. Restore each input and compare pixels.
const moving=new T.Mesh(new T.PlaneGeometry(.001,.001),new T.MeshBasicMaterial())
moving.userData.moving=true;moving.position.x=.04
scene.add(moving)
coat(1);turn(-.21,.05)
const smooth=render(),w=64,h=112
const data=new Uint8Array(w*h*4)
for(let i=0;i<data.length;i+=4)data.set([128,128,255,255],i)
mat.normalMap=new T.DataTexture(data,w,h)
mat.normalScale.set(.18,.18)
assert.deepEqual(render(),smooth,'neutral tangent normal keeps brightness')
for(let i=0;i<w*h;i++)data[4*i]=45
mat.normalMap.needsUpdate=true
const constant=render()
assert.notDeepEqual(constant,smooth)
for(let i=0;i<size*size;i++)assert.equal(constant[i*4],constant[0],'constant slope cannot produce scan lines')
for(let i=0;i<w*h;i++)data[4*i]=i%8<4?45:211
mat.normalMap.needsUpdate=true
const woven=render()
assert.notDeepEqual(woven,smooth)
setStudioAxis(Math.PI/2,false)
assert.notDeepEqual(render(),woven)
setStudioAxis(0,false)
assert.deepEqual(render(),woven)
mat.normalMap=null
coat(0);turn(.6,0)
const old=render()
backdrop(false)
assert.notDeepEqual(render(),old)
backdrop()
assert.deepEqual(render(),old)
depth.array.fill(0);depth.needsUpdate=true
near(position(render())[0],0)
depth.array.fill(.001);depth.needsUpdate=true
near(position(render())[0],shift)
camera.zoom=2
near(position(render())[0],2*shift)
console.log('CPU gel: four refraction directions, local thickness, tint, alpha, occlusion, relief and cache passed')
