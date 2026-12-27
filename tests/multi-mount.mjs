// One editable assembly, including its outermost contacts and its open centre.
import assert from 'node:assert/strict'
import {Mesh,PlaneGeometry,BufferGeometry,Float32BufferAttribute} from 'three'
import {series,changePart,copyPair,removePart} from '../src/mounting.js'
import {decorateNail,collision,nestle} from '../src/jewels.js'
import {shape} from '../src/forms.mjs'
import {pack,unpack} from '../src/works.mjs'
import R from '../dist/R.json' with {type:'json'}
const base={kind:7,u:.5,v:.5,size:4.5,angle:0,color:'#c99438',lattice:{x:0,y:0}}
const pearl={kind:0,size:.6,angle:0,color:'#eadcdc'}
const parts=[base,...series(base,0,pearl,12,44.8,0)]
const flat=new PlaneGeometry(.014,.022,32,45)
assert.equal(collision(flat,parts),'')
assert.equal(collision(flat,[base,...series(base,0,{...pearl,kind:3,size:.7},12,44.8,0)]),'')
assert(collision(flat,[base,...series(base,0,pearl,1,0,0)]),'unsupported centre')
assert(collision(flat,[base,...series(base,0,pearl,1,NaN,0)]),'invalid offset')
assert(collision(flat,[base,...series(base,0,pearl,24,44.8,0)]),'too close')
assert(collision(flat,[...parts,{...parts[1],over:1}]),'no nested base')
assert(collision(flat,[...parts,parts[1]]),'occupied position')
assert(collision(flat,[...parts,{...parts[1],u:.17}]),'different origin')
const square={...base,kind:3,size:4}
assert.equal(collision(flat,[square,...series(square,0,pearl,1,0,0),...series(square,0,pearl,8,34,0)]),'')
assert.equal(collision(flat,[...parts,{...pearl,u:.5,v:.5}]),'','free centre')
const near={...pearl,u:.5+2.54/14,v:.5}
assert.equal(collision(flat,[base,near]),'')
assert(collision(flat,[...parts,near]),'overlap at fourth pearl')
const shifted=nestle(flat,[...parts,near],0,[14,22])
assert(shifted&&shifted!==base)
assert.equal(collision(flat,changePart([...parts,near],0,{u:shifted.u,v:shifted.v})),'')
const copied=copyPair(parts,12,.5,.82)
assert.equal(copied.length,26)
assert(copied.slice(14).every(p=>p.over===13))
assert(!copied[13].lattice)
assert.equal(collision(flat,copied),'')
assert.equal(removePart(copied,6)[13].over,12)
assert.deepEqual(removePart(copied,13),parts)
assert.deepEqual(removePart(copied,0).map(p=>p.over),parts.map(p=>p.over))
const moved=changePart(parts,2,{u:.43,v:.36})
assert(moved.every(p=>p.u===.43&&p.v===.36))
assert(!moved[0].lattice&&parts[0].lattice)
const stored=await unpack(await pack(moved))
assert.deepEqual(stored,moved)
let contacts=0
for(const finger of [R[0],R[4]]){
 const {v,uv,f}=shape(finger,3,7,true),g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute(v.flat(),3));g.scale(.001,.001,.001)
 g.setAttribute('uv',new Float32BufferAttribute(uv.flat(),2));g.setIndex(f.flat());g.computeVertexNormals()
 const nail=new Mesh(g)
 for(const angle of [-180,-60,0,35,120,175]){
  const group=changePart(stored,0,{angle})
  assert.equal(collision(g,group),'')
  decorateNail(nail,group)
  assert.equal(nail.children.length,13)
  const [frame,...tops]=nail.children
  for(const [i,item] of tops.entries()){
   const p=item.position.clone().sub(frame.position).applyQuaternion(frame.quaternion.clone().invert()).multiplyScalar(1000)
   const a=i*Math.PI/6
   assert(Math.hypot(p.x-2.016*Math.sin(a),p.y-2.016*Math.cos(a))<1e-6,'fixed local contact')
   // Bottom of the pearl must meet the polygonal torus, allowing only the
   // tiny sag between adjacent facets. No gap at its highest vertex.
   const peak=base.size*.052*(1+Math.sin(2*Math.PI/5))
   assert(Math.abs(p.z-pearl.size*.345-peak)<.008)
   assert(frame.quaternion.angleTo(item.quaternion)<1e-6)
   contacts++
  }
 }
}
console.log(contacts,'mounted contacts, support, collision, move, copy, separation, save and restore')
