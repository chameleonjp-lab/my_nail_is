import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {pack,unpack} from '../src/works.mjs'
import {weaveGrid,drawWeave} from '../src/weave.mjs'
import {anchorPart,latticeEdit,intersections,nearest} from '../src/lattice.mjs'
import {editPattern,defaultBand,ornaments} from '../src/band.mjs'

const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
const axis={angle:45,width:1,spacing:25,offset:0,color:'#222222'}
const weave={kind:'grid',opacity:100,x:axis,y:axis,zone:'all'}
const aspect=1/1.75
const exact=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' differs from '+y)
const part={u:.68,v:.6,size:.55,kind:1,angle:0}
const s={weave,parts:[part,{...part,over:0},{...part,u:.1,v:.4}]}
const near=nearest(intersections(s,aspect),part,aspect)
assert.equal(near.x,1);assert.equal(near.y,0)
const pinned={...s,...latticeEdit(s,{parts:anchorPart(s.parts,0,near)},aspect).patch}
assert.equal(s.parts[0].lattice,undefined)
exact(pinned.parts[0].u,.5+.25*Math.SQRT1_2)
const moved={...pinned,...latticeEdit(pinned,editPattern(pinned,'weave','x.spacing',40),aspect).patch}
const [bead,child,free]=moved.parts
exact(bead.u,.5+.40*Math.SQRT1_2)
exact(bead.v,.5+.40*Math.SQRT1_2*aspect)
exact(Math.hypot(bead.u-pinned.parts[0].u,(bead.v-pinned.parts[0].v)/aspect),.15)
assert.equal(child.u,bead.u);assert.equal(child.v,bead.v);assert.equal(child.over,0)
assert.equal(free,s.parts[2])
const detached=anchorPart(moved.parts,0,null)
assert.equal(detached[0].lattice,undefined)
const noLink={...moved,parts:detached}
assert.equal(latticeEdit(noLink,editPattern(noLink,'weave','x.spacing',30),aspect).patch.parts,undefined)
assert.equal(latticeEdit(moved,{weave:null},aspect).patch.parts[0].u,bead.u)
assert.equal(latticeEdit(moved,{weave:null},aspect).patch.parts[0].lattice,undefined)
assert.ok(latticeEdit(moved,{parts:anchorPart(moved.parts,2,near)},aspect).error)
assert.ok(latticeEdit(moved,{parts:anchorPart(moved.parts,1,near)},aspect).error)
assert.ok(latticeEdit(moved,editPattern(moved,'weave','y.angle',-45),aspect).error)
assert.ok(latticeEdit(moved,editPattern(moved,'weave','y.width',0),aspect).error)
assert.ok(latticeEdit(moved,{weave:{...weave,zone:'tip'},band:defaultBand()},aspect).error)
assert.ok(latticeEdit(moved,{weave:{...weave,x:{...axis,angle:0,spacing:60}}},aspect).error)
assert.ok(latticeEdit(moved,editPattern(moved,'weave','x.offset',100),aspect).error)
const long=latticeEdit(moved,{},.28).patch
exact(long.parts[0].v,.5+.4*Math.SQRT1_2*.28)
const restore=await unpack(await pack(moved))
assert.deepEqual(restore,moved)
assert.deepEqual(await unpack(await pack(noLink)),noLink)
const cells={mode:'alternate',a:'#ff0000',b:'#00ff00',marks:{'0:0':'b','-1:0':'clear'}}
const pixels=new WeakMap()
function px(c,p){
 if(!pixels.has(c))pixels.set(c,c.getImageData(0,0,512,896).data)
 const start=(Math.floor(p.u*512)+Math.floor(p.v*896)*512)*4
 return [...pixels.get(c).subarray(start,start+4)]
}
const render=(w,r)=>{
 const c=createCanvas(512,896).getContext('2d')
 drawWeave(c,w,r);return c
}
let count=0
for(const ratio of [.25,.57,1.3])for(const angle of [-48,0,45])for(const offset of [0,32,100]){
 const w={...weave,cells,x:{...axis,angle,offset},y:{...axis,angle:13,spacing:18}}
 const g=weaveGrid(w,ratio),ctx=render(w,ratio)
 for(const node of intersections({weave:w},ratio)){
  const p=g.at(node.u,node.v)
  exact(p.x,node.x);exact(p.y,node.y)
  if(node.u>.01&&node.u<.99&&node.v>.01&&node.v<.99){
   assert.ok(px(ctx,node)[3]>240)
   count++
  }
 }
 for(const [x,y] of [[0,0],[0,1],[-1,0],[-1,-1],[1,0]]){
  const p=g.point(x+.5,y+.5)
  if(Math.min(p.u,p.v,1-p.u,1-p.v)<.01)continue
  const expected=cells.marks[x+':'+y]??((x+y)&1?'b':'a')
  assert.deepEqual(px(ctx,p),{a:[255,0,0,255],b:[0,255,0,255],clear:[0,0,0,0]}[expected])
 }
}
const original={...weave,cells:{...cells,mode:'custom'}}
const originalGrid=weaveGrid(original,aspect)
const load=await unpack(await pack(original))
const restored=render(load,aspect)
assert.deepEqual(px(restored,originalGrid.point(.5,.5)),[0,255,0,255])
assert.deepEqual(px(restored,originalGrid.point(-.5,-.5)),[0,0,0,0])
const clip=createCanvas(512,896).getContext('2d')
ornaments(clip,{weave:{...weave,cells,zone:'tip'},band:defaultBand()},aspect)
assert.deepEqual(px(clip,originalGrid.point(.5,.5)),[0,0,0,0])
console.log('Grid links, undo-safe detach, copy, visible crossings, linked mounts, skewed cell colours and masking OK:',count,'crossings')
