import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {drawWeave} from '../src/weave.mjs'
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
const axis={color:'#ff0000',width:2,spacing:20,angle:0,offset:0}
const grid={kind:'grid',x:axis,y:{...axis,color:'#0000ff'},opacity:80}
function make(w=500,h=1000){return createCanvas(w,h).getContext('2d')}
function render(weave,aspect=.5){
 const c=make();drawWeave(c,weave,aspect);return c
}
function px(c,x,y){return Array.from(c.getImageData(x,y,1,1).data)}
const data=c=>c.getImageData(0,0,c.canvas.width,c.canvas.height).data
const close=(v,w,eps=2)=>assert(Math.abs(v-w)<=eps,v+' differs from '+w)
const c=render(grid)
assert.deepEqual(px(c,301,437),[0,0,0,0])
assert.deepEqual(px(c,250,437).slice(0,3),[255,0,0])
assert.deepEqual(px(c,301,500).slice(0,3),[0,0,255])
close(px(c,250,437)[3],204)
assert(px(c,250,500)[3]>204)
function stripes(c,vertical){
 const line=vertical?c.getImageData(0,437,500,1):c.getImageData(301,0,1,1000)
 const groups=[]
 for(let i=3;i<line.data.length;i+=4){
  if(line.data[i]<128)continue
  const p=(i-3)/4
  if(groups.at(-1)?.at(-1)!==p-1)groups.push([])
  groups.at(-1).push(p)
 }
 return groups
}
for(const ratio of [.25,.5,1,1.5]){
 const d=render(grid,ratio),xx=stripes(d,true),yy=stripes(d,false)
 close(xx[1][0]-xx[0][0],100)
 close(xx[1].length,10)
 close(yy[2][0]-yy[1][0],200*ratio)
 close(yy[1].length,20*ratio)
}
const moved=render({...grid,x:{...axis,offset:25,width:4}})
close(stripes(moved,true)[2][0],265)
close(stripes(moved,true)[2].length,20)
assert.deepEqual(stripes(moved,false),stripes(c,false))
const tilted=render({...grid,x:{...axis,angle:45},y:{width:0}},1)
assert(px(tilted,200,600)[3]>190)
assert.equal(px(tilted,250,600)[3],0)
for(const kind of ['grid','plaid','tweed']){
 const s={...grid,kind,x:{...axis,spacing:15,angle:23},y:{...axis,spacing:37,angle:-24}}
 const a=render(s),b=render(JSON.parse(JSON.stringify(s)))
 assert.deepEqual(data(a),data(b))
 assert.deepEqual(data(a),data(render({...s,x:{...s.x,offset:100}})))
 assert(!data(render({...s,opacity:0})).some(Boolean))
 assert(!data(render({...s,x:{width:0},y:{width:0}})).some(Boolean))
 const p=make(512,896)
 p.fillStyle='#456789';p.fillRect(0,0,512,896)
 p.globalAlpha=.7
 p.beginPath();p.rect(0,0,512,200);p.clip()
 const original=p.globalAlpha,tx=p.getTransform()
 drawWeave(p,s,.55)
 assert.equal(p.globalAlpha,original)
 p.globalAlpha=1;p.fillRect(0,0,1,1);assert.deepEqual(px(p,0,0).slice(0,3),[69,103,137])
 assert.deepEqual(p.getTransform(),tx)
 assert.deepEqual(px(p,256,448),[69,103,137,255])
 assert(p.getImageData(0,0,512,200).data.some((v,i)=>!(i%4)&&v!==69))
}
const samples=['grid','plaid','tweed'].map(kind=>render({...grid,kind}).canvas.toBuffer('image/png').toString('base64'))
assert.equal(new Set(samples).size,3)
for(const s of [null,{}, {kind:'foo'}, {kind:'grid',x:{width:Infinity}}])assert(!data(render(s)).some(Boolean))
console.log('Weave: independent axes, physical pitch, angle, offset, width, opacity, deterministic redraw and clipping passed')

// A woven look is an editable material. A saved design without the option
// still uses its original thread pattern, even when one axis is edited.
for(const kind of ['plaid','tweed']){
 const old={...grid,kind,x:{...axis,width:6,spacing:24,angle:9}}
 const weave={...old,threads:true,accent:'#e6bd76',shine:90}
 const ink=data(render(weave)),dataOld=data(render(old))
 assert.deepEqual(data(render(old)),data(render({...weave,threads:false})))
 assert.deepEqual(ink,data(render(JSON.parse(JSON.stringify(weave)))))
 assert.deepEqual(ink,data(render({...weave,x:{...weave.x,offset:100}})))
 assert(!data(render({...weave,x:{width:0},y:{width:0}})).some(Boolean))
 const unlit=data(render({...weave,shine:0}))
 assert.deepEqual(unlit,data(render({...weave,shine:0,accent:'#005599'})))
 assert(ink.some((v,i)=>v!==unlit[i]))
 assert(ink.some((v,i)=>v!==dataOld[i]))
}
