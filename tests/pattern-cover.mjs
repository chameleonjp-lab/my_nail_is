import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {MeshPhysicalMaterial,Texture,ShaderLib} from 'three'
import {frontPattern} from '../src/pattern-cover.js'
import {optical,applyOptics,syncOptics,coverPattern} from '../src/optics.js'
import {defaultBand,defaultWeave} from '../src/band.mjs'
import {pack,unpack} from '../src/works.mjs'

globalThis.document={createElement:()=>createCanvas(512,896)}
const axis={width:6,angle:0,spacing:30,offset:0,color:'#14141a'}
const weave={...defaultWeave(),kind:'grid',x:axis,y:axis,opacity:100,front:true}
const aspect=1/1.75
const on=256+448*512,off=307+525*512
const mask=frontPattern({weave},aspect)
assert.equal(frontPattern({weave:{...weave,front:false}},aspect),null)
assert.equal(mask[on],255)
assert.equal(mask[off],0)
const tip=frontPattern({weave:{...weave,zone:'tip'},band:defaultBand()},aspect)
assert.equal(tip[on],0)
assert.equal(tip[256+35*512],255)
const half=frontPattern({weave:{...weave,opacity:50}},aspect)
assert.ok(Math.abs(half[256+390*512]-127.5)<2)

const coat=optical(null,'coat',{kind:'magnet',color:'#de836b'})
const fixed=optical(optical(coat,'magnet',{angle:40}),'cure')
const band=optical(fixed,'band',{band:{profile:'center',width:3,strength:1.6}})
const field=band.field.slice()
const dust=optical(band,'powder',{tool:'glitter',powder:{zone:'all',count:700},color:'#ffffff',points:[]})
assert.ok(dust.powders?.length)
const saved=await unpack(await pack({weave,optics:dust}))
assert.deepEqual(frontPattern(saved,aspect),mask)
const materials=[null,mask,half].map(coverage=>{
 const m=new MeshPhysicalMaterial({map:new Texture()})
 if(coverage)coverPattern(m,()=>coverage)
 applyOptics(m,band)
 const shader={uniforms:{},fragmentShader:ShaderLib.physical.fragmentShader}
 m.onBeforeCompile(shader)
 assert.equal(shader.uniforms.nailCover?.value.image.data,coverage||undefined)
 assert.equal(shader.fragmentShader.includes('mix(outgoingLight,opUnlit,opCover)'),!!coverage)
 return m
})
assert.notEqual(materials[0].customProgramCacheKey(),materials[1].customProgramCacheKey())
const base=[36,28,32]
for(const state of [band,saved.optics]){
 for(const m of materials)syncOptics(m,state)
 const [normal,over,blend]=materials.map(m=>m.userData.opticalCPU)
 assert.deepEqual(over(307,525,...base),normal(307,525,...base))
 assert.deepEqual(over(256,448,...base),base)
 const original=normal(256,390,...base),mixed=blend(256,390,...base)
 const a=half[256+390*512]/255
 assert.ok(original.some((c,k)=>Math.abs(c-base[k])>2))
 for(let k=0;k<3;k++)assert.ok(Math.abs(mixed[k]-(original[k]*(1-a)+base[k]*a))<1e-5)
}
assert.deepEqual(band.field,field)
for(const m of materials){m.map.dispose();m.dispose()}
console.log('Checked opaque, translucent and clipped patterns, lighting, powder, reload and rendering paths.')
