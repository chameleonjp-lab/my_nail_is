import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {collections} from '../src/collections.js'
import {editPattern} from '../src/band.mjs'
import {cellColour,paintCell,weaveGrid} from '../src/weave.mjs'
import {settingTransform} from '../src/ornament-group.mjs'
import {flipDesign} from '../src/mirror.mjs'

globalThis.document={createElement:()=>createCanvas(1,1)}
const sample=key=>collections.find(c=>c.key===key)

const plaid=sample('plaid').nail(2,2)
const patch=editPattern(plaid,'weave','x.width',3.5)
assert.deepEqual(patch,{weave:{...plaid.weave,x:{...plaid.weave.x,width:3.5}}})
assert.equal(plaid.weave.x.width,8)
assert.equal(plaid.weave.y.width,4.5)

const flower=sample('flower').nail(2,2)
const petal=flower.parts[0]
assert.equal(petal.kind,18)
for(const step of [.05,.15,.5]){
 for(const [direction,x,y] of [['left',-1,0],['right',1,0],['up',0,-1],['down',0,1]]){
  const moved=settingTransform(flower.parts,[0],direction,[10,20],step)
  assert.deepEqual(moved.parts,[{...petal,u:.55+x*step/10,v:.58+y*step/20},flower.parts[1]])
  assert.equal(petal.u,.55)
  assert.equal(petal.v,.58)
 }
}

const argyle=sample('argyle').nail(2,2)
const w=argyle.weave
for(const angle of [45,0,-45])for(const ratio of [.35,.65,1]){
 const grid=weaveGrid({...w,x:{...w.x,angle},y:{...w.y,angle}},ratio)
 const {u,v}=grid.point(-.5,.5)
 const old={...w.cells,marks:{...w.cells.marks,'0:0':'a'}}
 const now=paintCell(old,grid,u,v,'#e75056')
 assert.equal(cellColour(old,-1,0),'#5b2c59')
 assert.equal(cellColour(now,0,0),old.a)
 assert.equal(cellColour(now,0,-1),old.b)
 assert.equal(cellColour({...now,a:'#000000'},-1,0),'#e75056')
 assert.equal(paintCell(now,grid,u,v,'#e75056'),now)
 assert.equal(paintCell(now,grid,u,v,'invalid'),now)
 assert.equal(paintCell(now,grid,-1,v,'a'),now)
 assert.equal(cellColour(paintCell(now,grid,u,v,'clear'),-1,0),undefined)
 const other=grid.point(.5,.5)
 const cells=paintCell(now,grid,other.u,other.v,'#abcdef')
 const mirrored=flipDesign({weave:{...w,cells:JSON.parse(JSON.stringify(cells))}})
 assert.equal(cellColour(mirrored.weave.cells,-2,0),'#abcdef')
 assert.deepEqual(flipDesign(mirrored).weave.cells,cells)
 const alt={...old,mode:'alternate',marks:{}}
 assert.equal(cellColour(alt,-1,0),old.b)
 assert.equal(cellColour(paintCell(alt,grid,u,v,'clear'),-1,0),undefined)
}
console.log('Plaid width, flower placement and independent argyle cell colour passed.')
