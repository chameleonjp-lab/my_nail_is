import assert from 'node:assert/strict'
import {addOrnament,unavailable} from '../src/ornament.mjs'
const part={kind:12,u:.4,v:.55,size:3,color:'#bf193f',angle:15,relief:{detail:[1,2]}}
const spec={W:12,L:14},small={W:8,L:10}
const source={cap:true,E:6,parts:[part],col:3}
const target={cap:true,E:8,layer:{mark:1},art:5,parts:[{kind:1}],back:{parts:[{kind:2}]},otherFit:{j:2}}
const keep=structuredClone({source,target})
const one=addOrnament(source,0,target,spec,small),two=addOrnament(source,0,target,spec,small,true)
assert.equal(one.part.size,2)
assert.equal(one.next.parts.length,2)
assert.equal(one.next.layer,target.layer)
assert.equal(two.part.angle,-15)
assert.equal(two.part.u,.6)
assert.deepEqual(two.next.back,target.back)
one.part.angle=37;one.part.relief.detail[0]=9
assert.equal(two.part.relief.detail[0],1)
assert.deepEqual({source,target},keep)
for(const link of [{lattice:{x:0}},{over:0},{mountAt:{angle:1}}])assert(unavailable([{...part,...link}],0))
assert(unavailable([part,{...part,over:0}],0))
assert(addOrnament({...source,parts:[{...part,u:.01}]},0,target,spec,spec).error)
const edge={...source,parts:[{...part,u:.1}]}
assert(addOrnament(edge,0,target,spec,spec).error)
assert.equal(addOrnament(edge,0,target,spec,spec,false,70).part.size,2.1)
const bare=addOrnament(source,0,{...target,cap:false},spec,spec).next
assert.equal(bare.natural.parts.length,1)
assert.equal(bare.parts.length,1)
const tip=addOrnament(source,0,{...target,tipSize:{width:6,length:15,round:4}},spec,small)
assert.equal(tip.part.size,1.5)
assert(Math.abs(addOrnament({...source,tipSize:{width:6,length:15,round:4}},0,target,spec,spec).part.size-4.4)<1e-12)
console.log('PASS isolated copies, front, natural, loose tip, mirror, links, edge')
