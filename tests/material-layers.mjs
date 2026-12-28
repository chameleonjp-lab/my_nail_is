import test from 'node:test'
import assert from 'node:assert/strict'
import {MeshPhysicalMaterial,ShaderLib,Texture} from 'three'
import {pack,unpack} from '../src/works.mjs'
import {shape} from '../src/forms.mjs'
import {trueColour,applyOptics,optical} from '../src/optics.js'
import {newMaterial as layer,validMaterials,mirrorMaterials,raiseMaterials,materials,shapes,fields,region,layerLimit} from '../src/material-layers.mjs'
import {mapW as W,mapH as H,buildMaterialMaps} from '../src/material-grains.mjs'
import {attachMaterials} from '../src/material-light.mjs'
import {applyMicrorelief} from '../src/microrelief.js'
const defaults=Object.keys(materials).map(k=>layer(k))
const at=(x,y)=>4*(Math.floor(y*H)*W+Math.floor(x*W))

test('old nails remain unchanged and complete layer data round trips',async()=>{
 for(const nail of [{cap:true,E:4},{cap:true,E:4,materials:defaults}]){
  const restored=await unpack(await pack(nail))
  assert(validMaterials(restored.materials))
  assert.deepEqual(restored,nail)
 }
 assert.deepEqual(mirrorMaterials(mirrorMaterials(defaults)),defaults)
 assert.equal(mirrorMaterials(undefined),undefined)
 assert(validMaterials(Array(layerLimit).fill(defaults[0])))
 assert(!validMaterials(Array(layerLimit+1).fill(defaults[0])))
})

test('strict import limits for unknown fields, unsafe numbers and sparse lists',()=>{
 for(const list of [null,{},0,[null],new Array(1),[{}]])assert(!validMaterials(list))
 const bad=o=>assert(!validMaterials([layer('glitter',o)]))
 for(const o of [{kind:'__proto__'},{kind:'drop'},{shape:'constructor'},{color:'blue'},{color2:'#abcdef11'},{flip:1},{unexpected:true}])bad(o)
 for(const [key,[min,max]] of Object.entries(fields)){
  for(const value of [NaN,Infinity,-Infinity,min-.01,max+.01,String(max)])bad({[key]:value})
  const partial=layer('gel');delete partial[key];assert(!validMaterials([partial]))
 }
 for(const key of ['count','depth','seed'])bad({[key]:1.5})
})

test('all local profiles mirror without changing the original settings',()=>{
 for(const shape of Object.keys(shapes)){
  const m=layer('magnet',{shape,x:.43,y:.66,angle:-49})
  const a=region(m),b=region(mirrorMaterials([m])[0])
  assert.equal(m.flip,false)
  for(let i=0;i<32;i++){
   const x=i/32,y=1-x
   assert(Math.abs(a(x,y)-b(1-x,y))<1e-7)
  }
 }
 const arch=region(layer('magnet',{shape:'arc',curve:.75,rx:.46,ry:.3,width:.15}))
 assert(arch(.5,.4235)<1)
 assert(arch(.5,.5)>1)
})

test('seeded scatter, pinned particle, local density, independent burial planes',()=>{
 const foil=layer('foil',{seed:393,depth:2}),glitter=layer('glitter',{depth:1,count:618,y:.05,ry:.29})
 const single=layer('foil',{count:1,x:.22,y:.83,size:1.55,depth:0})
 const stack=[foil,glitter,single],maps=buildMaterialMaps(stack,10,18)
 assert.deepEqual(maps,buildMaterialMaps(stack,10,18))
 assert(maps.grains0[at(.22,.83)+3]>200)
 assert.equal(maps.grains0[at(.5,.5)+3],0)
 assert(maps.grains1.some(v=>v))
 assert(!maps.grains1.subarray(at(0,.35)).some(v=>v))
 assert(maps.grains2.some(v=>v))
 assert(!maps.grains2.subarray(at(0,.9)).some(v=>v))
 const more=buildMaterialMaps([foil,{...glitter,count:1700},single],10,18)
 assert.deepEqual(more.facet2,maps.facet2)
 const sum=a=>a.reduce((n,v,i)=>n+(i%4===3?v:0),0)
 assert(sum(more.grains1)>sum(maps.grains1))
 const mirrored=buildMaterialMaps(mirrorMaterials(stack),10,18)
 for(const name in maps){
  const a=maps[name],b=mirrored[name]
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const i=4*(y*W+x),j=4*(y*W+W-1-x)
   if(a[i]!==b[j]||a[i+1]!==b[j+1]||a[i+2]!==b[j+2]||a[i+3]!==b[j+3])assert.fail('reflection changed scatter')
  }
 }
})

