import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import R from '../dist/R.json' with {type:'json'}
import {collision} from '../src/jewels.js'
import {shape} from '../src/forms.mjs'
import {wideTip,tipSpec} from '../src/tip-size.mjs'
import {planSetting} from '../src/setting-plan.mjs'
import {settingSurface,edgeDistance} from '../src/setting-surface.mjs'

const spec={W:12,L:20},stone={kind:2,u:.5,v:.5,size:3,color:'#444444'}
function rig(i,j,E,wide=false){
 const p=wide?tipSpec(R[i],{tipSize:wideTip(i),E}):R[i]
 const {v,f,uv}=shape(p,j,E,true),g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v.flat(),3));g.scale(.001,.001,.001)
 g.setAttribute('uv',new T.Float32BufferAttribute(uv.flat(),2));g.setIndex(f.flat());g.computeVertexNormals()
 const spec={W:p.W,L:p.L+E}
 return {spec,geometry:g,surface:settingSurface(spec,g),check:parts=>collision(g,parts)}
}
test('straight and hand-drawn rows keep their requested minimum spacing across bends',()=>{
 const o={mode:'line',count:5,size:1.2,gap:.35,angle:25}
 const line=planSetting({spec},o)
 assert.equal(line.added,5)
 const path=planSetting({spec},{...o,mode:'path',count:25,points:[[.1,.1],[.45,.4],[.65,.17],[.85,.77]]})
 assert(path.added>=12)
 for(const row of [line,path]){
  for(const [i,p] of row.parts.entries())for(const q of row.parts.slice(0,i))
   assert(Math.hypot((p.u-q.u)*spec.W,(p.v-q.v)*spec.L)>=1.54999)
 }
})
test('Fill follows coffin, stiletto and wide tip geometry and leaves anchors in place',()=>{
 for(const args of [[1,7,12],[4,6,13],[3,0,3,true]]){
  const c=rig(...args),anchor={...stone,size:1.7,settingLocked:true}
  const o={mode:'fill',size:1.85,minSize:.58,count:145,gap:.035,inset:.09}
  const result=planSetting({...c,parts:[anchor]},o)
  assert(!result.error,result.error);assert(result.added>20);assert(result.small>4)
  assert.equal(result.parts[0],anchor)
  for(const p of result.parts.slice(1)){
   const q=c.surface.xy([p.u,p.v])
   assert(edgeDistance(q,c.surface.edge)>=p.size/2+.0899)
  }
  assert.deepEqual(result,planSetting({...c,parts:[anchor]},o))
 }
})
test('Rows follow real rounded edges, with no UV stretch',()=>{
 for(const [c,side] of [[rig(0,1,1,true),'all'],[rig(3,3,6),'right']]){
  const o={mode:'edge',size:.9,count:96,gap:.08,side,inset:.2}
  const row=planSetting(c,o)
  assert(row.added>13,row.error)
  for(const p of row.parts){
   const distance=edgeDistance(c.surface.xy([p.u,p.v]),c.surface.edge)
   assert(Math.abs(distance-.66)<.035,String(distance))
  }
 }
})
test('A frame uses a real centred mount, and surrounding beads leave it untouched',()=>{
 const c=rig(2,3,6)
 const frame=planSetting(c,{mode:'frame',kind:2,size:4,center:[.49,.5]})
 assert.equal(frame.added,2,frame.error)
 assert.equal(frame.parts[1].over,0)
 assert.equal(frame.parts[1].u,frame.parts[0].u)
 const halo=planSetting({...c,parts:frame.parts},{mode:'halo',index:0,kind:6,size:.63,gap:.04,inset:.03})
 assert(halo.added>=21,halo.error)
 assert.deepEqual(halo.parts.slice(0,2),frame.parts)
 assert(planSetting({...c,parts:frame.parts},{mode:'move',index:0}).error)
})
test('Oval bezel retains colour, position and angle of stone',()=>{
 const c=rig(2,1,6),p={...stone,kind:5,size:6,v:.47,color:'#285450',angle:20}
 const result=planSetting({...c,parts:[p]},{mode:'bezel',index:0,rim:'#d59f4a',bezel:96})
 assert.equal(result.parts[0].form3d.cut,'oval')
 const {form3d,fine,...rest}=result.parts[0]
 assert.deepEqual(rest,p)
 assert.equal(form3d.bezel,96)
 assert.equal(form3d.rim,'#d59f4a')
})
test('locking, rearrangement and refusal are transactional',()=>{
 const init=[stone,{...stone,size:1,u:.625},{...stone,lattice:{i:0},v:.85,size:1}]
 const copy=structuredClone(init)
 const locked=planSetting({spec,parts:init},{mode:'lock',index:0})
 assert(locked.parts[0].settingLocked)
 const c={spec,parts:locked.parts}
 assert(planSetting(c,{mode:'move',index:0,center:[.25,.5]}).error)
 const next=planSetting(c,{mode:'space',gap:.2})
 assert.equal(next.moved,1);assert(next.shift>=.7)
 assert.equal(next.parts[0],c.parts[0]);assert.equal(next.parts[2],c.parts[2])
 assert(!planSetting(c,{mode:'lock',index:0}).parts[0].settingLocked)
 assert.deepEqual(copy,init)
 assert.deepEqual(planSetting({spec,check:()=>'隣の爪'},{mode:'edge'}),{error:'隣の爪'})
})
test('malformed inputs, occupied positions and impossible rows cannot be applied',()=>{
 for(const bad of [{count:NaN},{count:Infinity},{size:.01},{gap:-1},{index:9,mode:'bezel'},
  {center:[0,2]},{mode:'path',points:[[0,.5]]},{mode:'fill',zone:'polygon'},{color:'red'},{mode:'other'}])
  assert(planSetting({spec},bad).error)
 for(const parts of [[null],[{...stone,over:0}],[{...stone,size:NaN}],[{...stone,u:1.2}],new Array(2)])
  assert(planSetting({spec,parts},{mode:'fill'}).error)
 assert(planSetting({spec,parts:[stone]},{mode:'line',count:1}).error)
 assert(planSetting({spec,parts:[stone,stone]},{mode:'space',gap:3}).error)
 const result=planSetting({spec},{mode:'fill',size:.82,zone:'polygon',points:[[.1,.2],[.7,.2],[.7,.6],[.1,.6]]})
 assert(result.parts.every(p=>p.u>.1&&p.u<.7&&p.v>.2&&p.v<.6))
})
test('variable line spacing, size and actual mesh depth, with measured clearance',()=>{
 const c=rig(2,1,7)
 const o={mode:'path',points:[[.2,.17],[.5,.5],[.72,.83]],size:1.9,endSize:.55,gap:.05,endGap:.38,depth:133,endDepth:61}
 const row=planSetting(c,o)
 assert(row.added>7,row.error)
 const a=row.parts[0],z=row.parts.at(-1)
 assert(a.size>z.size&&a.form3d.depth>z.form3d.depth)
 assert(row.changes.at(-1).gap>row.changes[0].gap)
 const patch=planSetting(c,{...o,mode:'fill',zone:'polygon',points:[[.13,.17],[.87,.17],[.87,.87],[.13,.87]],minSize:.52})
 assert(patch.added>8,patch.error)
 assert(new Set(patch.parts.map(p=>p.form3d?.depth)).size>3)
 assert.equal(patch.changes.length,patch.added)
})
test('star and square layouts follow the real outline, wire is editable, empty ring takes a mounted stone',()=>{
 const c=rig(2,1,7)
 for(const kind of [9,3,8,5]){
  const p={...stone,kind,size:5.4,angle:18}
  const context={...c,parts:[p]}
  const o={mode:'halo',follow:'outside',index:0,kind:6,size:.45,gap:.04,inset:.22}
  const row=planSetting(context,o)
  assert(row.added>13,String(kind)+' '+row.error)
  const [x,y]=c.surface.xy([.5,.5])
  const d=row.changes.map(({to:[u,v]})=>Math.hypot(x-u,y-v))
  assert(Math.max(...d)-Math.min(...d)>.39)
  const wire=planSetting(context,{...o,mode:'wire'})
  assert.equal(wire.curves[0].points.length,40)
  assert(wire.curves[0].closed)
 }
 const frame={...stone,kind:7,size:6}
 const context={...c,parts:[frame]}
 const inner=planSetting(context,{mode:'halo',kind:6,follow:'inside',index:0,size:.53,gap:.04,inset:.18})
 assert(inner.added>=15,inner.error)
 const seat=planSetting(context,{mode:'seat',index:0})
 assert.equal(seat.parts[1].over,0)
 assert.equal(seat.parts[1].size,5.28)
 assert(planSetting({...c,parts:seat.parts},{mode:'seat',index:0}).error)
})
test('a pinned row stays intact while a pearl, its seat and a surrounding row fit together',()=>{
 const c=rig(0,0,3,true)
 const row=planSetting(c,{mode:'line',center:[.5,.09],size:1,count:7})
 const pin=planSetting({...c,parts:row.parts},{mode:'lock',index:0,lockCount:7})
 assert(pin.parts.every(p=>p.settingLocked))
 const full=planSetting({...c,parts:pin.parts},{mode:'frame',center:[.5,.58],size:6.5,trim:.85})
 assert(full.added>25,full.error)
 assert.deepEqual(full.parts.slice(0,7),pin.parts)
 assert.equal(full.parts[8].over,7)
 assert(planSetting({...c,parts:pin.parts},{mode:'frame',size:8.7,trim:1.8}).error)
})
