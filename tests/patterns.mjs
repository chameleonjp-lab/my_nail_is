import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {defaultBand,depthAt,inZone,clearTip,foundation,placeInk,ornaments,cutout,maskLight,editPattern} from '../src/band.mjs'
import {pack,unpack} from '../src/works.mjs'
import {designFor,cloneAll,changedNails} from '../src/designs.mjs'
import {painted} from '../src/under.mjs'
import {optical} from '../src/optics.js'
import {bakePowder} from '../src/powder.mjs'
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
const canvas=()=>createCanvas(512,896)
globalThis.document={createElement:canvas}
const px=(c,u,v)=>[...c.getImageData(Math.floor(u*512),Math.floor(v*896),1,1).data]
const band={...defaultBand(),fill:'color',ink:'tip',color:'#8b143e'}
const dots=canvas()
const outside=[[.26,.16],[.7,.21],[.5,.36],[.25,.52],[.78,.56],[.46,.68],[.71,.84],[.21,.82]]
const inside=[[.3,.062],[.5,.068],[.7,.062]]
const d=dots.getContext('2d');d.fillStyle='#ffffff'
for(const [u,v] of [...outside,...inside])d.fillRect(512*u-3,896*v-3,7,7)
const draw=(s,layer=null,aspect=.56)=>{
 const c=canvas().getContext('2d')
 c.fillStyle='#286251';c.fillRect(0,0,512,896);foundation(c,s.band)
 placeInk(c,s,layer);ornaments(c,s,aspect)
 return c
}
const trial=draw({band},dots)
const hole=cutout(dots,band).getContext('2d')
for(const point of outside){
 assert.deepEqual(px(trial,...point),[40,98,81,255])
 assert.equal(px(hole,...point)[3],0)
}
for(const point of inside)assert.deepEqual(px(trial,...point),[255,255,255,255])
const changed={...band,depth:40,bow:-10}
assert.equal(inZone(changed,.5,.36),true)
assert.deepEqual(px(draw({band:changed},dots),.5,.36),[255,255,255,255])
assert.deepEqual(px(draw({band},dots),.5,.36),[40,98,81,255])
for(const tilt of [-48,0,48])for(const bow of [-45,0,45])for(const depth of [2,48,95]){
 const b={...band,depth,tilt,bow,dots:true},c=draw({band:b})
 for(let i=0;i<49;i++){
  // Sample beyond the entire pixel footprint of a sloping antialiased edge.
  const u=(i+.5)/49,x=Math.floor(u*512)
  const v=Math.max(depthAt(b,x/512),depthAt(b,(x+1)/512))+2/896
  if(v<1)assert.deepEqual(px(c,u,v),[40,98,81,255])
 }
}
const clear=editPattern({band},'band','fill','clear')
assert.ok(clearTip(clear.band))
const c=draw(clear,dots)
assert.deepEqual(px(c,.5,.04),[0,0,0,0])
assert.deepEqual(px(c,.5,.90),[40,98,81,255])
for(const backdrop of ['#ffffff','#151515']){
 const bg=canvas().getContext('2d')
 bg.fillStyle=backdrop;bg.fillRect(0,0,512,896)
 const expected=px(bg,.5,.04)
 bg.drawImage(c.canvas,0,0)
 assert.deepEqual(px(bg,.5,.04),expected)
 assert.deepEqual(px(bg,.5,.90),[40,98,81,255])
}
const half=editPattern(clear,'band','opacity',50)
assert(Math.abs(px(draw(half),.5,.04)[3]-128)<=1)
const lit=optical(null,'coat',{kind:'magnet',color:'#ff0000'})
const dust=optical(lit,'powder',{tool:'glitter',powder:{zone:'all',count:700},color:'#ffffff',points:[]})
assert.ok(dust?.powders?.length)
const cropped=maskLight(dust,clear.band,optical)
assert.equal(cropped.ink[3],0);assert.notEqual(cropped.ink.at(-1),0)
assert.notEqual(dust.ink[3],0)
const filtered=bakePowder(cropped.powders)
assert.equal(filtered.slice(0,256*25*4).some(Boolean),false)
assert(filtered.some(Boolean))
const s={cap:true,E:6,art:0,band,parts:[{u:.4,v:.6,size:1}],...editPattern({},'weave','kind','tweed')}
const a={R:[s,{...s},{...s},{...s},{...s}],L:[]},b=cloneAll(a)
for(const i of [1,3])Object.assign(b.R[i],editPattern(b.R[i],'weave','x.width',5))
assert.deepEqual(changedNails(a,b),[['R',1],['R',3]])
assert.equal(a.R[1].weave.x.width,3.2)
assert.equal(b.R[1].weave.y.width,1.5)
assert.equal(b.R[1].parts,a.R[1].parts)
Object.assign(b.R[1],editPattern(b.R[1],'weave','zone','body'))
const stored=await unpack(await pack(b))
assert.deepEqual(stored,b)
assert.deepEqual(draw(stored.R[1]).canvas.toBuffer('image/png'),draw(b.R[1]).canvas.toBuffer('image/png'))
assert.deepEqual(editPattern(stored.R[1],'band','remove').weave.zone,'all')
assert.ok(painted({weave:s.weave}))
const copy=designFor(s,{W:11,L:14},{W:7,L:9})
Object.assign(copy,editPattern(copy,'band','depth',25))
assert.equal(s.band.depth,10)
assert.deepEqual(px(draw({}),.5,.06),[40,98,81,255])
console.log('Band, ink and sticker clipping, light, powder, two backdrops, 27 boundary extremes, multi-finger editing, copy, restore OK')

