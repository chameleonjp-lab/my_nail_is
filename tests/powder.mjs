import assert from 'node:assert/strict'
import {optical,applyOptics,syncOptics,lighting} from '../src/optics.js'
import {bakePowder,sprinkle} from '../src/powder.mjs'
import {pack,unpack} from '../src/works.mjs'
import {MeshPhysicalMaterial,Texture} from 'three'

const gel=optical(null,'coat',{kind:'magnet',color:'#206954'})
const base=optical(optical(gel,'magnet',{x:260,y:320,angle:12,distance:1.6}),'cure')
const place=(o,tool,powder,points,op='powder')=>optical(o,op,{tool,color:'#c8e9f8',color2:'#ec9562',powder,seed:91,points})
const recipe={diameter:.15,count:1500,mix:.32,zone:'all',direction:'tip',fade:1}
const points=l=>{const coords=[];sprinkle(l,(x,y,second)=>coords.push([x,y,second]));return coords}
const layer=place(base,'glitter',recipe)
assert.equal(layer.ink,base.ink)
assert.equal(layer.field,base.field)
const pos=points(layer.powders[0]),bins=[0,0,0]
for(const [,y] of pos)bins[Math.floor(y*3)]++
assert.equal(pos.length,1500)
assert(bins[0]>bins[1]&&bins[1]>bins[2]&&bins[2]>0)
const secondary=pos.filter(p=>p[2]).length
assert(secondary>390&&secondary<570)
const large=place(layer,'glitter',{...recipe,diameter:.38},[],'changePowder')
assert.deepEqual(points(large.powders[0]),pos)
const sparse=place(large,'glitter',{...recipe,diameter:.38,count:180},[],'changePowder')
assert.equal(sparse.powders[0].diameter,.38)
assert.deepEqual(points(sparse.powders[0]),pos.slice(0,180))
const rect=[[200,132],[302,132],[302,198],[200,198]].map(([x,y])=>({x,y}))
const patch=place(layer,'foil',{...recipe,zone:'lasso',direction:'even',count:36,diameter:.62},rect)
const final=place(patch,'mirror',{zone:'brush'},[{x:230,y:154,rx:50,ry:70}])
assert.equal(final.ink,base.ink);assert.equal(final.field,base.field)
const before=bakePowder(layer.powders),after=bakePowder(patch.powders)
let changed=0
for(let i=0;i<after.length;i++)if(after[i]!==before[i]){
 const x=i>>2&255,y=i>>10
 assert(x>=100&&x<151&&y>=66&&y<99);changed++
}
assert(changed>0)
const saved=await unpack(structuredClone(await pack(final)))
assert.deepEqual(saved,final)
assert.deepEqual(bakePowder(saved.powders),bakePowder(final.powders))
const remove=state=>optical(state,'removePowder')
assert.deepEqual(remove(saved).powders,patch.powders)
assert.deepEqual(remove(remove(saved)).powders,layer.powders)
const clean=remove(remove(remove(saved)))
assert.equal(clean.powders.length,0)
assert.deepEqual(clean.field,base.field);assert.deepEqual(clean.ink,base.ink)
const mat=new MeshPhysicalMaterial({map:new Texture()})
applyOptics(mat,layer,[10,20])
const sample=(x,y)=>mat.userData.opticalCPU(x,y,32,140,78)
const vector=angle=>{lighting(angle,false);return Array.from({length:120},(_,i)=>sample(250,i*2+128))}
const right=vector(86),left=vector(-94)
assert.notDeepEqual(right,left)
syncOptics(mat,clean)
const recovered=vector(86)
syncOptics(mat,base)
assert.deepEqual(vector(86),recovered)
assert.notDeepEqual(right,recovered)
mat.dispose()
for(const direction of ['root','left','right']){
 const p=place(null,'glitter',{...recipe,direction,fade:.29})
 const xy=points(p.powders[0])
 assert(xy.length===1500)
 assert(xy.every(([x,y])=>(direction==='root'?1-y:(y+(direction==='left'?x:1-x))/2)<.295))
}
const one=place(null,'glitter',{zone:'all',count:1,diameter:1}).powders
for(const [w,h] of [[10,12],[9,34],[17,11]]){
 const image=bakePowder(one,w,h),xs=[],ys=[]
 for(let i=3;i<image.length;i+=4)if(image[i]>100){xs.push(i>>2&255);ys.push(i>>10)}
 const span=values=>Math.max(...values)-Math.min(...values)+1
 assert(Math.abs(span(xs)*w/256-span(ys)*h/448)<.11)
}
console.log('Powder layers, chip scale and storage passed', {bins,secondary,changed})

