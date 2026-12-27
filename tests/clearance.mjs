import assert from 'node:assert/strict'
import * as T from 'three'
import {changePart,copyPair,removePart} from '../src/mounting.js'
import {collision,decorateNail,nestle,types} from '../src/jewels.js'
import {shape} from '../src/forms.mjs'
import {boxes,overlaps} from '../src/clearance.js'
import R from '../dist/R.json' with {type:'json'}
import L from '../dist/L.json' with {type:'json'}
function build(spec,j,mm){
 const nails=spec.map(p=>{
  const {v,uv,f}=shape(p,j,mm,true),g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(v.flat(),3));g.scale(.001,.001,.001)
  g.setAttribute('uv',new T.Float32BufferAttribute(uv.flat(),2));g.setIndex(f.flat());g.computeVertexNormals()
  const n=new T.Mesh(g)
  n.position.fromArray(p.o).multiplyScalar(.001);n.quaternion.fromArray(p.q)
  n.updateMatrixWorld();return n
 })
 return {nails,spec,caps:[]}
}
const part={u:.5,v:.5,size:2,kind:3,color:'#ff5588',angle:0}
let checks=0
for(const spec of [R,L])for(const j of [0,9,16,17,19]){
 const hand=build(spec,j,40)
 for(const [i,n] of hand.nails.entries()){
  const clash=p=>collision(n.geometry,p,n,hand,i)
  for(let k=0;k<types.length;k++){
   const z={...part,kind:k}
   assert(!clash([z]),[i,j,k])
   assert(clash([z,z]))
   checks+=2
  }
  assert(clash([{...part,u:NaN}]))
  assert(clash([{...part,size:-1}]))
 }
}
const h=build(R,0,13),n=h.nails[1],other=h.nails[2]
const clash=p=>collision(n.geometry,p,n,h,1)
assert(!clash([part,{...part,v:.587}]))
assert(clash([part,{...part,v:.587,angle:45}]),'rotated corner')
other.position.copy(n.position);other.quaternion.copy(n.quaternion)
other.position.add(new T.Vector3(0,0,.00027).applyQuaternion(n.quaternion))
assert(clash([part]).includes('ほかの指'))
other.position.add(new T.Vector3(0,0,-.00064).applyQuaternion(n.quaternion))
assert(!clash([part]))
decorateNail(other,[{...part,kind:0,size:3}])
assert(clash([part]).includes('ほかの指'))
other.position.add(new T.Vector3(0,0,-.005).applyQuaternion(n.quaternion))
assert(!clash([part]))
console.log('Ornaments',checks,'positive / overlapping placements, invalid input, rotated corner and neighbouring nails / ornaments')

// A deliberate mount is the only placement allowed to share its base.
const bow={...part,u:.41,v:.43,kind:12,size:3.9,color:'#815fc3'}
const pearl={...bow,kind:0,size:1.3,color:'#d4fcf1'}
const pair=[bow,{...pearl,over:0}]
assert(clash([bow,pearl]))
assert.equal(clash(pair),'')
assert(clash([...pair,{...pearl,over:0}]))
assert(clash([bow,{...pearl,over:0,u:.44}]))
assert(clash([{...bow,kind:7},pair[1]]),'no support inside a frame')
assert.equal(nestle(n.geometry,pair,1,[13,26]),pair[1])
const shifted=changePart(pair,1,{u:.59,v:.69})
assert.equal(shifted[0].u,.59)
assert.equal(shifted[0].v,.69)
assert.equal(pair[0].u,.41)
for(const angle of [-170,-65,0,45,100,180]){
 const turned=changePart(shifted,0,{angle})
 assert.equal(clash(turned),'')
 decorateNail(n,turned)
 const [base,top]=n.children
 const contact=top.position.clone().sub(base.position).applyQuaternion(base.quaternion.clone().invert()).multiplyScalar(1000)
 assert(Math.hypot(contact.x,contact.y)<1e-6)
 // The bottom pole of the pearl touches the highest vertex of the knot.
 assert(Math.abs(contact.z-(bow.size*.267+pearl.size*.345))<1e-6)
 assert(base.quaternion.angleTo(top.quaternion)<1e-6)
}
// Sweep a narrow patch of the other nail across only the upper pearl.
// The lower bow still clears it. A missing upper hull would miss this hit.
decorateNail(n,pair)
const jewel=n.children[1],nearby=new T.Mesh(new T.PlaneGeometry(.00042,.00042))
nearby.quaternion.copy(n.quaternion).multiply(jewel.quaternion)
nearby.position.copy(jewel.position).applyMatrix4(n.matrixWorld)
nearby.translateZ(.00033)
const fingers={nails:[n,nearby],caps:[],spec:[R[1],{W:.1,L:.1}]}
assert.equal(collision(n.geometry,[bow],n,fingers,0),'')
assert(collision(n.geometry,pair,n,fingers,0).includes('ほかの指'))
nearby.translateZ(.001)
assert.equal(collision(n.geometry,pair,n,fingers,0),'')
const doubled=copyPair(pair,1,.58,.72)
assert.equal(clash(doubled),'')
assert.equal(doubled[3].over,2)
assert.deepEqual(removePart(doubled,3),doubled.slice(0,3))
assert.equal(removePart(doubled,0)[1].over,0)
assert.equal(removePart(doubled,1)[2].over,1)
const crystals=[{...part,u:.25,clarity:.85,shine:.24},{...part,u:.74,clarity:0,shine:.91}]
decorateNail(n,crystals)
const [light,dark]=n.children.map(g=>g.children[0].material)
assert(Math.abs(light.opacity-.15)<1e-6&&light.transparent&&!light.depthWrite)
assert(!dark.transparent&&dark.opacity===1&&dark.depthWrite)
assert.equal(light.userData.facet,.24)
assert.equal(dark.userData.facet,.91)
assert.equal(changePart(crystals,0,{clarity:.42})[1],crystals[1])
console.log('Verified support, paired movement, rotation, copy, separation and independent crystal properties.')