const {matchPreset}=await import('../src/band.mjs')
const restored=editPattern(half,'band','fill','clear')
assert.equal(restored.band.opacity,50)
const slanted=matchPreset(restored,{art:4})
assert.equal(slanted.tilt,-15)
assert.equal(slanted.fill,'color')
assert.equal(matchPreset({band:slanted,art:4},{second:'#084252'}).color,'#084252')
assert.equal(matchPreset({band:slanted,art:4},{art:4}),null)
assert.equal(matchPreset({band:slanted,art:3},{second:'#084252'}),null)
assert.equal(restored.band.tilt,0)

// A label and output must identify a single control, including both opacity sliders.
const {patternPanel}=await import('../src/pattern-panel.js')
const elements={}
const makeField=id=>elements[id]??={querySelectorAll:()=>[],addEventListener(){}}
globalThis.document.getElementById=makeField
patternPanel({names:['親指','人差し指','中指','薬指','小指']})
const html=elements.patternPanel.innerHTML
const controls=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1])
assert.equal(new Set(controls).size,controls.length)
for(const m of html.matchAll(/\bfor="([^"]+)"/g))assert.ok(controls.includes(m[1]))

// A French outline follows the rounded boundary, including after resizing.
const rim={...band,depth:18,bow:19,lineWidth:1.6,lineColor:'#d6a04c',metal:true}
for(const rounding of [-100,0,100]){
 const curved={...rim,rounding}
 for(const u of [0,.5,1])assert.equal(depthAt(curved,u),depthAt(rim,u))
 assert.equal(Math.sign(depthAt(curved,.25)-depthAt(rim,.25)),Math.sign(rounding))
 for(const aspect of [.37,.85,1.3]){
  const edge=canvas().getContext('2d')
  ornaments(edge,{band:curved},aspect)
  for(const u of [.1,.25,.5,.73,.9]){
   const v=depthAt(curved,u)
   assert(px(edge,u,v)[3]>200)
   for(const delta of [-.05,.05])assert.equal(px(edge,u,v+delta)[3],0)
  }
 }
}
const dotted={...band,dots:true,depth:18,bow:10,rounding:-30,columns:6,rows:2,size:5}
const almond={j:5,E:7,cap:true,band:dotted},spec={W:11,L:13,R:10}
const texture=s=>{
 const ctx=canvas().getContext('2d')
 ornaments(ctx,s,spec.W/(spec.L+s.E),spec)
 return ctx.getImageData(0,0,512,896).data
}
const originalDots=texture(almond)
assert.deepEqual(texture(await unpack(await pack(almond))),originalDots)
const legacyDots=texture({...almond,band:{...dotted,evenDots:false}})
assert.deepEqual(texture({...almond,band:{...dotted,evenDots:undefined}}),legacyDots)
assert(originalDots.some((v,i)=>v!==legacyDots[i]))
// Count the separate dots and check their extent after projecting the actual
// almond surface. None of these twelve dots should be cut off at the sides.
const {surface}=await import('../src/forms.mjs')
const seen=new Set()
let groups=0
for(let i=0;i<512*896;i++){
 if(seen.has(i)||originalDots[4*i+3]<128)continue
 groups++
 const queue=[i]
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
 while(queue.length){
  const p=queue.pop()
  if(seen.has(p)||originalDots[4*p+3]<128)continue
  seen.add(p)
  const u=(p%512+.5)/512,v=(Math.floor(p/512)+.5)/896
  assert(u>.002&&u<.998&&v>.002&&v<depthAt(dotted,u))
  const [x,y]=surface(spec,almond.j,almond.E,2*u-1,1-v)
  left=Math.min(left,x);right=Math.max(right,x)
  top=Math.min(top,y);bottom=Math.max(bottom,y)
  queue.push(p-1,p+1,p-512,p+512)
 }
 const size=dotted.size*spec.W/100
 for(const extent of [right-left,bottom-top])assert(Math.abs(extent-size)<.08)
}
assert.equal(groups,12)
console.log('Rounded French edges, metallic outline and 12 projected dots on an almond tip passed')
