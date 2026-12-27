import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {depthAt,lowerAt,movePoint,clearTip,foundation,placeInk,ornaments,inZone,maskLight,mirrorBand,waveBand,stripeBand,newGradient,paintGradient,matchPreset} from '../src/band.mjs'
import {newFlow,changeStop,splitStop} from '../src/colour-flow.mjs'
import {pack,unpack} from '../src/works.mjs'
import {designFor} from '../src/designs.mjs'
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
const canvas=()=>createCanvas(512,896)
globalThis.document={createElement:canvas}
const cache=new WeakMap()
function read(c,u,v){
 if(!cache.has(c))cache.set(c,c.getImageData(0,0,512,896).data)
 const k=(Math.floor(u*512)+512*Math.floor(v*896))*4
 return [...cache.get(c).slice(k,k+4)]
}
const draw=(s,layer)=>{
 const c=canvas().getContext('2d')
 c.fillStyle='#416070';c.fillRect(0,0,512,896)
 paintGradient(c,s.gradient)
 foundation(c,s.band)
 placeInk(c,s,layer)
 ornaments(c,s,512/896)
 return c
}
const bytes=c=>c.canvas.toBuffer('image/png')
const wave=waveBand(),stroke=draw({band:wave})
for(const [i,x] of [.08,.22,.36,.5,.64,.78,.92].entries()){
 const y=i%2 ? .52 : .38
 assert(Math.abs(depthAt(wave,x)-y)<1e-8)
 assert.deepEqual(read(stroke,x,y),[216,162,76,255])
 assert.deepEqual(read(stroke,x,y-.03),[255,246,237,255])
 assert.deepEqual(read(stroke,x,y+.03),[65,96,112,255])
}
const adjusted=movePoint(wave,false,3,72)
assert.equal(depthAt(wave,.5),.52)
assert.equal(depthAt(adjusted,.5),.72)
assert.equal(matchPreset({band:adjusted},{art:1}).curve,undefined)
const stripe=movePoint(movePoint(stripeBand(),false,3,34),true,4,68)
assert.equal(stripe.stripe[3],64)
assert.equal(stripe.curve[4],32)
assert.ok(clearTip(stripe))
const back=mirrorBand(stripe)
const paint=canvas(),ink=paint.getContext('2d')
ink.fillStyle='#621334';ink.fillRect(0,0,512,896)
const empty=draw({band:stripe}),coated=draw({band:stripe},paint)
assert.deepEqual([.08,.5,.98].map(y=>read(empty,.5,y)[3]),[0,255,0])
const mask=maskLight({},stripe,(_,op,{mask})=>mask)
for(let i=1;i<98;i++){
 const u=i/100,edge=depthAt(stripe,u),lo=lowerAt(stripe,u)
 assert(Math.abs(edge-depthAt(back,1-u))<1e-8)
 assert(Math.abs(lo-lowerAt(back,1-u))<1e-8)
 for(const v of [edge-.04,(edge+lo)/2,lo+.04]){
  const yes=v>=edge&&v<=lo
  assert.equal(inZone(stripe,u,v),yes)
  assert.equal(inZone({...stripe,ink:'body'},u,v),!yes)
  assert.deepEqual(read(coated,u,v),yes?[98,19,52,255]:[0,0,0,0])
  assert.equal(mask[Math.floor(u*256)+Math.floor(v*448)*256],yes?0:255)
 }
}
const extremes=stripeBand()
for(let k=0;k<7;k++){
 const b=movePoint(movePoint(extremes,false,k,100),true,k,0)
 assert.equal(b.stripe[k]-b.curve[k],2)
 for(let i=0;i<=100;i++)assert(lowerAt(b,i/100)-depthAt(b,i/100)>.01999)
}
const g=newGradient(),plain=draw({gradient:g})
for(const u of [.15,.5,.85])assert.deepEqual(read(plain,u,.5),[245,230,221,255])
const turned=draw({gradient:{...g,angle:90}})
for(const v of [.15,.5,.85])assert.deepEqual(read(turned,.5,v),[245,230,221,255])
const bright=changeStop(g,1,'color','#40c58d')
assert.deepEqual(read(draw({gradient:bright}),.5,.5),[64,197,141,255])
assert.deepEqual(read(draw({gradient:changeStop(g,1,'opacity',0)}),.5,.5),[65,96,112,255])
assert.deepEqual(read(draw({gradient:changeStop(g,1,'width',28)}),.5,.4),[245,230,221,255])
assert.equal(changeStop(g,1,'at',100).stops[1].at,91)
assert.equal(splitStop(splitStop(splitStop(splitStop(g)))).stops.length,6)
for(const offset of [0,49,98]){
 const tight={...g,stops:g.stops.map((s,i)=>({...s,at:i+offset}))}
 const result=splitStop(tight).stops
 assert.equal(result.length,4)
 assert(result.every((s,i)=>s.at>=0&&s.at<=100&&(!i||result[i-1].at<s.at)))
}
const f={...newFlow(),x:39,y:48,rx:34,ry:26}
const flow={...g,flow:f}
const original=plain.getImageData(0,0,512,896).data,distorted=draw({gradient:flow}).getImageData(0,0,512,896).data
let changes=0
for(let y=0;y<896;y++)for(let x=0;x<512;x++){
 const n=(512*y+x)*4
 if(![0,1,2,3].some(ch=>distorted[n+ch]!==original[n+ch]))continue
 assert((((x+.5)/512-.39)/.34)**2+(((y+.5)/896-.48)/.26)**2<1)
 changes++
}
assert(changes>10000)
const work={cap:true,E:5,band:{...stripe,fill:'keep'},gradient:flow,parts:[{u:.4,v:.6,size:1}]}
const restored=await unpack(await pack(work))
assert.deepEqual(restored,work)
assert.deepEqual(bytes(draw(restored)),bytes(draw(work)))
const copy=designFor(work,{W:11,L:14},{W:8,L:12})
assert.deepEqual(copy.band,work.band);assert.deepEqual(copy.gradient,work.gradient)
copy.band=movePoint(copy.band,true,3,77)
copy.gradient=changeStop(copy.gradient,1,'color','#110054')
assert.equal(work.band.stripe[3],64)
assert.equal(work.gradient.stops[1].color,'#f5e6dd')
assert.deepEqual(restored.parts,work.parts)
console.log('Editable curves, stripe clipping and colour stops OK. Local flow changed',changes,'pixels inside, none outside.')