test('raised film preserves UVs, walls and inner shell',()=>{
 const {v,uv}=shape({L:12,W:10,R:8},3,6,true)
 const half=v.length/2,before=structuredClone(v),coords=structuredClone(uv)
 raiseMaterials(v,uv,[layer('clear'),layer('magnet')],10,18)
 assert.deepEqual(v,before)
 raiseMaterials(v,uv,Array(4).fill(layer('gel',{rise:1.6})),10,18)
 assert.deepEqual(uv,coords)
 assert.deepEqual(v.slice(half),before.slice(half))
 let max=0
 for(let i=0;i<half;i++){
  const [x,y]=uv[i],z=v[i][2]-before[i][2]
  max=Math.max(max,z)
  assert(z>=0&&z<1.75001)
  if(x===0||x===1||y===0||y===1)assert.equal(z,0)
 }
 assert(Math.abs(max-1.75)<1e-8)
 const lens=buildMaterialMaps([layer('clear',{shape:'all'}),layer('gel')],10,18).lens
 assert(lens[at(.5,.5)]>0)
 assert(lens[at(.5,.5)+2]>0)
 assert(lens[at(.74,.72)+1]>0)
 assert.equal(lens[at(.74,.72)],0)
})

test('one sampler combines mirror, gel, three glitter depths and magnetic paint',()=>{
 const mat=new MeshPhysicalMaterial({map:new Texture(),transparent:true})
 trueColour(mat,true,1)
 applyOptics(mat,optical(null,'coat',{kind:'magnet',color:'#ddddee'}),[10,18])
 const prior=mat.onBeforeCompile
 assert.equal(attachMaterials(mat,undefined,10,18),undefined)
 assert.equal(mat.onBeforeCompile,prior)
 const stack=[...defaults,layer('foil',{depth:2})]
 applyMicrorelief(mat,{materials:stack},10,18)
 const shader={uniforms:{},fragmentShader:ShaderLib.physical.fragmentShader}
 mat.onBeforeCompile(shader)
 const texture=shader.uniforms.localCoats.value
 assert.equal(texture.image.height,H)
 assert.equal(texture.image.width,10*W)
 assert.equal((shader.fragmentShader.match(/uniform sampler2D localCoats/g)||[]).length,1)
 assert(shader.fragmentShader.includes('float plDrift'))
 assert(shader.fragmentShader.includes('nsSpec'))
 assert(mat.userData.localAlpha(256,8,1)<1)
 assert.equal(mat.userData.localAlpha(2,1,.46),.46)
 const rgb=mat.userData.opticalCPU(256,448,12,13,14,new Array(16).fill(0))
 assert(rgb.every(Number.isFinite))
 assert.notDeepEqual(rgb,[12,13,14])
 let released=0
 texture.addEventListener('dispose',()=>released++)
 mat.dispose();mat.dispose()
 assert.equal(released,1)
 assert(!mat.userData.localAlpha)
})

