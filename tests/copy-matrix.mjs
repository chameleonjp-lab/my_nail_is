import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {collectionDesign,collections} from '../src/collections.js'
import {transferDesign,fields,verifySelection} from '../src/partial-copy.mjs'
import {designFor} from '../src/designs.mjs'
import {tipSpec} from '../src/tip-size.mjs'
import {sprinkle} from '../src/powder.mjs'
import {flipDesign} from '../src/mirror.mjs'
import R from '../dist/R.json' with {type:'json'}
import L from '../dist/L.json' with {type:'json'}
globalThis.document={createElement:()=>createCanvas(1,1)}
const specs=[...R,...L]
let pairs=0,checks=0
for(let index=0;index<collections.length;index++){
 const set=collectionDesign(index)
 const nails=[...set.R,...set.L].map((n,i)=>({...n,col:i,back:{col:i+20},natural:{col:i+30},otherFit:{hex:'#ffefef'}}))
 for(const [i,s] of nails.entries())for(const [j,t] of nails.entries()){
  if(i===j)continue
  pairs++
  const from=tipSpec(specs[i],s),to=tipSpec(specs[j],t)
  for(const group of Object.keys(fields)){
   const out=transferDesign(s,t,from,to,[group])
   const protectedKeys=new Set([...Object.keys(t),...Object.keys(out)])
   for(const name of fields[group])protectedKeys.delete(name)
   for(const key of protectedKeys)assert.deepEqual(out[key],t[key],group+' changed '+key)
   if(group==='color')assert.equal(out.col,i)
   checks++
  }
  const all=transferDesign(s,t,from,to,['all'])
  const old=designFor(s,from,to)
  for(const key of ['otherFit','tipSize']){delete old[key];if(t[key])old[key]=t[key]}
  assert.deepEqual(old,all)
 }
}
assert.equal(pairs,810)
assert.equal(checks,6480)
assert.ok(verifySelection({cap:true},{cap:false},['back']))
const source={cap:true,E:7,col:2,parts:[{size:4,u:.3,v:.1}]},target={cap:true,E:25,col:4}
for(const exact of [false,true]){
 const next=transferDesign(source,target,{W:12,L:15},{W:9,L:15},['parts'],exact)
 assert.equal(next.parts[0].size,exact?4:3);assert.equal(next.E,25)
}
// Equal widths cannot mask the effect of a shorter receiving nail.
for(const loose of [false,true])for(const exact of [false,true]){
 const part={size:4,u:.5,v:.5}
 const s={cap:true,E:40,parts:[part],back:{parts:[part]}}
 const t={cap:true,E:5,...loose?{tipSize:{width:12,length:10}}:{}}
 const spec={W:12,L:10}
 const copy=transferDesign(s,t,spec,tipSpec(spec,t),['parts','back'],exact)
 const size=exact?4:loose?0.8:1.2
 for(const face of [copy,copy.back])assert.ok(Math.abs(face.parts[0].size-size)<1e-8)
 assert.equal(copy.E,5)
 assert.equal(part.size,4)
}
const mark=createCanvas(512,896)
for(const direction of ['left','right','even','root']){
 const coat={direction,fade:.72,count:120,seed:72,mix:.4}
 mark.optics={powders:[coat]}
 const a=[],b=[]
 sprinkle(coat,(...v)=>a.push(v))
 sprinkle(flipDesign({layer:mark}).layer.optics.powders[0],(...v)=>b.push(v))
 assert.equal(a.length,120)
 for(let i=0;i<a.length;i++){
  assert.ok(Math.abs(1-a[i][0]-b[i][0])<1e-8)
  assert.deepEqual(a[i].slice(1),b[i].slice(1))
 }
}
console.log('PASS',pairs,'pairs',checks,'selective transfers and 480 reflected particles')
