// Test the two rendering paths without depending on the photographed samples.
import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import * as T from 'three'
import {softwareRenderer} from '../src/cpu.js'
import {lighting,trueColour,applyOptics,optical,coverPattern} from '../src/optics.js'
import {studioLight,studioAxis,coatStart} from '../src/reflection.js'

globalThis.document={createElement:()=>createCanvas(1,1)}
const c=createCanvas(6,6),ctx=c.getContext('2d'),tex=new T.CanvasTexture(c)
const make=(thin=true)=>new T.MeshPhysicalMaterial({transparent:thin,map:tex,roughness:.22,clearcoat:.85})
function compile(m){
 const shader={uniforms:{},fragmentShader:T.ShaderLib.physical.fragmentShader}
 m.onBeforeCompile(shader)
 return shader
}
const base=optical(null,'coat',{color:'#ab2244'})
for(const transparent of [false,true])for(const pattern of [false,true])for(const strength of [0,1,2,undefined,-1,99]){
 const m=make(transparent)
 trueColour(m,transparent,strength)
 const shader=compile(m)
 if(strength===0)assert(m.specularIntensity<.2&&m.clearcoat<.10)
 assert.equal(shader.uniforms.nsStrength.value,[.013,1,1.7][strength]??1)
 assert.equal(shader.uniforms.studioAxis,studioAxis)
 assert.equal(shader.fragmentShader.includes('nsCoverage'),transparent)
 if(pattern)coverPattern(m,()=>new Uint8Array(512*896).fill(255))
 applyOptics(m,base,[12,18])
 const mixed=compile(m).fragmentShader
 assert.equal(mixed.split(coatStart).length,2)
 assert(mixed.indexOf('nsPanel')>mixed.indexOf('vec4 powder='))
 if(pattern)assert(mixed.indexOf('nsPanel')>mixed.indexOf('mix(outgoingLight,opUnlit,opCover)'))
 m.dispose()
}
const [nx,ny]=[-.21,.05],nz=Math.sqrt(1-nx*nx-ny*ny)
const light=()=>studioLight(nx,ny,nz,.22)
lighting(0,false)
const normal=light()
assert(normal>100&&studioLight(nx,ny,nz,.8)<.1*normal)
lighting(90,false);assert(light()<normal*.25)
lighting(0,true);assert(light()>normal)
lighting(360,false);assert(Math.abs(light()-normal)<1e-5)
lighting(0,false)
const screen=softwareRenderer(true),scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,8)
camera.position.z=3
const m=make()
trueColour(m,true)
const plane=new T.Mesh(new T.PlaneGeometry(2,2),m)
scene.add(plane)
let checked=0
for(const alpha of [0,.15,.5,1]){
 ctx.clearRect(0,0,6,6);ctx.fillStyle='rgba(150,80,125,'+alpha+')';ctx.fillRect(0,0,6,6);tex.needsUpdate=true
 for(const size of [16,85,256]){
  screen.setSize(size,size);screen.render(scene,camera)
  const pixels=screen.domElement.getContext('2d').getImageData(0,0,size,size).data
  const a=pixels[3]
  assert(a>=255*alpha-1&&a<=255*alpha+9)
  for(let i=3;i<pixels.length;i+=4){
   assert.equal(pixels[i],a,'two triangles share an edge without doubling opacity')
   checked++
  }
 }
}
console.log({coats:24,coverageCases:12,checked})
