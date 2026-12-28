// Delay PNG completion to make overlapping taps deterministic. The real
// composition, WebGL readback, pose and save handlers all run here.
import assert from 'node:assert/strict'
import {BoxGeometry,Mesh,Scene,Group} from 'three'
import {showcase,thumbnail} from '../src/showcase.js'

const elements=new Map(),pending=[],canvases=new Set()
const tick=()=>new Promise(done=>setImmediate(done))
const node=()=>({
 children:[],style:{setProperty(){}},classList:{toggle(){}},
 getAttribute(k){return this[k]},setAttribute(k,v){this[k]=String(v)},removeAttribute(k){delete this[k]},
 append(...items){this.children.push(...items)},addEventListener(){},
 prepend(...items){this.children.unshift(...items)},
 replaceChildren(...items){this.children=items},
 get firstElementChild(){return this.children[0]},
 querySelector(selector){assert.equal(selector,'.shootChoices');return el(selector)},
 showModal(){this.open=true},close(){this.open=false;this.onclose()}
})
const el=id=>{if(!elements.has(id))elements.set(id,node());return elements.get(id)}
function canvas(){
 const c={
  width:0,height:0,
  getContext:()=>({
   createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
   putImageData:({data})=>{
    assert.deepEqual([...data.slice(0,4)],[0,200,255,255])
    assert.deepEqual([...data.slice(-4)],[100,0,40,255])
   },
   createLinearGradient:()=>({addColorStop(){}}),fillRect(){},drawImage(){}
  }),
  toBlob(done,type){assert.equal(type,'image/png');pending.push({done,canvas:c,width:c.width,height:c.height})}
 }
 canvases.add(c)
 return c
}
globalThis.document={getElementById:el,createElement:type=>type==='canvas'?canvas():node()}
globalThis.requestAnimationFrame=callback=>setImmediate(callback)
globalThis.matchMedia=()=>({matches:false})
let current=null,allocated=0,draws=0
const renderer={
 isWebGLRenderer:true,capabilities:{maxSamples:4},
 getRenderTarget(){return current},
 setRenderTarget(target){
  current=target
  if(target){allocated++;target.addEventListener('dispose',()=>allocated--)}
 },
 render(){draws++},
 readRenderTargetPixels(target,x,y,w,h,buf){
  assert.equal(target.samples,4)
  buf.set([100,0,40,255],4*(w-1))
  buf.set([0,200,255,255],4*w*(h-1))
 }
}
const cap=new Mesh(new BoxGeometry(.014,.02,.001))
cap.userData.loose=true
const hand={photo:{model:new Group(),nails:[]}}
const api={
 renderer,scene:new Scene(),names:['親指','人差し指'],
 load:async()=>hand,current:()=>({digit:1,side:'R'}),designs:()=>[cap,cap],
 ready:()=>true,title:()=>'テスト',resume(){}
}
showcase(api)
const click=(id,index)=>index==null?el(id).onclick():el(id).children[index].onclick()
const wait=async()=>{
 for(let n=0;n<12&&!pending.length;n++)await tick()
 assert.equal(pending.length,1,'only the latest frame is pending')
 assert.equal(allocated,0,'the GPU target is released before PNG encoding')
 assert.equal(current,null)
}
const complete=async()=>{
 const {done,width,height}=pending.shift()
 done(new Blob(['pixels'],{type:'image/png'}))
 await tick()
 return [width,height]
}
click('openShoot')
await wait()
for(let n=0;n<18;n++)click('tones',n%5)
console.log('PNG encodes pending after 18 taps:',pending.length)
assert.equal(pending.length,1)
assert.equal(el('saveShot').href,undefined)
await complete()
await wait()
assert.equal(draws,1,'plain backgrounds reuse the plate')
assert.deepEqual(await complete(),[1200,1500])
assert.ok(el('saveShot').href.startsWith('blob:'))
click('tones',4)
assert.equal(el('saveShot').href,undefined)
assert.ok(el('shareShot').hidden)
await wait()
click('frames',7)
click('tones',5)
click('tones',6)
await complete()
await wait()
assert.equal(el('saveShot').href,undefined,'obsolete image must not become downloadable')
assert.deepEqual(await complete(),[1500,1000])
assert.match(el('saveShot').download,/透過\.png$/)
click('frames',2)
await wait()
click('endShoot')
click('openShoot')
click('frames',4)
await complete()
await wait()
assert.deepEqual(await complete(),[1200,1500])
assert.match(el('saveShot').download,/一本に寄る/)
click('endShoot')
assert.equal(el('saveShot').href,undefined)
assert.equal(el('photograph').src,undefined)
assert.equal(allocated,0)
assert.ok([...canvases].every(c=>!c.width),'no photo canvas is retained after close')
// A transparent frame must remain readable while WebKit encodes it.
click('openShoot');click('tones',6);await wait()
const active=pending[0].canvas
click('frames',1)
assert.ok(active.width>0)
await complete();await wait()
assert.equal(active.width,0)
// Interrupt a never-settling preview decode with a different background.
el('photograph').decode=()=>new Promise(()=>{})
await complete()
click('tones',3)
delete el('photograph').decode
await wait();await complete()
assert.ok(el('saveShot').href.startsWith('blob:'))
click('endShoot')
assert.ok([...canvases].every(c=>!c.width))
const thumb=thumbnail(api,hand,[cap],.03)
assert.deepEqual([thumb.width,thumb.height],[36,45])
thumb.width=0
assert.equal(allocated,0)
console.log('Photo queue, dimensions, row order, stale requests, re-entry and cleanup passed')
