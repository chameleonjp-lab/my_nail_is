import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {validCurves,resolveCurves,removeCurve,paintCurves,clipCurves,reflectCurves,inkMask,hasWindow} from '../src/curves.mjs'
import {validStrands} from '../src/thread-tools.mjs'
import {flipDesign} from '../src/mirror.mjs'
import {defaultWeave} from '../src/band.mjs'
import {drawWeave} from '../src/weave.mjs'
import {transferDesign} from '../src/partial-copy.mjs'
import {newMaterial} from '../src/material-layers.mjs'
globalThis.document={createElement:()=>createCanvas(1,1)}
const path={kind:'flow',points:[[20,10,120],[80,90,10]],color:'#146060',width:9,smooth:0,soft:80,bias:35}
const branch={...path,points:[[31,23,120],[40,60,30]],parent:0,at:25}
const list=[path,branch,{...branch,parent:1,at:50}]
assert.ok(validCurves(list))
for(const p of [{at:NaN},{at:101},{width:61},{points:[[0,0,1]]},{points:[...branch.points,[0,Infinity,0]]},{color:'#eeee'},{parent:1},{hide:0},{spacingEnd:0},{gap:101},{kind:'unknown'}])assert.equal(validCurves([path,{...branch,...p}]),false)
assert.equal(validCurves(Array(33).fill(path)),false)
for(const aspect of [.1,.3,.7,1,2,4]){
 const result=resolveCurves(list,aspect)
 assert.ok(Math.abs(result[1].nodes[0][0]-35)<1e-6)
 assert.ok(Math.abs(result[1].nodes[0][1]*aspect-30)<1e-6)
 const removed=removeCurve(list,0,aspect)
 assert.equal(removed[1].parent,0)
 assert.equal(removed[0].parent,undefined)
 assert.ok(validCurves(removed))
 assert.ok(Math.abs(removed[0].points[0][1]-30)<1e-5)
 const reflected=reflectCurves(list)
 assert.deepEqual(reflectCurves(reflected),list)
 assert.equal(reflected[0].bias,-35)
}
const shape={...path,kind:'mask',points:[[15,15,100],[85,15,100],[85,85,100],[15,85,100]],clip:'both'}
const a=createCanvas(256,448),c=a.getContext('2d')
const pixel=(x,y)=>c.getImageData(x,y,1,1).data
for(const invert of [false,true]){
 const shapes=[{...shape,invert}]
 for(const group of ['ink','weave']){
  c.clearRect(0,0,256,448);c.save();clipCurves(c,shapes,.55,group);c.fillRect(0,0,256,448);c.restore()
  assert.equal(pixel(128,224)[3],invert?0:255)
  assert.equal(pixel(1,1)[3],invert?255:0)
 }
 const mask=inkMask(shapes,.55)
 assert.equal(mask[224*256+128],invert?255:0)
 assert.equal(mask[0],invert?0:255)
 c.fillRect(0,0,256,448)
 const windows=[{...shape,invert,kind:'clear',borderDots:true,spacingEnd:190,rim:2}]
 assert.ok(hasWindow(windows))
 paintCurves(c,windows,.55)
 assert.equal(pixel(128,224)[3],invert?255:0)
 assert.equal(pixel(1,1)[3],invert?0:255)
}
for(const kind of ['dots','ring','area','stroke','flow']){
 c.clearRect(0,0,256,448)
 paintCurves(c,[{...shape,kind,gap:25,fill:50,offset:2,vary:30,spacingEnd:80}],.55)
 assert.ok(c.getImageData(0,0,256,448).data.some(v=>v))
}
const weave=defaultWeave()
const thread={width:4,color:'#aa5566',height:40,center:25,gap:30}
weave.x.strands={0:thread};weave.y.strands={2:{...thread}}
assert.ok(validStrands(weave.x));assert.ok(!validStrands({strands:{a:thread}}))
assert.ok(!validStrands({strands:{1:{...thread,height:101}}}))
assert.deepEqual(flipDesign(flipDesign({weave})),{weave})
for(const kind of ['grid','tweed','plaid'])for(const threads of [true,false])drawWeave(c,{...weave,kind,threads},.55)
const s={cap:true,curves:list,weave,materials:[newMaterial('gel')],E:7}
const to={cap:true,E:3},dim={W:12,L:15}
assert.deepEqual(transferDesign(s,to,dim,dim,['pattern']).curves,list)
assert.equal(transferDesign(s,to,dim,dim,['color']).curves,undefined)
assert.deepEqual(transferDesign(s,to,dim,dim,['finish']).materials,s.materials)
console.log('Curves, branches, masks, transparency, strands, mirroring and partial transfer passed')
