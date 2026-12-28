import assert from 'node:assert/strict'
import {pack,unpack} from '../src/works.mjs'
import {MeshPhysicalMaterial,Texture,ShaderLib} from 'three'
import {optical,applyOptics,syncOptics,lighting} from '../src/optics.js'
const base=optical(null,'coat',{kind:'magnet',color:'#e51193'})
assert.equal(base.wet,128*224)
const total=s=>s.field.reduce((a,v,i)=>a+(i%4===3?v:0),0)
const bar=optical(base,'magnet',{angle:27,distance:2}),far=optical(base,'magnet',{angle:27,distance:15})
const wide=optical(base,'magnet',{shape:'horseshoe'}),round=optical(base,'magnet',{shape:'round'})
assert(total(bar)>total(far)&&total(far)>0)
assert.equal(total(base),0)
assert.equal(bar.ink,base.ink)
assert.notDeepEqual(wide.field,round.field)
assert.notDeepEqual(bar.field,round.field)
assert.notDeepEqual(bar.field,optical(base,'magnet',{angle:90,distance:2}).field)
assert.deepEqual(optical(bar,'reset'),base)
assert.equal(optical(bar,'magnet',{x:-10000,y:-9000}),bar)
const fix=optical(bar,'cure')
assert.equal(fix.wet,0)
assert.equal(fix.field,bar.field)
assert.equal(optical(fix,'magnet',{}),fix)
assert.equal(optical(fix,'reset'),fix)
assert.equal(optical(fix,'cure'),fix)
const mask=new Uint8Array(256*448).fill(255,0,256*98)
const second=optical(fix,'paint',{mask,kind:'magnet',color:'#c1f3de'})
assert.equal(second.wet,128*49)
const french=optical(second,'magnet',{x:120,y:71,angle:-45})
assert.deepEqual(french.field.subarray(4*49*128),fix.field.subarray(4*49*128))
assert.notDeepEqual(french.field,second.field)
assert.equal(optical(french,'cure').wet,0)
const flower=optical(null,'paint',{kind:'magnet',x:263,y:290,rx:110,ry:33})
assert(flower.wet>500&&flower.wet<800)
const moved=optical(flower,'magnet',{x:311,y:329,shape:'round'})
assert(moved.field.some((v,i)=>v&&i%4===3))
assert(moved.field.every((v,i)=>i%4!==3||!v||flower.ink[i]===129))
const m=new MeshPhysicalMaterial({map:new Texture()})
applyOptics(m,bar)
const sh={fragmentShader:ShaderLib.physical.fragmentShader,uniforms:{}}
m.onBeforeCompile(sh)
assert(sh.fragmentShader.includes('opGlance')&&sh.fragmentShader.includes('opAxis'))
assert.equal(sh.uniforms.nailInk.value.image.data,bar.ink)
const e=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
const sample=()=>m.userData.opticalCPU(250,457,76,84,75,e)
for (const kind of ['magnet','mirror','aurora','polar','glass','glitter','drop','flash','clear']){
 const s=optical(french,'paint',{kind,x:250,y:457,rx:100,ry:100})
 syncOptics(m,s)
 assert.equal(sh.uniforms.nailInk.value.image.data,s.ink)
 assert(sample().every(Number.isFinite))
 if(kind==='flash'){
  lighting(12,false)
  let found=false
  for(let i=0;i<100;i++){
   const at=()=>m.userData.opticalCPU(220+i,440,70,80,90,e)
   lighting(12,false)
   let baseline=at()
   lighting(12,true)
   if(at()[0]>baseline[0])found=true
  }
  assert(found)
 }
}
syncOptics(m,bar);lighting(0,false);const a=sample();lighting(120,false);assert.notDeepEqual(a,sample())
// Tilting a cured nail must move the optical band, while preserving the field.
syncOptics(m,fix);lighting(0,false)
const saved=fix.field.slice()
function brightCentre(tilt){
 const rot=e.slice()
 rot[5]=rot[10]=Math.cos(tilt);rot[6]=Math.sin(tilt);rot[9]=-rot[6]
 let ysum=0,weight=0
 for(let y=80;y<810;y+=4){
  const glow=Math.max(0,m.userData.opticalCPU(256,y,70,80,90,rot)[0]-80)
  weight+=glow;ysum+=glow*y
 }
 assert(weight>0)
 return ysum/weight
}
const displacement=Math.abs(brightCentre(-.42)-brightCentre(.42))
assert(displacement>12);assert.deepEqual(saved,fix.field)
console.log('Tilt band displacement (896 px texture)',displacement)
// Refine a cured band without changing the underlying orientation field.
const band={profile:'line',width:1.35,strength:1.1}
const set=(state,options)=>optical(state,'band',{band:options})
assert.equal(set(base,band),base)
assert.equal(set(fix,{profile:'bad'}),fix)
const wet=optical(base,'magnet',{angle:27,distance:2,band})
const locked=optical(wet,'cure')
assert.deepEqual(locked,set(fix,band))
assert.equal(locked.field,wet.field)
assert.equal(locked.band,wet.band)
assert.deepEqual(optical(wet,'reset'),base)
assert.deepEqual(set(locked,{profile:'original'}),fix)
assert.deepEqual(set(locked,{...band,width:0,strength:10}).band,{profile:'line',width:.4,strength:2})
assert.equal(set(locked,band),locked)
// The clear French sample must allow sideways motion on a cured nail
// without repainting the base, changing strength or rerunning the magnet.
const glassBase=optical(null,'coat',{kind:'magnet',color:'#9dd4bf'})
const glass=optical(optical(glassBase,'magnet',{x:245,y:410,angle:58,distance:2}),'cure')
const settings={profile:'arc',width:1.62,strength:.97}
const rest=set(glass,settings),left=set(rest,{...settings,offset:-.16}),right=set(rest,{...settings,offset:.16})
assert.equal(right.ink,rest.ink)
assert.equal(right.field,rest.field)
assert.equal(right.wet,0)
assert.equal(set(right,right.band),right)
assert.deepEqual(set(right,{...settings,offset:0}),rest)
assert.deepEqual(set(rest,{...settings,offset:2}).band,{...settings,offset:.4})
assert.deepEqual(set(rest,{...settings,offset:-2}).band,{...settings,offset:-.4})
assert.deepEqual(await unpack(await pack(right)),right)
assert.deepEqual(set(set(glass,{profile:'original',offset:.2}),{profile:'original'}),glass)
function horizontalCentre(state){
 syncOptics(m,state)
 assert.equal(sh.uniforms.nailBandOffset.value,state.band.offset||0)
 let sum=0,weight=0
 for(let y=340;y<540;y+=6)for(let x=25;x<490;x+=3){
  const glow=Math.max(0,m.userData.opticalCPU(x,y,65,94,98,e)[0]-75)
  weight+=glow;sum+=x*glow
 }
 assert(weight>0)
 return sum/weight
}
const centre=horizontalCentre(rest)
assert(horizontalCentre(left)<centre-25)
assert(horizontalCentre(right)>centre+25)
assert.equal(horizontalCentre(rest),centre)
assert(sh.fragmentShader.includes('opAxis.x*nailBandOffset'))
const energy=(profile,width,strength)=>{
 const next=set(fix,{profile,width,strength})
 assert.equal(next.field,fix.field)
 assert.equal(next.ink,fix.ink)
 syncOptics(m,next)
 assert.deepEqual(sh.uniforms.nailBand.value.slice(1),[width,strength])
 let sum=0
 for(let y=12;y<890;y+=9)for(let x=18;x<500;x+=17){
  const pixel=m.userData.opticalCPU(x,y,68,104,115,e)
  assert(pixel.every(Number.isFinite))
  sum+=pixel[0]
 }
 return sum
}
const summary={},totals=new Set()
for(const profile of ['line','center','veil','arc']){
 const dark=energy(profile,1.5,0)
 const thin=energy(profile,.6,1)-dark
 const broad=energy(profile,2.4,1)-dark
 const full=energy(profile,2.4,2)-dark
 assert(thin>0&&broad>thin*1.3)
 assert(full>broad*1.2&&full<=broad*2+.01)
 totals.add(Math.round(full))
 const shift=Math.abs(brightCentre(.43)-brightCentre(-.43))
 assert(shift>10)
 summary[profile]={widthRatio:+(broad/thin).toFixed(2),shift:Math.round(shift)}
}
assert.equal(totals.size,4)
const overlay=a=>optical(locked,'paint',{kind:'clear',soft:true,mask:new Uint8Array(256*448).fill(a)})
const through=[0,65,128,154,155,192,255].map(a=>{
 const masked=overlay(a)
 return masked.field.reduce((sum,v,i)=>sum+(i%4===3&&masked.ink[i]===1?v:0),0)
})
assert(through.every((v,i)=>!i||v<through[i-1]))
assert(through[3]-through[4]<through[0]*.02)
// A half-transparent motif should let half the underlying field through.
assert(Math.abs(through[2]/through[0]-127/255)<.005)
assert.deepEqual(overlay(128).ink,locked.ink)
syncOptics(m,set(fix,{profile:'center',width:2,strength:2}))
for(let y=8;y<880;y+=6)assert(m.userData.opticalCPU(256,y,251,245,241,e).every(v=>v<255))
assert.deepEqual(saved,fix.field)
console.log('Cured light profiles',summary)
syncOptics(m,fix)
assert.equal(sh.uniforms.nailBand.value[0],0)
syncOptics(m,null);assert.deepEqual(sample(),[76,84,75])
let released=0
for(const k of ['nailInk','nailField'])sh.uniforms[k].value.addEventListener('dispose',()=>released++)
m.dispose();assert.equal(released,2)
let start=performance.now(),motion=base
for(let i=0;i<120;i++)motion=optical(motion,'magnet',{angle:i,x:i*4,y:i*7})
console.log('optical checks passed',JSON.stringify({distance2:total(bar),distance15:total(far),tipCells:french.wet,msPerSample:(performance.now()-start)/120}))
