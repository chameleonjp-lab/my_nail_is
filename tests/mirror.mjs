import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {flipDesign} from '../src/mirror.mjs'
import {weaveGrid} from '../src/weave.mjs'
import {depthAt,lowerAt} from '../src/band.mjs'
import {raster,strokeItem} from '../src/layers.mjs'
globalThis.document={createElement:tag=>{assert.equal(tag,'canvas');return createCanvas(1,1)}}
const close=(a,b)=>assert(Math.abs(a-b)<1e-9)
let vertices=0
for(const offset of [0,5,23,67.5,100])for(const angle of [-36,0,44])for(const aspect of [.25,.7,1,1.6]){
 const weave={x:{width:2,angle,offset,spacing:28},y:{width:2,angle:-17,offset:42,spacing:31},cells:{mode:'alternate',marks:{'-2:1':'b','0:-1':'a'}}}
 const before=weaveGrid(weave,aspect)
 const src={weave,parts:[]}
 for(let y=-2;y<3;y++)for(let x=-2;x<3;x++)src.parts.push({...before.point(x,y),kind:2,lattice:{x,y}})
 const ref=flipDesign(src),after=weaveGrid(ref.weave,aspect)
 assert.deepEqual(ref.weave.cells.marks,{'0:1':'b','-2:-1':'a'})
 for(const p of ref.parts){
  const at=after.point(p.lattice.x,p.lattice.y)
  close(at.u,p.u);close(at.v,p.v);vertices++
 }
 assert.deepEqual(flipDesign(ref).weave,weave)
}
const mask=new Uint8Array(256*448);mask[4]=255;mask[5]=128
const layer=createCanvas(512,896),ink=new Uint8Array(128*224*4),field=ink.slice()
const c=layer.getContext('2d')
c.fillStyle='#cc233b';c.fillRect(10,40,24,14)
const first=strokeItem({mask,name:'筆',color:'#333333'})
first.dx=1;first.angle=10
layer.strokes={base:null,items:[first]}
layer.wet={rgba:new Uint8ClampedArray(4*256*448)}
layer.wet.rgba[2]=95
layer.heightMap=new Uint16Array(256*448);layer.heightMap[3]=355
layer.reserve=mask
ink.set([9,28,47,129]);field.set([201,143,99,72])
layer.optics={ink,field,wet:1,band:{profile:'arc',width:1.62,strength:.97,offset:.16},powders:[{seed:71,direction:'left',mask,tool:'glitter'},{cut:mask}]}
layer.adhesive={x:55,y:510,rx:2}
const source={art:4,layer,cap:true,j:6,E:9,file:Float32Array.of(1,4,7),pinch:{left:10,right:25},tipSize:{width:14,length:20},band:{ink:'tip',dots:true,tilt:5,curve:[5,8,14,20,21,24,25],stripe:[32,35,36,42,46,47,48]},
 gradient:{angle:33,stops:[{color:'#abc123'}],flow:{x:21,y:39,twist:35}},
 seals:[{x:.25,y:.3,angle:-35,cut:layer,surfaceCut:layer}],
 natural:{layer},back:{layer,seals:[{x:.75,y:.1,angle:3}]},
 parts:[{kind:7,u:.25,v:.5,angle:22},{kind:2,u:.25,v:.5,angle:75,over:0,mountAt:{radius:44,angle:60}},
 {kind:22,u:.25,v:.7,relief:{lines:[{x:20,turn:30,points:[[.25,.1],[-.2,.1]]}]}}]}
const out=flipDesign(source),back=flipDesign(out),a=out.layer
assert.equal(out.patternFlip,true)
assert.notEqual(a,layer)
assert.notEqual(a.strokes.items[0].alpha,first.alpha)
assert.equal(out.seals[0].surfaceCut,a)
assert.equal(out.seals[0].flipX,true)
assert.equal(out.back.seals[0].x,.25)
assert.equal(out.natural.layer,a)
assert.equal(out.seals[0].angle,35)
assert.equal(out.parts[1].u,.75)
assert.equal(out.parts[1].mountAt.angle,-60)
assert.equal(out.parts[2].relief.lines[0].points[0][0],-.25)
assert.equal(out.parts[2].relief.lines[0].turn,-30)
assert.equal(out.file[0],7)
assert.equal(out.pinch.left,25)
assert.equal(out.gradient.flow.x,79)
assert.equal(out.gradient.flow.twist,-35)
assert.deepEqual(out.tipSize,source.tipSize)
assert.equal(out.band.ink,'tip')
for(let i=0;i<=100;i++){
 close(depthAt(out.band,i/100),depthAt(source.band,1-i/100))
 close(lowerAt(out.band,i/100),lowerAt(source.band,1-i/100))
}
assert.equal(a.optics.band.offset,-.16)
assert.equal(layer.optics.band.offset,.16)
assert.equal(a.optics.powders[0].direction,'right')
assert.equal(a.optics.powders[0].mirrorX,true)
assert.equal(a.optics.powders[0].seed,71)
assert.equal(a.optics.powders[0].mask[251],255)
assert.equal(a.optics.powders[1].cut[251],255)
assert.equal(a.optics.field[127*4],55)
assert.equal(a.optics.field[127*4+2],99)
assert.equal(a.optics.ink[127*4+2],47)
assert.equal(a.heightMap[252],355)
assert.equal(a.wet.rgba[255*4+2],95)
assert.equal(a.adhesive.x,457)
assert.equal(a.reserve[251],255)
assert.equal(a.getContext('2d').getImageData(490,44,1,1).data[0],204)
assert.equal(a.getContext('2d').getImageData(18,44,1,1).data[3],0)
assert.deepEqual(back.layer.optics,layer.optics)
assert.deepEqual(back.parts,source.parts)
assert.deepEqual(back.layer.heightMap,layer.heightMap)
assert.deepEqual(raster(back.layer.strokes.items[0]).alpha,raster(first).alpha)
assert.equal(source.seals[0].angle,-35)
assert.equal(first.dx,1)
assert.equal(layer.heightMap[3],355)
console.log('Mirrored masks, pigments, marks, mounted parts and '+vertices+' grid points passed')