// Exercise the editor command path as well as the numerical material.
import {operate,example} from '../src/art.js'
import {createCanvas,ImageData} from '@napi-rs/canvas'
globalThis.ImageData=ImageData
globalThis.document={createElement:()=>createCanvas(1,1)}
const paint=operate(null,'coat',{color:'#384f8f'})
const magnet=operate(paint,'magnet',example({tool:'magnet',mm:4},[[.22,.4],[.67,.61]],0))
const hard=operate(magnet,'cure',{})
const px=a=>a.getContext('2d').getImageData(0,0,512,896).data
const stroke=example({tool:'glitter',color:'#fdac5d',mm:5},[[.35,.22],[.52,.56],[.65,.74]],0)
let chain=operate(hard,'glitter',stroke)
assert.equal(chain.optics.field,hard.optics.field)
assert.equal(chain.optics.ink,hard.optics.ink)
assert.equal(chain.optics.powders.length,1)
const top=operate(chain,'foil',{...stroke,powder:{zone:'brush',count:68}})
const cured=operate(top,'cure',{})
const restore=operate(operate(cured,'removePowder',{}),'removePowder',{})
assert.deepEqual(px(restore),px(hard))
assert.deepEqual(restore.heightMap,hard.heightMap)
assert.deepEqual(restore.optics.field,hard.optics.field)
assert.deepEqual(restore.optics.ink,hard.optics.ink)
const hidden=place(null,'glitter',{zone:'lasso',direction:'root',fade:.1},rect)
assert.equal(hidden,null)
console.log('Editor, cure and independent removal passed')

const dotSample=example({tool:'dot',color:'#38a98f',mm:4},[[.5,.5]],0)
const circle=operate(null,'dot',dotSample)
const square=operate(null,'dot',{...dotSample,square:true})
const corner=(256+63+(448+60)*512)*4+3
assert.equal(px(circle)[corner],0)
assert.ok(px(square)[corner]>150)
assert.deepEqual(px(circle),px(operate(null,'dot',{...dotSample,square:false})))