test('per-fragment controls alter only the intended outline, facet or rim',()=>{
 const chip=layer('foil',{count:1,size:3,x:.38,y:.42,tilt:-.63,aspect:1.36,cut:.5})
 const draw=patch=>buildMaterialMaps([{...chip,...patch}],10,18)
 const a=draw({}),b=draw({tilt:.8}),c=draw({cut:-.62}),d=draw({aspect:.7}),e=draw({angle:42})
 assert.deepEqual(a.grains1,b.grains1)
 assert(!a.facet1.every((v,i)=>v===b.facet1[i]))
 for(const m of [c,d,e])assert(!a.grains1.every((v,i)=>v===m.grains1[i]))
 const rimmed={...chip,color:'#ffffff',color2:'#ffbb20',rim:.3,rimRise:.22}
 const encased=draw(rimmed)
 assert(encased.grains1.some((v,i)=>i%4===0&&v>150&&encased.grains1[i+2]<90))
 const {v,uv}=shape({L:12,W:10,R:8},3,6,true),before=structuredClone(v)
 raiseMaterials(v,uv,[rimmed],10,18)
 assert(v.some(([,,z],i)=>z>before[i][2]+.1))
 const low=structuredClone(before)
 raiseMaterials(low,uv,[{...rimmed,rimRise:.03}],10,18)
 assert(low.every(([,,z],i)=>z<before[i][2]+.031))
 for(const o of [{aspect:0},{cut:-2},{tilt:NaN},{rim:1},{rimRise:.8}])assert(!validMaterials([{...chip,...o}]))
})

test('metal response and polar angle are independent of the base tint',()=>{
 const chip=layer('metal',{shape:'all'})
 const draw=o=>buildMaterialMaps([{...chip,...o}],10,18)
 const a=draw({})
 for(const [key,value] of [['roughness',.85],['lightAngle',-90],['lightWidth',.4],['phase',95]]){
  const b=draw({[key]:value})
  assert.deepEqual(a.tint,b.tint)
  assert.deepEqual(a.shine,b.shine)
  assert(!a.response.every((v,i)=>v===b.response[i]))
  assert(!validMaterials([{...chip,[key]:Infinity}]))
 }
 const gel=layer('gel',{shape:'heart',roundness:.31})
 const film=reflect=>buildMaterialMaps([{...gel,reflect}],10,18).lens
 const dim=film(.22),bright=film(1)
 assert(dim.every((v,i)=>i%4===2||v===bright[i]))
 assert(dim.some((v,i)=>v<bright[i]))
})

test('grain size weighting changes area at a fixed seed and particle count',()=>{
 const coat=layer('glitter',{shape:'all',size:.5,count:120,spread:.9})
 const area=grainMix=>buildMaterialMaps([{...coat,grainMix}],10,18).grains0.reduce((n,v,i)=>n+(i%4===3?v:0),0)
 assert(area(.9)>area(-.9)*2)
})

test('export and import keep the exact rim, burial, tilt, spectral angle and relief',async()=>{
 const {archiveFile,readArchive}=await import('../src/archives.mjs')
 const materials=[
  layer('foil',{count:1,x:.33,y:.6,depth:2,size:2.8,aspect:1.2,cut:.56,rim:.16,rimRise:.12,tilt:-.55}),
  layer('glitter',{grainMix:.52}),
  layer('metal',{lightAngle:56,lightWidth:.26,roughness:.06,phase:-74}),
  layer('gel',{shape:'heart',roundness:.64,reflect:.91})
 ]
 const baseline={j:3,cap:true,E:6,hex:'#ba3048'}
 const hand=()=>Array.from({length:5},()=>({...baseline}))
 const sel={R:hand(),L:hand()}
 sel.R[0].materials=materials
 sel.L[2].materials=mirrorMaterials(materials)
 const meta={name:'透明な貝の縁',side:'R'}
 const read=async()=>readArchive(await archiveFile([{meta,sel:await pack(sel)}]),()=>'local')
 const [restored]=await read()
 assert.deepEqual(await unpack(restored.sel),sel)
 const invalid=structuredClone(sel.R[0].materials)
 invalid[0].rimRise=61
 sel.R[0].materials=invalid
 await assert.rejects(read)
})