// Facet light and colour can be adjusted independently on an existing coat.
const option={...recipe,sparkle:.9,spectrum:.37}
const vivid=place(layer,'glitter',option,[],'changePowder')
assert.deepEqual(optical(layer,'changePowder',{powder:{sparkle:.9,spectrum:.37}}),vivid)
assert.deepEqual(points(vivid.powders[0]),pos)
assert.equal(vivid.ink,base.ink)
assert.equal(vivid.field,base.field)
const reloaded=await unpack(structuredClone(await pack(vivid)))
assert.deepEqual(reloaded,vivid)
const legacy={...layer.powders[0]}
delete legacy.sparkle;delete legacy.spectrum
assert.deepEqual(bakePowder([legacy]),before)
const facets=new Uint8Array(4*256*448)
const colour=bakePowder(vivid.powders,10,17.5,facets)
const other=new Uint8Array(facets.length)
assert.deepEqual(bakePowder(reloaded.powders,10,17.5,other),colour)
assert.deepEqual(facets,other)
assert.notDeepEqual(colour,before)
for(let i=0;i<colour.length;i+=4){
 assert.equal(colour[i+3],before[i+3])
 if(!colour[i+3])assert.equal(facets[i+1]+facets[i+2],0)
}
const mixed=place(vivid,'foil',{...option,zone:'lasso',direction:'even',spectrum:0,sparkle:.55},rect)
const covered=optical(mixed,'paint',{kind:'clear',mask:new Uint8Array(256*448).fill(255)})
bakePowder(covered.powders,10,17.5,other)
assert(other.every(v=>v===0))
const sparkleMat=new MeshPhysicalMaterial({map:new Texture()})
applyOptics(sparkleMat,layer,[10,17.5])
const sh={fragmentShader:'',uniforms:{}}
sparkleMat.onBeforeCompile(sh)
const facetTex=sh.uniforms.nailFacets.value
assert.equal(facetTex.image.width,1)
const sampleCoat=(coat,angle)=>{
 syncOptics(sparkleMat,coat)
 lighting(angle,false)
 const values=[]
 for(let i=0;i<colour.length;i+=4)if(colour[i+3]>180){
  values.push(...sparkleMat.userData.opticalCPU((i>>2&255)*2,(i>>10)*2,91,30,54))
  if(values.length>=3000)break
 }
 assert(values.length>500&&values.every(Number.isFinite))
 return values
}
const classic=sampleCoat(layer,30),lit=sampleCoat(vivid,30)
assert.notDeepEqual(lit,classic)
assert.deepEqual(facetTex.image.data,facets)
assert.deepEqual(sampleCoat(reloaded,30),lit)
assert.notDeepEqual(sampleCoat(place(layer,'glitter',{...option,spectrum:0},[],'changePowder'),30),lit)
assert.notDeepEqual(sampleCoat(place(layer,'glitter',{...option,sparkle:0},[],'changePowder'),30),lit)
// With no magnetic base, changing the light still changes the particles.
const plain=place(null,'glitter',option)
assert.notDeepEqual(sampleCoat(plain,-86),sampleCoat(plain,83))
assert.deepEqual(sampleCoat(remove(mixed),30),lit)
assert.deepEqual(sampleCoat(layer,30),classic)
assert.equal(facetTex.image.width,1)
sparkleMat.dispose()
const retouched=operate(top,'band',{band:{profile:'arc',width:1.4,strength:1.2}})
assert.equal(retouched.optics.powders,top.optics.powders)
assert.equal(retouched.optics.field,top.optics.field)
assert.deepEqual(await unpack(structuredClone(await pack(retouched.optics))),retouched.optics)
assert.deepEqual(operate(retouched,'band',{band:null}).optics,top.optics)
console.log('Facet colour, movement, erasing, stored placement and legacy rendering passed')

// In a burnished layer neighbouring flakes have nearly parallel normals.
// Even at full strength they must form a moving stripe, not isolated white
// pixels. Hold the light and the camera still when measuring roughness.
{
 const gold=optical(null,'powder',{tool:'mirror',color:'#deb270',seed:81,
  powder:{zone:'all',strength:1,sparkle:1}})
 const m=new MeshPhysicalMaterial({map:new Texture()})
 applyOptics(m,gold,[10,17.5])
 const stripe=angle=>{
  lighting(angle,false)
  const row=Array.from({length:236},(_,j)=>m.userData.opticalCPU(18+2*j,448,96,52,29))
  assert(row.every(rgb=>rgb.every(v=>Number.isFinite(v)&&v>=0&&v<255)))
  let delta=0
  const green=row.map(rgb=>rgb[1])
  for(let j=1;j<row.length;j++)delta+=Math.abs(green[j]-green[j-1])
  assert(delta/235<5)
  assert(Math.max(...green)-Math.min(...green)>65)
  return green.indexOf(Math.max(...green))
 }
 assert(Math.abs(stripe(0)-stripe(180))>60)
 m.dispose()
 // Changing the strength of the reflection cannot cut holes in a foil.
 const foil=place(null,'foil',{zone:'all',count:98,diameter:.91,sparkle:1})
 const dull=optical(foil,'changePowder',{powder:{sparkle:0}})
 const shinyPixels=bakePowder(foil.powders),dullPixels=bakePowder(dull.powders)
 assert.notDeepEqual(shinyPixels,dullPixels)
 for(let i=3;i<shinyPixels.length;i+=4)assert.equal(shinyPixels[i],dullPixels[i])
 console.log('Moving mirror stripe and invariant foil silhouettes passed')
}
